import React,{useEffect,useState} from 'react';
import type {SessionLog} from '../lib/db';
import {stretchRoutines} from '../data/stretchRoutines';

export default function StretchSession({session,onClose,onFinish}:{session:SessionLog;onClose:()=>void;onFinish:(s:SessionLog)=>Promise<void>}){
  const routine=stretchRoutines[(session.stretchRoutine??0)%stretchRoutines.length];
  const [index,setIndex]=useState(0),[remaining,setRemaining]=useState(routine.moves[0].seconds),[running,setRunning]=useState(false);
  const move=routine.moves[index],complete=index===routine.moves.length-1&&remaining===0;
  useEffect(()=>{if(!running||remaining<=0)return;const id=window.setInterval(()=>setRemaining(x=>Math.max(0,x-1)),1000);return()=>window.clearInterval(id);},[running,remaining]);
  useEffect(()=>{if(remaining===0)setRunning(false);},[remaining]);
  function go(next:number){const i=Math.max(0,Math.min(routine.moves.length-1,next));setIndex(i);setRemaining(routine.moves[i].seconds);setRunning(false);}
  async function finish(){const setLogs={...session.setLogs};for(const m of routine.moves)setLogs[m.name]=[{setIndex:0,seconds:m.seconds,completed:true}];await onFinish({...session,setLogs,finishedAt:Date.now()});}
  return <div className="container"><div className="card stretchSession">
    <button className="modalClose workoutClose" onClick={onClose} aria-label="Close stretch routine" title="Close stretch routine">×</button>
    <div className="pill orchid">5-minute guided stretch</div><div className="h1">{routine.title}</div><div className="muted">{routine.focus}</div>
    <div className="stretchProgress">{routine.moves.map((_,i)=><span key={i} className={i<index||complete?'done':i===index?'active':''}/>)}</div>
    <div className="stretchCounter">Stretch {index+1} of {routine.moves.length}</div><div className="stretchMove">{move.name}</div><div className="stretchTimer">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</div><div className="stretchInstruction">{move.instruction}</div>
    <button className="bigBtn" onClick={()=>setRunning(x=>!x)} disabled={remaining===0}>{remaining===0?'Complete':running?'Pause':'Start timer'}</button>
    <div className="stretchNav"><button className="smallBtn" disabled={index===0} onClick={()=>go(index-1)}>Previous</button>{index<routine.moves.length-1?<button className="smallBtn primary" onClick={()=>go(index+1)}>Next stretch</button>:<button className="smallBtn primary" disabled={!complete} onClick={()=>void finish()}>Finish routine</button>}</div>
    <div className="muted stretchSafety">Stretch to gentle tension, never pain. Breathe normally and avoid bouncing.</div>
  </div></div>;
}
