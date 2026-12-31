import assert from 'node:assert/strict';
import {test} from 'node:test';
import {benchmarkSteps,nextAssessmentDate,benchmarkStatus,comparableSeries,assessmentCSV} from '../src/lib/healthspan.ts';
import {progressionAdvice} from '../src/lib/progression.ts';
import {getHealthspanWorkout} from '../src/data/strengthLibrary.ts';
const record=(id,date,more={})=>({id,isoDate:date,createdAt:1,protocol:1,bikeWorkload:'bike 1 level 4',bikeCadence:70,chairHeight:17,pushVariant:'floor',holdWeight:20,holdUnit:'lb',note:'',...more});
test('ten minute battery and exactly 84 calendar days including leap year',()=>{
 assert.equal(benchmarkSteps.reduce((n,s)=>n+s.seconds,0),600);
 assert.equal(nextAssessmentDate('2024-01-01'),'2024-03-25');
 const baseline=record('b','2026-12-31',{chairReps:20});
 assert.equal(benchmarkStatus([baseline],'2027-03-24').isDue,false);
 assert.equal(benchmarkStatus([baseline],'2027-03-25').isDue,true);
 assert.equal(benchmarkStatus([],'2026-12-31').isDue,true);
});
test('different exercise protocols remain separate; skip not counted as zero',()=>{
 const a=record('a','2026-01-01',{bikeHR:145,chairReps:20,holdSeconds:30});
 const b=record('b','2026-04-01',{bikeHR:135,chairHeight:18,chairReps:22,holdWeight:25,holdSeconds:20});
 const c=record('c','2026-07-01',{bikeCadence:80,bikeHR:130});
 assert.deepEqual(comparableSeries([a,b,c],'bikeHR','bike|bike 1 level 4|70').map(r=>r.value),[145,135]);
 assert.deepEqual(comparableSeries([a,b,c],'chairReps').map(r=>r.value),[22]);
 assert.deepEqual(comparableSeries([a,b,c],'holdSeconds').map(r=>r.value),[20]);
 assert.ok(assessmentCSV([a]).includes('145'));
});
const mk=(id,t,weight=25,feedback='ready',reps=12,extra={})=>({id,finishedAt:t,gymMode:'home',weightUnit:'lb',exerciseFeedback:{x:feedback},exerciseIdentity:{x:'Dumbbell Bench Press'},setLogs:{x:[{completed:true,weight,reps},{completed:true,weight,reps}]},...extra});
const cur=mk('now',3);
const advice=(history,overrides={})=>progressionAdvice({history,current:cur,key:'x',identity:'Dumbbell Bench Press',prescription:'2×8–12',track:'weight',unit:'lb',requiredSets:2,...overrides});
test('progression requires 2 matched, complete, comfortable sessions and respects capacity',()=>{
 assert.equal(advice([mk('a',1)]).kind,'hold');
 assert.equal(advice([mk('a',1),mk('b',2)]).kind,'progress');
 assert.equal(advice([mk('a',1),mk('b',2,25,'pain')]).kind,'modify');
 assert.equal(advice([mk('a',1),mk('b',2,25,'hard')]).kind,'hold');
 assert.equal(advice([mk('a',1),mk('b',2,25,'ready',10)]).kind,'hold');
 assert.equal(advice([mk('a',1),mk('b',2,25,'ready',12,{skipLogging:true})]).kind,'hold');
 assert.equal(advice([mk('a',1),mk('b',2,25,'ready',12,{weightUnit:'kg'})]).kind,'hold');
 assert.equal(advice([mk('a',1,20),mk('b',2,25)]).kind,'hold');
 assert.match(advice([mk('a',1,50),mk('b',2,50)]).text,/limit/);
});
test('healthspan templates cover all levels, equipment, A/B and variations',()=>{
 for(let level=1;level<=5;level++)for(let key of ['A','B'])for(let mode of ['home','gym'])for(let variant of [0,1])for(let express of [true,false]){
  const w=getHealthspanWorkout(level,key,mode,express,variant);
  assert.equal(w.exercises.length,5);
  assert.equal(new Set(w.exercises.map(e=>e.name)).size,5);
  assert.ok(w.exercises.every(e=>e.alternate&&e.alternate!==e.name));
  assert.ok(w.exercises.every(e=>e.prescription.startsWith(express?'2×':e.prescription.slice(0,2))));
  if(key==='B')assert.equal(w.exercises[4].track,'carry');
 }
});
