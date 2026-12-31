export type BenchmarkRecord={
 id:string; isoDate:string; protocol:1; createdAt:number;
 bikeWorkload:string; bikeCadence?:number; bikeHR?:number; bikeRPE?:number;
 chairHeight?:number; chairReps?:number; pushVariant:string; pushReps?:number;
 balanceLeft?:number; balanceRight?:number;
 holdWeight?:number; holdUnit:'lb'|'kg'; holdSeconds?:number; holdRPE?:number;
 note:string; skipped?:string[];
};
export const benchmarkSteps=[
 {title:'Warm up',seconds:120,text:'Cycle easily. Set up your chair and dumbbells beforehand.'},
 {title:'Steady cycling',seconds:180,text:'Use the same bike, resistance or watts, and cadence each test. Moderate effort; record ending heart rate and effort.'},
 {title:'Recover',seconds:60,text:'Cycle easily, then dismount carefully.'},
 {title:'Left-leg balance',seconds:30,text:'Eyes open, near a stable support. Stop timing when your foot touches down or you need support.'},
 {title:'Right-leg balance',seconds:30,text:'Repeat on the other side, using the same conditions.'},
 {title:'Chair stand',seconds:30,text:'Use the same stable chair, arms crossed; count controlled full stands. Stop if you need your arms.'},
 {title:'Rest',seconds:30,text:'Recover and prepare for push-ups.'},
 {title:'Push-ups',seconds:30,text:'Use the same incline or floor version. Count good repetitions; stop before form breaks down.'},
 {title:'Rest',seconds:30,text:'Recover and prepare a manageable pair of dumbbells.'},
 {title:'Farmer’s hold',seconds:30,text:'Hold the same weight per hand, upright, breathing normally. Stop before grip or posture fails.'},
 {title:'Record results',seconds:30,text:'Save your measurements; leave skipped or unknown results blank.'}
] as const;
export function nextAssessmentDate(date:string){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+84);return d.toISOString().slice(0,10)}
export function benchmarkStatus(records:BenchmarkRecord[],today:string){
 const sorted=[...records].filter(r=>r.isoDate<=today).sort((a,b)=>a.isoDate.localeCompare(b.isoDate)||a.createdAt-b.createdAt);
 const first=sorted[0],last=sorted.at(-1),due=last?nextAssessmentDate(last.isoDate):today;
 // Training blocks are elapsed calendar weeks since the most recent assessment.
 const week=last?Math.max(1,Math.min(12,Math.floor((Date.parse(today)-Date.parse(last.isoDate))/604800000)+1)):1;
 return {first,last,due,week,isDue:!last||today>=due};
}
export function metricComparisonKey(r:BenchmarkRecord,metric:string){
 switch(metric){
  case 'bikeHR':case 'bikeRPE':return r.bikeWorkload.trim()&&r.bikeCadence!=null?`bike|${r.bikeWorkload.trim().toLowerCase()}|${r.bikeCadence}`:undefined;
  case 'chairReps':return r.chairHeight!=null?`chair|${r.chairHeight}`:undefined;
  case 'pushReps':return r.pushVariant.trim()?`push|${r.pushVariant.trim().toLowerCase()}`:undefined;
  case 'holdSeconds':case 'holdRPE':return r.holdWeight!=null?`hold|${r.holdWeight}|${r.holdUnit}`:undefined;
  case 'balanceLeft':case 'balanceRight':return 'eyes-open|30s';
 }
}
export const metrics=[
 {key:'bikeHR',label:'Cycling heart rate',unit:'bpm',lower:true},
 {key:'bikeRPE',label:'Cycling effort',unit:'/10',lower:true},
 {key:'chairReps',label:'Chair stands',unit:'reps',lower:false},
 {key:'pushReps',label:'Push-ups',unit:'reps',lower:false},
 {key:'balanceLeft',label:'Left-leg balance',unit:'sec',lower:false},
 {key:'balanceRight',label:'Right-leg balance',unit:'sec',lower:false},
 {key:'holdSeconds',label:'Farmer’s hold',unit:'sec',lower:false},
 {key:'holdRPE',label:'Hold effort',unit:'/10',lower:true},
] as const;
export type MetricKey=typeof metrics[number]['key'];
export function comparableSeries(records:BenchmarkRecord[],key:MetricKey,group?:string){
 const candidates=[...records].filter(r=>r[key]!=null&&metricComparisonKey(r,key)).sort((a,b)=>a.isoDate.localeCompare(b.isoDate)||a.createdAt-b.createdAt);
 const k=group??(candidates.length?metricComparisonKey(candidates[candidates.length-1],key):undefined);
 return candidates.filter(r=>metricComparisonKey(r,key)===k).map(r=>({date:r.isoDate,value:r[key]!,key:k!}));
}
export function assessmentCSV(records:BenchmarkRecord[]){
 const cols=['isoDate','protocol','bikeWorkload','bikeCadence','bikeHR','bikeRPE','chairHeight','chairReps','pushVariant','pushReps','balanceLeft','balanceRight','holdWeight','holdUnit','holdSeconds','holdRPE','note','skipped'] as const;
 const escape=(x:unknown)=>'"'+String(x??'').replaceAll('"','""')+'"';
 return [cols.join(','),...records.map(r=>cols.map(k=>escape(r[k])).join(','))].join('\n');
}
