import React, { useState } from 'react';
import { downloadText, sessionsToCSV, sessionToShareText } from '../lib/exporters';
import { listSessions, listProteinEntries, listCardio } from '../lib/db';
import { activityIntensity } from '../lib/activityGoals';
import { isoToday } from '../lib/plan';

export default function Settings({ ctx }:{ ctx:any }){
  const today=isoToday(ctx.settings.timezone??'America/Halifax');
  const [unit, setUnit] = useState(ctx.settings.unit);
  const [protein, setProtein] = useState(String(ctx.settings.restDayTargets?.proteinTarget ?? 110));
  const [water, setWater] = useState(String(ctx.settings.waterGoalMl ?? 2000));
  const [timezone, setTimezone] = useState(String(ctx.settings.timezone ?? 'America/Halifax'));
  const [savedMsg, setSavedMsg] = useState('');
  const [strengthGoal,setStrengthGoal]=useState(String(ctx.settings.weeklyStrengthGoal??2));
  const [coreGoal,setCoreGoal]=useState(String(ctx.settings.weeklyCoreGoal??0));
  const [cardioGoal,setCardioGoal]=useState(String(ctx.settings.cardioGoalMinPerWeek??60));
  const [movementGoal,setMovementGoal]=useState(String(ctx.settings.movementGoalMinPerWeek??300));
  const [stretchGoal,setStretchGoal]=useState(String(ctx.settings.weeklyStretchGoal??0));
  const [pauses,setPauses]=useState<Record<string,boolean>>(()=>{const saved={...(ctx.settings.categoryPaused??{})};for(const key of ['strength','core','cardio','stretch','movement'])if(ctx.settings.categoryPauseUntil?.[key]>=today)(saved as any)[key]=true;return saved;});
  const [trackIronB12,setTrackIronB12]=useState(ctx.settings.trackIronB12??true),[trackOcp,setTrackOcp]=useState(ctx.settings.trackOcp??true),[trackCreatine,setTrackCreatine]=useState(ctx.settings.trackCreatine??true);
  const [hipThrustGoal,setHipThrustGoal]=useState(String(ctx.settings.hipThrustGoalWeight??135));
  async function setCategoryPaused(category:string,value:boolean){
    const next={...pauses,[category]:value},history=(ctx.settings.categoryPauseHistory??[]).map((x:any)=>({...x}));
    if(value&&!history.some((x:any)=>x.category===category&&!x.endISO))history.push({category,startISO:today});
    if(!value){const active=[...history].reverse().find((x:any)=>x.category===category&&!x.endISO);if(active)active.endISO=today;}
    setPauses(next);await ctx.updateSettings({...ctx.settings,categoryPaused:next,categoryPauseUntil:{},categoryPauseHistory:history});await ctx.reload();
  }

  async function save(){
    const proteinTarget = Math.max(1, Number(protein) || 110);
    await ctx.updateSettings({ ...ctx.settings, unit, timezone,
      waterGoalMl: Math.max(250, Number(water) || 2000), nutritionMode:'single',
      restDayTargets:{calorieTarget:0,proteinTarget,carbsTarget:0,fatTarget:0},
      strengthDayTargets:{calorieTarget:0,proteinTarget,carbsTarget:0,fatTarget:0}, cardioGoalMinPerWeek:Math.max(0,Number(cardioGoal)||0),
      movementGoalMinPerWeek:Math.max(0,Number(movementGoal)||0),weeklyStrengthGoal:Math.max(0,Number(strengthGoal)||0),weeklyCoreGoal:Math.max(0,Number(coreGoal)||0),weeklyStretchGoal:Math.max(0,Number(stretchGoal)||0),categoryPaused:pauses,categoryPauseUntil:{},trackIronB12,trackOcp,trackCreatine,hipThrustGoalWeight:Math.max(1,Number(hipThrustGoal)||135) });
    await ctx.reload(); setSavedMsg('Saved ✓'); setTimeout(()=>setSavedMsg(''),1600);
  }
  async function exportWorkouts(){const x=await listSessions();downloadText('strength-quest-workouts.csv',sessionsToCSV(x),'text/csv');}
  async function exportProtein(){const x=await listProteinEntries();const csv=['date,grams,time',...x.sort((a,b)=>a.createdAt-b.createdAt).map(v=>`${v.isoDate},${v.grams},${new Date(v.createdAt).toISOString()}`)].join('\n');downloadText('strength-quest-protein.csv',csv,'text/csv');}
  async function exportCardio(){const x=await listCardio();const csv=['date,type,minutes,intensity,note',...x.sort((a,b)=>a.isoDate.localeCompare(b.isoDate)).map(v=>`${v.isoDate},${v.type},${v.minutes},${activityIntensity(v)},${JSON.stringify(v.note??'')}`)].join('\n');downloadText('strength-quest-cardio.csv',csv,'text/csv');}
  async function exportLatest(){const x=(await listSessions()).sort((a,b)=>a.isoDate.localeCompare(b.isoDate)).at(-1);if(x)downloadText(`strength-quest-${x.isoDate}.txt`,sessionToShareText(x),'text/plain');}

  return <div className="container">
    <div className="card hero"><div className="h1">Settings</div><div className="muted">Simple goals for long-term consistency</div></div>
    <div style={{height:12}}/><div className="card"><div className="h2" style={{marginTop:0}}>Your weekly rhythm</div><div className="goalGrid">
      <label className="statCard"><span className="statLabel">Strength · 30–35 min</span><input aria-label="Weekly strength target" className="input targetInput" inputMode="numeric" value={strengthGoal} onChange={e=>setStrengthGoal(e.target.value)}/><span className="muted"> per week</span></label><label className="statCard"><span className="statLabel">Aerobic · equivalent minutes</span><input aria-label="Weekly cardio minutes target" className="input targetInput" inputMode="numeric" value={cardioGoal} onChange={e=>setCardioGoal(e.target.value)}/><span className="muted"> min per week</span></label><label className="statCard"><span className="statLabel">Light movement · minutes</span><input aria-label="Weekly light movement minutes target" className="input targetInput" inputMode="numeric" value={movementGoal} onChange={e=>setMovementGoal(e.target.value)}/><span className="muted"> min per week</span></label><label className="statCard"><span className="statLabel">Optional core · 10 min</span><input aria-label="Weekly core target" className="input targetInput" inputMode="numeric" value={coreGoal} onChange={e=>setCoreGoal(e.target.value)}/><span className="muted"> per week</span></label><label className="statCard"><span className="statLabel">Optional stretching · 5 min</span><input aria-label="Weekly stretching target" className="input targetInput" inputMode="numeric" value={stretchGoal} onChange={e=>setStretchGoal(e.target.value)}/><span className="muted"> per week</span></label>
    </div><div className="muted" style={{marginTop:10}}>Silver means completing your three active main goals. Bronze is a lighter week (1 strength, 30 aerobic and 180 light minutes); Gold adds 150 aerobic-equivalent minutes. Core and stretching goals are optional and excluded from your score.</div></div>
    <div style={{height:12}}/><div className="card"><div className="h2" style={{marginTop:0}}>Pause weekly categories</div><div className="muted">Hide a goal during an injury, vacation, or planned break. Changes apply immediately and stay in place until you resume.</div><div className="pauseList">{[['strength','Strength'],['core','Core'],['cardio','Aerobic fitness'],['movement','Light movement'],['stretch','Stretching']].map(([key,label])=>{const active=!!pauses[key];return <div className="pauseRow" key={key}><div><strong>{label}</strong>{active&&<span>Paused</span>}</div><div className="row">{active?<button className="smallBtn" onClick={()=>void setCategoryPaused(key,false)}>Resume</button>:<button className="smallBtn" onClick={()=>void setCategoryPaused(key,true)}>Pause</button>}</div></div>})}</div></div>
    <div style={{height:12}}/><div className="card"><div className="h2" style={{marginTop:0}}>Daily essentials</div><div className="row"><label className="pill">Protein <input className="input wideInput" inputMode="numeric" value={protein} onChange={e=>setProtein(e.target.value)}/> g/day</label><label className="pill">Water <input className="input wideInput" inputMode="numeric" value={water} onChange={e=>setWater(e.target.value)}/> mL/day</label></div><div className="h2">Medication tracking</div><div className="medicationToggles"><label><input type="checkbox" checked={trackIronB12} onChange={e=>setTrackIronB12(e.target.checked)}/><span>Iron & vitamin B12</span></label><label><input type="checkbox" checked={trackOcp} onChange={e=>setTrackOcp(e.target.checked)}/><span>OCP</span></label><label><input type="checkbox" checked={trackCreatine} onChange={e=>setTrackCreatine(e.target.checked)}/><span>Creatine</span></label></div><div className="muted" style={{marginTop:10}}>Follow your clinician’s directions when starting or stopping medications and supplements.</div></div>
    <div style={{height:12}}/><div className="card"><div className="h2" style={{marginTop:0}}>Preferences</div><div className="row"><label className="pill">Weights <select className="input wideInput" value={unit} onChange={e=>setUnit(e.target.value)}><option value="lb">lb</option><option value="kg">kg</option></select></label><label className="pill">Hip thrust goal <input aria-label="Hip thrust weight goal" className="input wideInput" inputMode="decimal" value={hipThrustGoal} onChange={e=>setHipThrustGoal(e.target.value)}/> {unit}</label><label className="pill">Timezone <select className="input timezoneInput" value={timezone} onChange={e=>setTimezone(e.target.value)}><option value="America/Halifax">Atlantic</option><option value="America/Toronto">Eastern</option><option value="America/Winnipeg">Central</option><option value="America/Edmonton">Mountain</option><option value="America/Vancouver">Pacific</option><option value="UTC">UTC</option></select></label></div><div className="row" style={{marginTop:12}}><button className="smallBtn primary" onClick={save}>Save settings</button>{savedMsg&&<span className="pill teal">{savedMsg}</span>}</div></div>
    <div style={{height:12}}/><div className="card"><div className="h2" style={{marginTop:0}}>Back up your history</div><div className="row"><button className="smallBtn" onClick={exportWorkouts}>Export workouts</button><button className="smallBtn" onClick={exportCardio}>Export cardio trends</button><button className="smallBtn" onClick={exportProtein}>Export protein log</button><button className="smallBtn" onClick={exportLatest}>Latest workout summary</button></div><div className="muted" style={{marginTop:10}}>Existing workout and food history remains on this device.</div></div>
  </div>;
}
