import React, { useEffect, useMemo, useState } from 'react';
import { deleteCardio, listCardio, saveCardio } from '../lib/db';
import type { CardioLog, CardioType } from '../lib/db';
import { isoToday } from '../lib/plan';
import Modal from './components/Modal';
import {activityIntensity,defaultIntensity,aerobicMinutes,movementMinutes,type Intensity} from '../lib/activityGoals';

function label(t:CardioType){return t==='walking_pad'?'Walking pad':t==='dance'?'Dance':t==='walk'?'Walk':t==='incline_walk'?'Incline walk':t==='bike'?'Cycle':'Other';}

function isoWeekKeyFromISO(iso: string){
  const d = new Date(iso + 'T00:00:00Z');
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-${String(weekNo).padStart(2,'0')}`;
}

export default function Cardio({ ctx }:{ ctx:any }){
  const [iso, setIso] = useState<string>(isoToday(ctx.settings?.timezone ?? 'America/Halifax'));
  const [all, setAll] = useState<CardioLog[]>([]);

  // modal state
  const [addOpen, setAddOpen] = useState(false);
  const [type, setType] = useState<CardioType>('walk');
  const [intensity,setIntensity]=useState<Intensity>('light');
  const [minutes, setMinutes] = useState<string>('30');
  const [note, setNote] = useState<string>('');
  const [editingId,setEditingId]=useState('');
  const [manageOpen,setManageOpen]=useState(false);
  const [deleteId,setDeleteId]=useState('');
  const [lastAdded,setLastAdded]=useState<CardioLog|null>(null);

  useEffect(()=>{if(!lastAdded)return;const timer=window.setTimeout(()=>setLastAdded(null),10000);return()=>window.clearTimeout(timer);},[lastAdded]);

  useEffect(()=>{
    (async()=>{
      const c = await listCardio();
      setAll(c);
    })();
  }, [ctx.ready]);

  const day = useMemo(()=> all.filter(x=>x.isoDate===iso).sort((a,b)=>b.createdAt-a.createdAt), [all, iso]);
  const dayMinutes = useMemo(()=> day.reduce((s,x)=> s + (x.minutes||0), 0), [day]);
  const weekKey = isoWeekKeyFromISO(iso);
  const weekMinutes = useMemo(()=> all.filter(x=> isoWeekKeyFromISO(x.isoDate)===weekKey).reduce((s,x)=> s + aerobicMinutes(x), 0), [all, weekKey]);
  const weekMovement=all.filter(x=>isoWeekKeyFromISO(x.isoDate)===weekKey).reduce((s,x)=>s+movementMinutes(x),0);
  const movementGoal=Number(ctx.settings.movementGoalMinPerWeek??300);
  const cardioGoal=Number(ctx.settings.cardioGoalMinPerWeek??60);
  const sevenDayBreakdown=useMemo(()=>{
    const end=new Date(iso+'T12:00:00'),start=new Date(end);start.setDate(start.getDate()-6);
    const startISO=start.toISOString().slice(0,10);
    const types:{type:CardioType;name:string}[]=[{type:'walking_pad',name:'Walking pad'},{type:'dance',name:'Dance'},{type:'walk',name:'Walk'},{type:'incline_walk',name:'Incline walk'},{type:'bike',name:'Cycle'},{type:'other',name:'Other'}];
    return types.map(item=>({...item,minutes:all.filter(x=>x.isoDate>=startISO&&x.isoDate<=iso&&x.type===item.type).reduce((sum,x)=>sum+Number(x.minutes||0),0)}));
  },[all,iso]);
  const sevenDayTotal=sevenDayBreakdown.reduce((sum,x)=>sum+x.minutes,0),sevenDayMax=Math.max(1,...sevenDayBreakdown.map(x=>x.minutes));

  async function refresh(){
    const c = await listCardio();
    setAll(c);
    await ctx.reload();
  }

  function openAdd(t: CardioType){
    setEditingId('');
    setType(t);setIntensity(defaultIntensity(t));
    setMinutes(t==='walking_pad'?'60':'30');
    setNote('');
    setAddOpen(true);
  }

  async function submitAdd(){
    const mins = Math.round(Number(minutes));
    if (!Number.isFinite(mins) || mins <= 0) return;

    const existing=editingId?all.find(x=>x.id===editingId):undefined;
    const entry: CardioLog = {
      id: existing?.id??`c_${iso}_${type}_${Date.now()}`,
      isoDate: iso as any,
      type,
      intensity,
      minutes: mins,
      note: note.trim() || undefined,
      createdAt: existing?.createdAt??Date.now()
    };
    await saveCardio(entry);
    setAddOpen(false);
    setEditingId('');
    if(!existing)setLastAdded(entry);
    await refresh();
  }

  function editEntry(entry:CardioLog){setEditingId(entry.id);setIso(entry.isoDate);setType(entry.type);setIntensity(activityIntensity(entry));setMinutes(String(entry.minutes));setNote(entry.note??'');setManageOpen(false);setAddOpen(true);}
  async function undoLast(){if(!lastAdded)return;await deleteCardio(lastAdded.id);setLastAdded(null);await refresh();}
  async function confirmDelete(){await deleteCardio(deleteId);setDeleteId('');await refresh();}
  const recentEntries=useMemo(()=>[...all].sort((a,b)=>b.isoDate.localeCompare(a.isoDate)||b.createdAt-a.createdAt).slice(0,30),[all]);

  return (
    <div className="container">
      <Modal
        open={addOpen}
        title={editingId?'Edit activity':'Log activity'}
        subtitle="Choose effort to keep light movement separate from aerobic exercise."
        onClose={()=>setAddOpen(false)}
        footer={
          <div className="row" style={{justifyContent:'flex-end'}}>
            <button className="smallBtn primary" onClick={()=>void submitAdd()}>{editingId?'Save changes':'Save'}</button>
          </div>
        }
      >
        <div className="row">
          {(['walking_pad','walk','incline_walk','bike','dance','other'] as CardioType[]).map(t=><button key={t} className={type===t?'smallBtn primary':'smallBtn'} onClick={()=>{setType(t);setIntensity(defaultIntensity(t));}}>{label(t)}</button>)}
        </div>

        <div style={{height:12}} />
        <label className="pill">Effort <select className="input" value={intensity} onChange={e=>setIntensity(e.target.value as Intensity)}><option value="light">Light · easy conversation</option><option value="moderate">Moderate · can talk, not sing</option><option value="vigorous">Vigorous · only a few words</option></select></label>
        <div style={{height:12}} />
        <div className="row">
          <label className="pill">Minutes&nbsp;
            <input className="input" style={{width:120}} inputMode="numeric" value={minutes} onChange={(e)=>setMinutes(e.target.value)} />
          </label>
            <div className="muted">{intensity==='light'?'Counts toward light movement.':intensity==='vigorous'?'Counts as two moderate-equivalent minutes per minute.':'Counts toward aerobic fitness.'}</div>
        </div>

        <div style={{height:12}} />
        <div style={{fontWeight:900}}>Optional note</div>
        <textarea
          className="textarea"
          placeholder={type==='incline_walk' ? 'e.g., 3% incline' : 'e.g., easy pace'}
          value={note}
          onChange={(e)=>setNote(e.target.value)}
        />
      </Modal>

      <Modal open={manageOpen} title="Manage cardio history" subtitle="Edit or remove recent entries." onClose={()=>setManageOpen(false)}>
        {recentEntries.length===0?<div className="muted">No cardio entries yet.</div>:<div className="manageCardioList">{recentEntries.map(entry=><div className="manageCardioRow" key={entry.id}><div><strong>{label(entry.type)} · {entry.minutes} min</strong><div className="muted">{entry.isoDate} · {activityIntensity(entry)}{!entry.intensity?' (estimated)':''}{entry.note?` · ${entry.note}`:''}</div></div><div className="row"><button className="smallBtn" onClick={()=>editEntry(entry)}>Edit</button><button className="smallBtn" onClick={()=>{setManageOpen(false);setDeleteId(entry.id);}}>Delete</button></div></div>)}</div>}
      </Modal>

      <Modal open={!!deleteId} title="Delete cardio entry?" onClose={()=>setDeleteId('')} showClose={false} footer={<div className="row" style={{justifyContent:'flex-end'}}><button className="smallBtn" onClick={()=>setDeleteId('')}>Cancel</button><button className="smallBtn primary" onClick={()=>void confirmDelete()}>Delete</button></div>}><div className="muted">This permanently removes the entry from this device.</div></Modal>

      <div className="card hero">
        <div className="row" style={{justifyContent:'space-between'}}>
          <div>
            <div className="h1">Move</div>
            <div className="muted">Log workplace walking, cycling, dance or any activity.</div>
          </div>
          <button className="smallBtn" onClick={()=>ctx.setTab('today')}>Back</button>
        </div>

        <div style={{height:10}} />

        <div className="row">
          <label className="pill datePill">
            <span>Date</span>
            <input className="dateInput" type="date" value={iso} onChange={(e)=>setIso(e.target.value)} />
          </label>
          <div className="pill teal">Total today: {dayMinutes} min</div>
          <div className="pill orchid">{weekMinutes}/{cardioGoal} aerobic equivalent min</div>
        </div>

        <div style={{height:10}} />
        <div className="progressBar"><div style={{width:`${cardioGoal?Math.min(100,weekMinutes/cardioGoal*100):100}%`}}/></div>

        <div className="muted" style={{marginTop:10}}>{weekMovement}/{movementGoal} light movement min this week</div>
        <div className="progressBar"><div style={{width:`${movementGoal?Math.min(100,weekMovement/movementGoal*100):100}%`}}/></div>
        <div style={{height:10}} />
        <div className="row">
          <button className="smallBtn primary" onClick={()=>openAdd('walking_pad')}>+ Walking pad</button>
          <button className="smallBtn primary" onClick={()=>openAdd('walk')}>+ Walk</button>
          <button className="smallBtn primary" onClick={()=>openAdd('incline_walk')}>+ Incline walk</button>
          <button className="smallBtn primary" onClick={()=>openAdd('bike')}>+ Cycle</button>
          <button className="smallBtn primary" onClick={()=>openAdd('dance')}>+ Dance</button><button className="smallBtn primary" onClick={()=>openAdd('other')}>+ Other</button>
        </div>
      </div>

      <div style={{height:12}} />

      <div className="card">
        <div className="row" style={{justifyContent:'space-between'}}><div><div className="h2" style={{margin:0}}>Last 7 days by activity</div><div className="muted">{sevenDayTotal} total activity minutes</div></div></div>
        <div className="cardioBreakdown" aria-label={`Cardio breakdown for the 7 days ending ${iso}`}>
          {sevenDayBreakdown.map(x=><div className="cardioBarRow" key={x.type}><div className="cardioBarLabel"><span>{x.name}</span><strong>{x.minutes} min</strong></div><div className="cardioBarTrack" role="progressbar" aria-label={`${x.name}: ${x.minutes} minutes`} aria-valuenow={x.minutes} aria-valuemin={0} aria-valuemax={sevenDayMax}><div className={`cardioBarFill ${x.type}`} style={{width:`${x.minutes/sevenDayMax*100}%`}}/></div></div>)}
        </div>
        {sevenDayTotal===0&&<div className="muted cardioEmpty">Log activity to see your activity mix here.</div>}
        <button className="smallBtn manageCardioButton" onClick={()=>setManageOpen(true)}>Manage cardio history</button>
      </div>

      {lastAdded&&<div className="undoToast" role="status"><span>{lastAdded.minutes}-minute {label(lastAdded.type).toLowerCase()} added</span><button onClick={()=>void undoLast()}>Undo</button></div>}

      <div style={{height:72}} />
    </div>
  );
}
