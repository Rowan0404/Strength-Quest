import React,{useEffect,useMemo,useState} from 'react';
import { deleteProteinEntry,listProteinEntries,saveProteinEntry,type ProteinEntry } from '../lib/db';
import { isoToday } from '../lib/plan';

export default function Protein({ctx}:{ctx:any}){
  const [iso,setIso]=useState(isoToday(ctx.settings.timezone));
  const [grams,setGrams]=useState('');
  const [entries,setEntries]=useState<ProteinEntry[]>([]);
  async function refresh(){setEntries(await listProteinEntries());}
  useEffect(()=>{void refresh();},[]);
  const day=useMemo(()=>entries.filter(x=>x.isoDate===iso).sort((a,b)=>b.createdAt-a.createdAt),[entries,iso]);
  const total=day.reduce((n,x)=>n+x.grams,0);
  const target=Number(ctx.settings.restDayTargets?.proteinTarget??110);
  const pct=Math.min(100,Math.round(total/target*100));
  async function add(amount?:number){const value=amount??Number(grams);if(!Number.isFinite(value)||value<=0)return;await saveProteinEntry({id:`p_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,isoDate:iso as any,grams:Math.round(value*10)/10,createdAt:Date.now()});setGrams('');await refresh();}
  async function remove(id:string){await deleteProteinEntry(id);await refresh();}
  return <div className="container">
    <div className="card hero"><div className="row" style={{justifyContent:'space-between'}}><div><div className="h1">Protein</div><div className="muted">Add grams as you eat them. That’s it.</div></div><button className="smallBtn" onClick={()=>ctx.setTab('today')}>Back</button></div><div style={{height:12}}/><label className="pill proteinDatePill"><span>Date</span><input className="proteinDateInput" type="date" value={iso} onChange={e=>setIso(e.target.value)}/></label></div>
    <div style={{height:12}}/><div className="card"><div className="row" style={{justifyContent:'space-between'}}><div><div className="h2" style={{margin:0}}>Today’s protein</div><div className="statValue">{Math.round(total*10)/10} <span className="muted">/ {target} g</span></div></div><div className="pill teal">{pct}%</div></div><div className="progressBar" style={{marginTop:12}}><div style={{width:`${pct}%`}}/></div><div className="proteinEntry"><input aria-label="Protein grams" className="input" inputMode="decimal" placeholder="grams" value={grams} onChange={e=>setGrams(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void add();}}/><button className="smallBtn primary" onClick={()=>void add()}>Add grams</button></div><div className="row" style={{marginTop:10}}><button className="smallBtn" onClick={()=>void add(10)}>+10 g</button><button className="smallBtn" onClick={()=>void add(20)}>+20 g</button><button className="smallBtn" onClick={()=>void add(30)}>+30 g</button></div></div>
    <div style={{height:12}}/><div className="card"><div className="h2" style={{marginTop:0}}>Added today</div>{day.length===0?<div className="muted">Nothing added yet.</div>:<div className="list">{day.map(x=><div className="exercise" key={x.id}><div className="row" style={{justifyContent:'space-between'}}><strong>+{x.grams} g</strong><button className="smallBtn" onClick={()=>void remove(x.id)}>Undo</button></div></div>)}</div>}</div>
  </div>;
}
