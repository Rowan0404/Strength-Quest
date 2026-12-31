import React, { useMemo, useState } from 'react';
import { workoutTemplate } from '../lib/plan';
import { progressionAdvice,type Feedback } from '../lib/progression';
import type { SessionLog } from '../lib/db';

export default function Session({ session, weekNumber, history, unit='lb', onCancel, onSave, onFinish }:{
  session: SessionLog;
  weekNumber: number;
  history?: any[];
  unit?: string;
  onCancel: ()=>void;
  onSave: (s:SessionLog)=>Promise<void>;
  onFinish: (s:SessionLog)=>Promise<void>;
}){
  const tpl:any = useMemo(()=> workoutTemplate(weekNumber, session.workoutKey, session.workoutKey==='CORE'?session.coreLevel:session.strengthLevel, session.gymMode,session.coreVariant,session.workoutLength==='express',!!session.healthspanVersion,session.trainingVariation??0), [weekNumber, session.workoutKey, session.strengthLevel, session.coreLevel, session.coreVariant, session.gymMode, session.workoutLength,session.healthspanVersion,session.trainingVariation]);
  const [local, setLocal] = useState<SessionLog>(session);

  function getPreviousSetSummary(exName:string,identity:string){
    if(!local.healthspanVersion)return null;
    const prev=[...(history??[])].filter((s:SessionLog)=>s.id!==local.id&&s.finishedAt&&!s.skipLogging&&s.weightUnit===unit&&(s.gymMode??'home')===(local.gymMode??'home')&&Object.values(s.exerciseIdentity??{}).includes(identity)).sort((a,b)=>(b.finishedAt??0)-(a.finishedAt??0))[0];
    if(!prev)return null;
    const key=Object.keys(prev.exerciseIdentity??{}).find(k=>prev.exerciseIdentity[k]===identity);
    const sets=key?(prev.setLogs[key]??[]).filter((x:any)=>x.completed):[];
    if(!sets.length)return null;
    return sets.map((x:any)=>{const parts=[];if(x.weight!=null)parts.push(`${x.weight} ${unit}`);if(x.reps!=null)parts.push(`${x.reps} reps`);if(x.seconds!=null)parts.push(`${x.seconds} sec`);return parts.join(' × ');}).join(' · ');
  }

  function parsePrescription(p: string){
    // returns {sets, kind, lo, hi}
    const clean = String(p||'').replace(/–/g,'-').trim();
    const m = clean.match(/(\d+)\s*[×x]\s*([^\s]+)/i);
    const sets = m ? Number(m[1]) : 1;
    const right = m ? m[2] : clean;
    const isTime = /sec|s$/i.test(clean);
    // reps could be "10-12", "8/side", "15-25"
    const range = right.replace(/\/side/i,'').replace(/sec/i,'');
    const m2 = range.match(/(\d+)(?:-(\d+))?/);
    const lo = m2 ? Number(m2[1]) : 0;
    const hi = m2 && m2[2] ? Number(m2[2]) : lo;
    return { sets, isTime, lo, hi };
  }

  function makeSetLogsForExercise(ex:any, overrideSets?: number){
    const { sets, isTime, lo } = parsePrescription(ex.prescription||'');
    const n = Math.max(1, overrideSets ?? sets);
    const arr:any[] = [];
    for (let i=0;i<n;i++){
      const base:any = { setIndex:i, completed:false };
      if (ex.track==='weight'){
        base.weight = undefined;
        base.reps = lo || undefined;
      } else if (ex.track==='time' || ex.track==='carry' || isTime){
        base.seconds = lo || undefined;
      } else {
        base.reps = lo || undefined;
      }
      arr.push(base);
    }
    return arr;
  }

  function applyModes(exs:any[]){
    let out = exs.map(x=>({...x}));
    // pain mode substitutions (simple SI/back-friendly swaps)
    if (local.painMode){
      out = out.map(ex=>{
        const n = String(ex.name||'');
        if (/bulgarian split squat/i.test(n)) return { name:'Step-Ups (low height)', prescription:'2×8/side', cues:['Low step, slow down','Drive through heel','Stop before pain'], track:'weight' };
        if (/split squat/i.test(n)) return { name:'Box Squat to Bench (controlled)', prescription:'2×8–10', cues:['Sit back to a box/bench','Exhale on the way up','Keep ribs stacked'], track:'weight' };
        if (/romanian deadlift|\brdl\b/i.test(n)) return { name:'Hip Hinge to Wall (light)', prescription:'2×10', cues:['Tap hips to wall','Neutral spine','Light load only'], track:'reps' };
        return ex;
      });
    }

    // tired mode: reduce sets by 1 (min 1)
    if (local.tiredMode){
      out = out.map(ex=>{
        const p = parsePrescription(ex.prescription||'');
        const newSets = Math.max(1, p.sets - 1);
        return { ...ex, __overrideSets: newSets };
      });
    }

    // quick 15: keep first 3 exercises and cap to 2 sets each
    if (local.quick15){
      out = out.map(ex=> ({...ex, __overrideSets: Math.min(2, (ex.__overrideSets ?? parsePrescription(ex.prescription||'').sets)) }));
    }
    return out;
  }

  function rebuildSetLogsForModes(nextLocal: SessionLog){
    const exs = applyModes(tpl.exercises);
    const nextSetLogs: any = {};
    for (const ex of exs){
      const key = ex.name;
      const existing = nextLocal.setLogs?.[key];
      const desired = makeSetLogsForExercise(ex, ex.__overrideSets);
      // preserve existing weight/reps if present
      nextSetLogs[key] = desired.map((s:any, idx:number)=>{
        const prev = existing?.[idx];
        return prev ? { ...s, weight: prev.weight ?? s.weight, reps: prev.reps ?? s.reps, seconds: prev.seconds ?? s.seconds, completed: prev.completed ?? false } : s;
      });
    }
    // drop logs for exercises no longer in view
    return nextSetLogs;
  }

  const allSets = useMemo(()=> Object.values(local.setLogs).flat(), [local.setLogs]);
  const done = allSets.filter((x:any)=>x.completed).length;
  const total = allSets.length;
  const pct = total===0 ? 0 : Math.round((done/total)*100);

  function toggleMode(key: 'quick15'|'tiredMode'|'painMode'|'skipLogging'){
    const next: any = { ...local, [key]: !local[key] };
    // Rebuild set logs when workout-shaping modes change
    if (key==='quick15' || key==='tiredMode' || key==='painMode'){
      next.setLogs = rebuildSetLogsForModes(next);
    }
    setLocal(next);
    void onSave(next);
  }

  function markExerciseDone(exName: string){
    const next = { ...local, setLogs: { ...local.setLogs } };
    next.setLogs[exName] = next.setLogs[exName].map(s=> ({ ...s, completed:true }));
    setLocal(next);
    void onSave(next);
  }

  function toggleSet(exName: string, setIdx: number){
    const next = { ...local, setLogs: { ...local.setLogs } };
    const arr = next.setLogs[exName].map(s=> ({...s}));
    arr[setIdx].completed = !arr[setIdx].completed;
    next.setLogs[exName] = arr;
    setLocal(next);
    void onSave(next);
  }

  function setReps(exName: string, setIdx: number, val: string){
  const num = val.trim()==='' ? undefined : Math.max(0, Math.round(Number(val)));
  const next = { ...local, setLogs: { ...local.setLogs } };
  const arr = next.setLogs[exName].map(s=> ({...s}));
  arr[setIdx].reps = Number.isFinite(num as any) ? num : undefined;
  next.setLogs[exName] = arr;
  setLocal(next);
  void onSave(next);
}

function setSeconds(exName: string, setIdx: number, val: string){
  const num = val.trim()==='' ? undefined : Math.max(0, Math.round(Number(val)));
  const next = { ...local, setLogs: { ...local.setLogs } };
  const arr = next.setLogs[exName].map(s=> ({...s}));
  arr[setIdx].seconds = Number.isFinite(num as any) ? num : undefined;
  next.setLogs[exName] = arr;
  setLocal(next);
  void onSave(next);
}

function setWeight(exName: string, setIdx: number, val: string){
    const num = val.trim()==='' ? undefined : Math.max(0,Number(val));
    const next = { ...local, setLogs: { ...local.setLogs } };
    const arr = next.setLogs[exName].map(s=> ({...s}));
    arr[setIdx].weight = Number.isFinite(num as any) ? num : undefined;
    next.setLogs[exName] = arr;
    setLocal(next);
    void onSave(next);
  }

  const canFinish = done >= Math.max(1, Math.floor(total*0.5));

  async function finish(){
    const finished = { ...local, finishedAt: Date.now() };
    setLocal(finished);
    await onSave(finished);
    await onFinish(finished);
  }

  function activeExercise(ex:any){
    return local.exerciseAlternates?.[ex.name]
      ? { ...ex, name: ex.alternate, track: ex.alternateTrack ?? ex.track }
      : ex;
  }
  function toggleAlternate(exName:string){
    const ex=applyModes(tpl.exercises).find((item:any)=>item.name===exName);
    const useAlternate=!local.exerciseAlternates?.[exName];
    const next={...local,exerciseFeedback:{...local.exerciseFeedback},exerciseIdentity:{...local.exerciseIdentity},exerciseAlternates:{...(local.exerciseAlternates??{}),[exName]:useAlternate},setLogs:{...local.setLogs}};
    if(ex){
      const selected=useAlternate?{...ex,name:ex.alternate,track:ex.alternateTrack??ex.track}:ex;
      next.setLogs[exName]=makeSetLogsForExercise(selected,ex.__overrideSets);
      next.exerciseIdentity[exName]=selected.name;delete next.exerciseFeedback[exName];
    }
    setLocal(next);void onSave(next);
  }
  function rateExercise(key:string,value:string){
    const feedback={...local.exerciseFeedback};if(value)feedback[key]=value as Feedback;else delete feedback[key];
    const next={...local,exerciseFeedback:feedback};setLocal(next);void onSave(next);
  }
  const coreAddon = (local.workoutKey === 'CORE' && weekNumber >= 5 && weekNumber <= 8) ? tpl.phase_addons?.["5-8"] : null;

  return (
    <div className="card">
      <div className="row" style={{justifyContent:'space-between'}}>
        <div>
          <div className="h1">{tpl.title ?? `Workout ${local.workoutKey}`}</div>
          <div className="muted">{tpl.description ?? 'Tap to check sets and track your progress.'}</div>
        </div>
        <button className="modalClose workoutClose" onClick={onCancel} aria-label="Close workout" title="Close workout">×</button>
      </div>

      <div style={{height:10}} />
      <div className="row"><div className="pill teal">{local.workoutKey==='CORE'?'10-minute Core':local.quick15?'30–35-minute Express':'60-minute Full'}</div>{local.skipLogging&&<div className="pill orchid">Set logging off</div>}</div>

      {coreAddon && (
        <div className="card" style={{marginTop:12}}>          <div className="h2" style={{marginTop:0}}>Phase 2 core add‑on</div>
          <div className="muted">{coreAddon.note}</div>
          <div className="muted" style={{marginTop:8, lineHeight:1.4}}>
            {coreAddon.add_one_of.map((x:any,i:number)=>(
              <div key={i}>• {x.name} — {x.prescription}</div>
            ))}
          </div>
        </div>
      )}

      {tpl.warmup?.length>0 && (
        <>
          <div className="h2">Warm-up (checklist)</div>
          <div className="list">
            {tpl.warmup.map((x:string, i:number)=>(
              <div key={i} className="exercise">
                <div className="row" style={{justifyContent:'space-between'}}>
                  <div>{x}</div>
                  <div className="check on" title="Checklist item (not tracked in MVP)" />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {local.quick15&&<div className="expressNote">Express: five complementary movements, two working sets each. Rest as needed and stop or substitute if a movement hurts.</div>}

      <div className="h2">Exercises</div>
      <div className="list">
        {applyModes(tpl.exercises).map((ex:any)=>{
          const selectedEx=activeExercise(ex);
          const feedback=local.exerciseFeedback?.[ex.name]??'';
          const advice=local.healthspanVersion&&!local.skipLogging?progressionAdvice({history:history??[],current:local,key:ex.name,identity:selectedEx.name,prescription:ex.prescription,track:selectedEx.track,unit:unit==='kg'?'kg':'lb',requiredSets:local.setLogs[ex.name]?.length??2}):null;
          return (
          <div key={ex.name} className="exercise">
            <div className="exerciseHeader">
              <div>
                <div className="exerciseName">{selectedEx.name}</div>
                <div className="badge">{local.quick15 ? String(ex.prescription).replace(/^\d+\s*[×x]/,'2×') : ex.prescription}</div>
                {getPreviousSetSummary(ex.name,selectedEx.name) && <div className="previousSets"><strong>Last time:</strong> {getPreviousSetSummary(ex.name,selectedEx.name)}</div>}
                {advice&&<div className={advice.kind==='progress'?'progressionHint readyHint':'progressionHint'}>{advice.text}</div>}
              </div>
              <button className="smallBtn primary" onClick={()=>markExerciseDone(ex.name)}>Mark done</button>
            </div>

            {ex.alternate&&<button className="alternateChoice" onClick={()=>toggleAlternate(ex.name)}>{local.exerciseAlternates?.[ex.name]?`Use original: ${ex.name}`:`Alternate: ${ex.alternate}`}</button>}

            {ex.cues?.length>0 && (
              <div className="muted" style={{marginTop:10}}>
                <strong>Cues:</strong> {ex.cues.join(' · ')}
              </div>
            )}

            <div style={{marginTop:10}}>
              {local.setLogs[ex.name]?.map((setLog:any)=>(
                <div key={setLog.setIndex} className="setRow">
                  <div>Set {setLog.setIndex+1}</div>
                  <div className="row">
                    {!local.skipLogging && (()=> {
                      const track = String(selectedEx.track || 'weight');
                      const perSide = /\/side/i.test(String(selectedEx.prescription || ''));
                      if (track==='none') return null;

                      if (track==='reps') {
                        return (
                          <div className="row">
                            <input
                              className="input"
                              inputMode="numeric"
                              placeholder="reps"
                              value={setLog.reps ?? ''}
                              onChange={(e)=>setReps(ex.name, setLog.setIndex, e.target.value)}
                            />
                            {perSide && <div className="pill" style={{padding:'6px 10px'}}>per side</div>}
                          </div>
                        );
                      }

                      if (track==='time'||track==='carry') {
                        return (
                          <div className="row">
                            {track==='carry'&&<label>Weight per hand<input aria-label="Carry weight per hand" className="input" inputMode="decimal" placeholder={unit} value={setLog.weight??''} onChange={e=>setWeight(ex.name,setLog.setIndex,e.target.value)}/></label>}
                            <input
                              className="input"
                              inputMode="numeric"
                              placeholder="sec"
                              value={setLog.seconds ?? ''}
                              onChange={(e)=>setSeconds(ex.name, setLog.setIndex, e.target.value)}
                            />
                            {perSide && <div className="pill" style={{padding:'6px 10px'}}>per side</div>}
                          </div>
                        );
                      }

                      return (
                        <div className="setInputs">
                          <label><span>{/dumbbell|goblet/i.test(selectedEx.name)?'Weight per dumbbell':'Weight'}</span><input className="input" inputMode="decimal" placeholder={unit} value={setLog.weight ?? ''} onChange={(e)=>setWeight(ex.name, setLog.setIndex, e.target.value)} /></label>
                          <label><span>Reps</span><input className="input" inputMode="numeric" placeholder="reps" value={setLog.reps ?? ''} onChange={(e)=>setReps(ex.name, setLog.setIndex, e.target.value)} /></label>
                        </div>
                      );
                    })()}
                    <div className={setLog.completed ? 'check on' : 'check'} onClick={()=>toggleSet(ex.name, setLog.setIndex)} role="button" aria-label="toggle set" />
                  </div>
                </div>
              ))}
            </div>
            {local.healthspanVersion&&!local.skipLogging&&<label className="feedbackLabel">How did this exercise feel?<select aria-label={`Effort for ${selectedEx.name}`} className="input" value={feedback} onChange={e=>rateExercise(ex.name,e.target.value)}><option value="">Not rated</option><option value="ready">Comfortable · 2–3 reps / time in reserve</option><option value="easy">Easy · plenty in reserve</option><option value="hard">Hard · little or no reserve</option><option value="pain">Pain or discomfort</option></select></label>}
          </div>
        )})}
      </div>

      {tpl.cooldown?.length>0 && (
        <>
          <div className="h2">Cool-down (checklist)</div>
          <div className="list">
            {tpl.cooldown.map((x:string, i:number)=>(
              <div key={i} className="exercise">
                <div className="row" style={{justifyContent:'space-between'}}>
                  <div>{x}</div>
                  <div className="check on" />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="stickyFooter">
        <div className="row" style={{justifyContent:'space-between'}}>
          <div className="muted">{done}/{total} sets</div>
          <div className="muted">{pct}%</div>
        </div>
        <div className="progressBar" style={{margin:'8px 0 10px'}}>
          <div style={{width: pct + '%'}} />
        </div>
        <button className="bigBtn" disabled={!canFinish} onClick={finish}>FINISH QUEST</button>
        {!canFinish && <div className="muted" style={{marginTop:8}}>Finish unlocks after ~50% complete.</div>}
      </div>

      <div style={{height:92}} />
    </div>
  );
}

