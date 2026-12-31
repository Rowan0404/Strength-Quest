import type { SessionLog } from './db';
export type Feedback='ready'|'easy'|'hard'|'pain';
export function repRange(prescription:string){
 const m=prescription.match(/(\d+)\s*[×x]\s*(\d+)(?:[–-](\d+))?/);
 return {sets:m?Number(m[1]):2,low:m?Number(m[2]):8,high:m?Number(m[3]??m[2]):12};
}
type Options={history:SessionLog[];current:SessionLog;key:string;identity:string;prescription:string;track:string;unit:'lb'|'kg';requiredSets:number};
export function progressionAdvice(o:Options){
 const {current,key,identity,unit,track}=o;
 const target=repRange(o.prescription);
 const prior=o.history.filter(s=>s.id!==current.id&&s.finishedAt&&!s.skipLogging&&s.weightUnit===unit&&(s.gymMode??'home')===(current.gymMode??'home')&&s.exerciseIdentity&&Object.values(s.exerciseIdentity).includes(identity))
 .sort((a,b)=>(b.finishedAt??0)-(a.finishedAt??0)).slice(0,2).map(s=>{
  const k=Object.keys(s.exerciseIdentity!).find(k=>s.exerciseIdentity![k]===identity)!;
  return {s,feedback:s.exerciseFeedback?.[k],sets:s.setLogs[k]??[]};
 });
 if(current.exerciseFeedback?.[key]==='pain'||prior[0]?.feedback==='pain')return {kind:'modify',text:'Pain noted — choose a comfortable alternative or skip. Do not progress the load.'};
 if(!prior.length)return {kind:'start',text:'Choose a comfortable starting load; finish with 2–3 good reps left. Log effort to unlock progression.'};
 const first=prior[0];
 const completed=first.sets.filter(s=>s.completed);
 const weights=completed.map(s=>s.weight).filter((x):x is number=>x!=null&&Number.isFinite(x)&&x>0);
 const lastWeight=weights.length?Math.min(...weights):undefined;
 const hold=track==='time'||track==='carry';
 const reps=completed.map(s=>hold?s.seconds:s.reps);
 if(first.feedback==='hard'||reps.some(n=>n!=null&&n<target.low))return {kind:'hold',text:'Repeat or reduce load as needed; prioritize controlled form and comfortable effort.'};
 const eligible=(p:typeof first)=>!p.s.painMode&&!p.s.tiredMode&&(p.feedback==='ready'||p.feedback==='easy')&&p.sets.length>=o.requiredSets&&p.sets.every(s=>s.completed&&((hold?s.seconds:s.reps)??0)>=target.high)&&((track==='weight'||track==='carry')?p.sets.every(s=>s.weight!=null&&s.weight>0&&s.weight===lastWeight):true);
 if(prior.length<2||!prior.every(eligible))return {kind:'hold',text:`Repeat ${lastWeight!=null?lastWeight+' '+unit+' and ':''}build toward ${target.high} ${hold?'seconds':'reps'} with comfortable reserve on two sessions.`};
 if(track==='reps'||track==='time')return {kind:'progress',text:'Two comfortable sessions at the target. Try a slightly harder variation or maintain if that suits your goals.'};
 if(lastWeight==null)return {kind:'hold',text:'Log resistance before progressing.'};
 const max=current.gymMode!=='gym'&&(/dumbbell|goblet|farmer|suitcase/i.test(identity))?(unit==='lb'?50:22.7):Infinity;
 if(lastWeight>=max)return {kind:'progress',text:'At your available dumbbell limit. Maintain load or use a comfortable harder variation; no need to buy heavier weights.'};
 const step=unit==='lb'? (lastWeight<25?2.5:5): (lastWeight<12?1:2);
 const next=Math.min(max,lastWeight+step);
 if((next-lastWeight)/lastWeight>0.101)return {kind:'progress',text:'Ready to progress. Use the smallest available increase (about 2–10% if possible), or keep load and improve control.'};
 return {kind:'progress',text:`Ready to progress: try ${next} ${unit} only if available and comfortable, then return to the low end of the range.`};
}
