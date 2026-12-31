import React,{useEffect,useMemo,useState} from 'react';
import { benchmarkSteps,benchmarkStatus,nextAssessmentDate,metrics,comparableSeries,metricComparisonKey,assessmentCSV,type BenchmarkRecord,type MetricKey } from '../lib/healthspan';
import { saveBenchmark } from '../lib/db';
import { isoToday } from '../lib/plan';
import { downloadText } from '../lib/exporters';

type Draft={bikeWorkload:string;bikeCadence:string;bikeHR:string;bikeRPE:string;chairHeight:string;chairReps:string;pushVariant:string;pushReps:string;balanceLeft:string;balanceRight:string;holdWeight:string;holdSeconds:string;holdRPE:string;note:string};
const blank=(last?:BenchmarkRecord):Draft=>({
 bikeWorkload:last?.bikeWorkload??'',bikeCadence:last?.bikeCadence?.toString()??'',bikeHR:'',bikeRPE:'',
 chairHeight:last?.chairHeight?.toString()??'',chairReps:'',pushVariant:last?.pushVariant??'Standard floor',pushReps:'',
 balanceLeft:'',balanceRight:'',holdWeight:last?.holdWeight?.toString()??'',holdSeconds:'',holdRPE:'',note:''
});
function value(s:string,lo:number,hi:number){const x=Number(s);return s.trim()&&Number.isFinite(x)&&x>=lo&&x<=hi?x:undefined}
export default function Healthspan({ctx}:{ctx:any}){
 const today=isoToday(ctx.settings.timezone),records:BenchmarkRecord[]=ctx.benchmarks??[];
 const status=benchmarkStatus(records,today);
 const [open,setOpen]=useState(false),[draft,setDraft]=useState<Draft>(blank()),[holdUnit,setHoldUnit]=useState<'lb'|'kg'>(ctx.settings.unit??'lb');
 const [step,setStep]=useState(0),[remaining,setRemaining]=useState<number>(benchmarkSteps[0].seconds),[deadline,setDeadline]=useState<number|null>(null);
 const [manual,setManual]=useState(false),[review,setReview]=useState(false),[error,setError]=useState(''),[saving,setSaving]=useState(false);
 const [metric,setMetric]=useState<MetricKey>('chairReps'),[group,setGroup]=useState('');
 const selected=metrics.find(m=>m.key===metric)!;
 const groups=useMemo(()=>Array.from(new Set(records.filter(r=>r[metric]!=null).map(r=>metricComparisonKey(r,metric)).filter((v):v is string=>!!v))),[records,metric]);
 const series=comparableSeries(records,metric,group||undefined),first=series[0],last=series.at(-1);
 const min=series.length?Math.min(...series.map(x=>x.value)):0,max=series.length?Math.max(...series.map(x=>x.value)):0;
 const points=series.map((x,i)=>({x:35+(series.length===1?0:i/(series.length-1)*250),y:95-(x.value-min+1)/(max-min+2)*77}));
 useEffect(()=>{if(deadline===null)return;const tick=()=>{let seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));setRemaining(seconds);if(!seconds)setDeadline(null);};tick();const timer=window.setInterval(tick,200);return()=>window.clearInterval(timer)},[deadline]);
 function start(){setDraft(blank(status.last));setHoldUnit(status.last?.holdUnit??ctx.settings.unit??'lb');setStep(0);setRemaining(benchmarkSteps[0].seconds);setDeadline(null);setManual(false);setReview(false);setError('');setOpen(true)}
 function next(){setDeadline(null);if(step>=benchmarkSteps.length-1){setReview(true);return}const n=step+1;setStep(n);setRemaining(benchmarkSteps[n].seconds)}
 const change=(key:keyof Draft,v:string)=>setDraft(d=>({...d,[key]:v}));
 function field(key:keyof Draft,label:string,placeholder='',numeric=true){
  return <label className="benchmarkField" key={key}><span>{label}</span><input className="input" aria-label={label} inputMode={numeric?'decimal':'text'} value={draft[key]} placeholder={placeholder} onChange={e=>change(key,e.target.value)}/></label>;
 }
 function bikeFields(){return <>{field('bikeWorkload','Bike workload / resistance (same bike)','e.g. Bike 1 · level 5 or 75 W',false)}{field('bikeCadence','Cadence (rpm)','e.g. 70')}{field('bikeHR','Ending heart rate (bpm, optional)')}{field('bikeRPE','Cycling effort (1–10)')}</>}
 function chairFields(){return <>{field('chairHeight','Chair seat height (inches)','e.g. 17')}{field('chairReps','Chair stands (reps)')}</>}
 function pushFields(){return <>{field('pushVariant','Push-up variation / incline height','Standard floor or bench height',false)}{field('pushReps','Push-ups (reps)')}</>}
 function holdFields(){return <>{field('holdWeight','Dumbbell weight per hand')}<label className="benchmarkField">Hold units<select className="input" value={holdUnit} onChange={e=>setHoldUnit(e.target.value as 'lb'|'kg')}><option value="lb">lb</option><option value="kg">kg</option></select></label>{field('holdSeconds','Hold duration (seconds, max 30)')}{field('holdRPE','Hold effort (1–10)')}</>}
 function fieldsFor(i:number){if(i===1)return bikeFields();if(i===3)return field('balanceLeft','Left balance (seconds, max 30)');if(i===4)return field('balanceRight','Right balance (seconds, max 30)');if(i===5)return chairFields();if(i===7)return pushFields();if(i===9)return holdFields();return null}
 async function save(){
  const values={bikeCadence:value(draft.bikeCadence,1,250),bikeHR:value(draft.bikeHR,20,250),bikeRPE:value(draft.bikeRPE,1,10),chairHeight:value(draft.chairHeight,5,40),chairReps:value(draft.chairReps,0,100),pushReps:value(draft.pushReps,0,100),balanceLeft:value(draft.balanceLeft,0,30),balanceRight:value(draft.balanceRight,0,30),holdWeight:value(draft.holdWeight,0,holdUnit==='lb'?50:22.7),holdSeconds:value(draft.holdSeconds,0,30),holdRPE:value(draft.holdRPE,1,10)};
  for(const [key,v] of Object.entries(values)){if(draft[key as keyof Draft].trim()&&v===undefined){setError('Check the entered numbers and test limits. Leave unmeasured results blank.');return}}
  if((values.bikeHR!=null||values.bikeRPE!=null)&&(!draft.bikeWorkload.trim()||values.bikeCadence==null)){setError('Record bike resistance/workload and cadence so cycling results are comparable.');return}
  if(values.chairReps!=null&&values.chairHeight==null){setError('Record chair height with the chair-stand result.');return}
  if(values.pushReps!=null&&!draft.pushVariant.trim()){setError('Record the push-up variation.');return}
  if((values.holdSeconds!=null||values.holdRPE!=null)&&values.holdWeight==null){setError('Record the dumbbell weight per hand.');return}
  const skipped:string[]=[];if(values.bikeHR==null&&values.bikeRPE==null)skipped.push('cycling');if(values.balanceLeft==null||values.balanceRight==null)skipped.push('balance (one or both sides)');if(values.chairReps==null)skipped.push('chair stand');if(values.pushReps==null)skipped.push('push-ups');if(values.holdSeconds==null&&values.holdRPE==null)skipped.push('hold');
  if(skipped.length===5&&values.balanceLeft==null&&values.balanceRight==null){setError('Enter at least one test result. If not ready, close and return later.');return}
  setSaving(true);setError('');
  try{await saveBenchmark({id:'benchmark_'+Date.now(),createdAt:Date.now(),isoDate:today,protocol:1,...values,bikeWorkload:draft.bikeWorkload.trim(),pushVariant:draft.pushVariant.trim(),holdUnit,note:draft.note.trim(),skipped});await ctx.reload();setOpen(false)}catch{setError('Could not save. Your entries are still here; try again.')}finally{setSaving(false)}
 }
 const reviewed=records.find(r=>r.id===ctx.settings.lastVariationReviewId)??status.first;
 const reviewDue=!!(status.last&&reviewed&&status.last.isoDate>=nextAssessmentDate(reviewed.isoDate)&&ctx.settings.lastVariationReviewId!==status.last.id);
 async function chooseVariation(rotate:boolean){await ctx.updateSettings({...ctx.settings,trainingVariation:rotate?((ctx.settings.trainingVariation??0)+1)%2:(ctx.settings.trainingVariation??0),lastVariationReviewId:status.last?.id});}
 return <div className="card healthspanCard">
   <div className="row" style={{justifyContent:'space-between'}}><div><div className="h2" style={{margin:0}}>Healthspan benchmarks</div><div className="muted">{!status.last?'Start with a baseline':status.isDue?'Your 12-week assessment is due':`Next assessment · ${status.due}`}</div></div><button className="smallBtn primary" onClick={start}>{status.last?'New assessment':'Start baseline'}</button></div>
   <p className="muted">Five repeatable home tests, approximately 10 minutes. Track your own trends, not a biological age or diagnostic score.</p>
   {reviewDue&&<div className="variationReview"><strong>Training block review</strong><p>Keep your current workout or rotate selected exercises (press, single-leg movement, core and glute accessory). Squat, hinge, row and carry remain consistent at the same level.</p><div className="row"><button className="smallBtn" onClick={()=>void chooseVariation(false)}>Keep workouts</button><button className="smallBtn primary" onClick={()=>void chooseVariation(true)}>Refresh variations</button></div></div>}
   {records.length>0&&<div className="benchmarkChart">
     <label className="benchmarkField">Metric<select className="input" value={metric} onChange={e=>{setMetric(e.target.value as MetricKey);setGroup('')}}>{metrics.map(m=><option key={m.key} value={m.key}>{m.label}</option>)}</select></label>
     {groups.length>1&&<label className="benchmarkField">Comparable protocol<select className="input" value={group||last?.key||''} onChange={e=>setGroup(e.target.value)}>{groups.map(g=><option key={g} value={g}>{g.split('|').slice(1).join(' · ')||g}</option>)}</select></label>}
     {first&&last?<><div className="benchmarkStats"><div><span>Baseline</span><strong>{first.value} {selected.unit}</strong></div><div><span>Latest</span><strong>{last.value} {selected.unit}</strong></div><div><span>Change</span><strong>{last.value-first.value>0?'+':''}{Math.round((last.value-first.value)*10)/10}</strong></div></div>
       <svg viewBox="0 0 320 120" role="img" aria-label={`${selected.label}: ${series.map(s=>s.date+' '+s.value).join(', ')}`} className="benchmarkGraph">
       {[20,45,70,95].map(y=><line key={y} x1="30" x2="290" y1={y} y2={y} stroke="currentColor" opacity=".12"/>)}
       <polyline points={points.map(p=>p.x+','+p.y).join(' ')} fill="none" stroke="#8c66b7" strokeWidth="3"/>
       {points.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#8c66b7"/>)}
       <text x="30" y="115" fontSize="10" fill="currentColor">{first.date}</text>{series.length>1&&<text x="290" y="115" fontSize="10" textAnchor="end" fill="currentColor">{last.date}</text>}</svg>
       <div className="muted">{series.length} comparable assessment{series.length===1?'':'s'} · {selected.lower?'Lower values may indicate improvement at a matched workload.':'Track changes at the same setup.'}</div>
       </>:<div className="muted">No comparable results for this measure yet.</div>}
     <details><summary>All saved assessments ({records.length})</summary>{[...records].sort((a,b)=>b.isoDate.localeCompare(a.isoDate)||b.createdAt-a.createdAt).map(r=><div className="benchmarkRecord" key={r.id}><strong>{r.isoDate}</strong><div className="muted">{metrics.map(m=>r[m.key]!=null?`${m.label}: ${r[m.key]} ${m.unit}`:null).filter(Boolean).join(' · ')}</div>{r.skipped?.length?<div className="muted">Skipped: {r.skipped.join(', ')}</div>:null}{r.note&&<div>{r.note}</div>}</div>)}</details>
     <button className="smallBtn" onClick={()=>downloadText('strength-quest-healthspan.csv',assessmentCSV(records),'text/csv')}>Export benchmarks</button>
   </div>}
   {open&&<div className="assessmentOverlay" role="dialog" aria-modal="true" aria-label="Healthspan assessment"><div className="card assessmentPanel">
     <div className="row" style={{justifyContent:'space-between'}}><div className="h2">{review||manual?'Record results':'10-minute assessment'}</div><button className="smallBtn" onClick={()=>{if(window.confirm('Close this unsaved assessment?')){setDeadline(null);setOpen(false)}}}>Close</button></div>
     <p className="muted">Use the same setup and test order each time. Do not test during illness or pain. Stop for dizziness, chest discomfort, unusual breathlessness or worsening pain. Skipped results stay blank.</p>
     {!review&&!manual?<><div className="pill teal">Step {step+1} / {benchmarkSteps.length}</div><h2>{benchmarkSteps[step].title}</h2><p>{benchmarkSteps[step].text}</p><div className="benchmarkTimer" aria-live="off">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</div>
       <div className="row"><button className="smallBtn primary" disabled={remaining===0} onClick={()=>deadline===null?setDeadline(Date.now()+remaining*1000):setDeadline(null)}>{deadline===null?'Start / resume':'Pause timer'}</button><button className="smallBtn" onClick={next}>{step===benchmarkSteps.length-1?'Review results':'Next step'}</button><button className="smallBtn" onClick={()=>{setDeadline(null);setManual(true)}}>Enter results manually</button></div>
       <div className="benchmarkFields">{fieldsFor(step)}</div><div className="muted">Enter measurements before moving on; skip safely by leaving blank. Transitions and recording may take extra time.</div></>:<><div className="benchmarkFields">{bikeFields()}{field('balanceLeft','Left balance (seconds, max 30)')}{field('balanceRight','Right balance (seconds, max 30)')}{chairFields()}{pushFields()}{holdFields()}{field('note','Notes (optional)','e.g. time of day, equipment, illness',false)}</div>{error&&<p role="alert">{error}</p>}<button className="bigBtn" disabled={saving} onClick={()=>void save()}>{saving?'Saving…':'Save assessment'}</button></>}
   </div></div>}
 </div>
}
