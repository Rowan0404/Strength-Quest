export type StrengthLevel = 1|2|3|4|5;
export type GymMode = 'home'|'gym';
type TrackingType = 'weight'|'reps'|'time'|'carry';
type Exercise = {name:string;prescription:string;track:TrackingType;cues?:string[];alternate?:string;alternateTrack?:TrackingType};
type Workout = {title:string;description:string;warmup:string[];cooldown:string[];exercises:Exercise[]};

const sharedWarmup=['3–5 min easy movement','5 controlled squats','5 hip hinges','5 wall or bench push-ups','5 scapular pull-ups or shoulder-blade squeezes'];
const sharedCooldown=['Easy walk and slow breathing','Brief stretch for the muscles you trained'];
const ex=(name:string,prescription:string,track:Exercise['track']='weight',cues:string[]=[]):Exercise=>({name,prescription,track,cues});
function alternateFor(name:string,mode:GymMode){
  const n=name.toLowerCase(),home=mode==='home';
  if(/hip thrust/.test(n))return home?'Banded glute bridge':'45-degree back extension';
  if(/romanian deadlift|deadlift|hip hinge/.test(n))return home?'Banded good morning':'Cable pull-through';
  if(/step-up/.test(n))return home?'Reverse lunge':'Bulgarian split squat';
  if(/split squat/.test(n))return home?'Reverse lunge':'Single-leg press';
  if(/lunge|single-leg squat/.test(n))return home?'Step-up':'Single-leg press';
  if(/squat/.test(n))return home?'Band-resisted squat to bench':'Leg press';
  if(/row/.test(n))return home?'Seated resistance-band row':'Seated cable row';
  if(/pull-up|pulldown/.test(n))return home?'Kneeling band lat pulldown':'Lat pulldown';
  if(/overhead press|shoulder press|arnold press|pike push-up/.test(n))return home?'Half-kneeling band press':'Landmine press';
  if(/bench press|chest press|push-up/.test(n))return home?'Dumbbell floor press':'Machine chest press';
  if(/thruster/.test(n))return home?'Band squat-to-press':'Dumbbell push press';
  if(/farmer carry|suitcase carry/.test(n))return home?'Band Pallof hold':'Cable Pallof walkout';
  if(/dead bug|hollow/.test(n))return 'Bird dog';
  if(/plank|body saw/.test(n))return 'Dead bug with slow exhale';
  if(/pallof|cable chop/.test(n))return home?'Resistance-band anti-rotation press':'Cable anti-rotation hold';
  if(/hanging knee raise|ab wheel/.test(n))return 'Reverse crunch';
  return home?'Resistance-band variation':'Cable variation';
}
function trackingForAlternate(name:string, fallback:TrackingType):TrackingType {
  const n=name.toLowerCase();
  if (/hold/.test(n)) return 'time';
  if (/bird dog|dead bug|reverse crunch|walkout/.test(n)) return 'reps';
  if (/band|resistance-band/.test(n)) return 'reps';
  if (/leg press|lat pulldown|cable|landmine|machine|dumbbell|step-up|good morning/.test(n)) return 'weight';
  return fallback;
}
const workout=(level:number,key:'A'|'B',mode:GymMode,description:string,exercises:Exercise[]):Workout=>({title:`Level ${level} · Workout ${key} · ${mode==='home'?'Home Gym':'Full Gym'}`,description,warmup:sharedWarmup,cooldown:sharedCooldown,exercises:exercises.map(x=>{const alternate=x.alternate??alternateFor(x.name,mode);return {...x,alternate,alternateTrack:x.alternateTrack??trackingForAlternate(alternate,x.track)};})});

export const strengthLibrary:Record<StrengthLevel,Record<'A'|'B',Record<GymMode,Workout>>> = {
  1:{
    A:{home:workout(1,'A','home','Foundation: squat, horizontal push and row. Finish sets with 2–3 good reps available.',[ex('Goblet Squat or Band-Resisted Squat','3×8–10'),ex('Dumbbell Bench Press or Band Chest Press','3×8–10'),ex('One-Arm Dumbbell Row or Band Row','3×10/side'),ex('Supported Split Squat','2×8/side'),ex('Dead Bug','2×8/side','reps')]),gym:workout(1,'A','gym','Foundation: squat, horizontal push and row. Finish sets with 2–3 good reps available.',[ex('Goblet Squat','3×8–10'),ex('Machine Chest Press','3×8–10'),ex('Seated Cable Row','3×10'),ex('Supported Split Squat','2×8/side'),ex('Pallof Press','2×10/side')])},
    B:{home:workout(1,'B','home','Foundation: hinge, vertical pull and overhead strength.',[ex('Dumbbell + Band Romanian Deadlift','3×8–10'),ex('Band-Assisted Pull-Up or Eccentric Lower','3×3–5','reps'),ex('Seated Dumbbell or Band Overhead Press','3×8'),ex('Dumbbell Hip Thrust','2×10'),ex('Suitcase Carry','3×30 sec/side','time')]),gym:workout(1,'B','gym','Foundation: hinge, vertical pull and overhead strength.',[ex('Barbell Romanian Deadlift','3×8'),ex('Lat Pulldown','3×8–10'),ex('Machine or Dumbbell Shoulder Press','3×8'),ex('Machine Hip Thrust','2×10'),ex('Farmer Carry','3×30 sec','time')])}
  },
  2:{
    A:{home:workout(2,'A','home','Build: more unilateral control and push-up volume.',[ex('Double-Dumbbell or Band Front Squat','3×8'),ex('Incline Push-Up or Band Chest Press','3×8–12','reps'),ex('Chest-Supported Dumbbell Row or Heavy Band Row','3×10'),ex('Reverse Lunge','3×8/side'),ex('Front Plank','3×30 sec','time')]),gym:workout(2,'A','gym','Build: progressive squat, press and row strength.',[ex('Barbell Box Squat','3×6–8'),ex('Dumbbell Bench Press','3×8'),ex('Chest-Supported Machine Row','3×8–10'),ex('Reverse Lunge','3×8/side'),ex('Cable Chop','3×10/side')])},
    B:{home:workout(2,'B','home','Build: stronger hinge and pull-up preparation.',[ex('Dumbbell + Band Romanian Deadlift','3×8'),ex('Band-Assisted Pull-Up or Eccentric','3×3–5','reps'),ex('Standing Dumbbell or Band Press','3×8'),ex('Single-Leg Romanian Deadlift','2×8/side'),ex('Farmer Carry','3×40 sec','time')]),gym:workout(2,'B','gym','Build: heavier hinge and vertical pulling.',[ex('Barbell Romanian Deadlift','3×6–8'),ex('Assisted Pull-Up','3×5–8','reps'),ex('Standing Barbell Press','3×6–8'),ex('Leg Press','3×10'),ex('Farmer Carry','3×40 sec','time')])}
  },
  3:{
    A:{home:workout(3,'A','home','Intermediate: full push-ups and challenging single-leg work.',[ex('Bulgarian Split Squat','4×8/side'),ex('Push-Up','4×6–12','reps'),ex('Renegade Row or Bench Row','4×8/side'),ex('Goblet Squat with Pause','3×10'),ex('Hollow Hold','3×25 sec','time')]),gym:workout(3,'A','gym','Intermediate: balanced barbell squat, bench and row.',[ex('Back Squat','4×5–8'),ex('Barbell Bench Press','4×5–8'),ex('Cable or Barbell Row','4×8'),ex('Walking Lunge','3×10/side'),ex('Hanging Knee Raise','3×8–12','reps')])},
    B:{home:workout(3,'B','home','Intermediate: heavier band-loaded hinge and first unassisted pull-ups.',[ex('Dumbbell + Heavy Band Romanian Deadlift','4×8'),ex('Pull-Up Practice','4×1–3','reps'),ex('Arnold Press or Band Overhead Press','3×8'),ex('Dumbbell Hip Thrust','3×10'),ex('Suitcase Carry','3×45 sec/side','time')]),gym:workout(3,'B','gym','Intermediate: deadlift pattern, pull-ups and overhead press.',[ex('Trap-Bar Deadlift','4×5'),ex('Pull-Up or Lightly Assisted Pull-Up','4×3–5','reps'),ex('Overhead Press','3×5–8'),ex('Barbell Hip Thrust','3×8'),ex('Heavy Farmer Carry','3×40 sec','time')])}
  },
  4:{
    A:{home:workout(4,'A','home','Advanced home: high-quality volume with limited load.',[ex('Tempo Bulgarian Split Squat','4×10/side'),ex('Push-Up','5×10–15','reps'),ex('Feet-Elevated Inverted Row or Heavy DB Row','4×10'),ex('Cyclist Goblet Squat','3×15'),ex('Body Saw Plank','3×10','reps')]),gym:workout(4,'A','gym','Advanced: heavier squat and bench with strong accessories.',[ex('Back Squat','5×4–6'),ex('Barbell Bench Press','5×4–6'),ex('Weighted Cable Row','4×6–8'),ex('Bulgarian Split Squat','3×8/side'),ex('Ab Wheel Rollout','3×6–10','reps')])},
    B:{home:workout(4,'B','home','Advanced home: progressively heavier band-loaded RDLs and pull-up volume.',[ex('Dumbbell + Heavy Band Romanian Deadlift','4×8'),ex('Pull-Up','4×2–4','reps'),ex('Single-Arm Dumbbell or Band Press','3×8/side'),ex('Single-Leg Romanian Deadlift','3×10/side'),ex('Heavy Suitcase Carry','3×60 sec/side','time')]),gym:workout(4,'B','gym','Advanced: heavy hinge, pull-ups and overhead strength.',[ex('Barbell Romanian Deadlift','4×5–6'),ex('Pull-Up','4×3–5','reps'),ex('Standing Overhead Press','4×4–6'),ex('Hack Squat or Leg Press','3×8'),ex('Heavy Farmer Carry','3×30 sec','time')])}
  },
  5:{
    A:{home:workout(5,'A','home','Performance: density and unilateral strength with home equipment.',[ex('1.5-Rep Bulgarian Split Squat','5×8/side'),ex('Push-Up','4×15–20','reps'),ex('Heavy One-Arm Dumbbell Row','5×10/side'),ex('Dumbbell Thruster','3×12'),ex('Hollow-to-Plank Complex','3×45 sec','time')]),gym:workout(5,'A','gym','Performance: above-average squat, press and row strength.',[ex('Back Squat','5×3–5'),ex('Barbell Bench Press','5×3–5'),ex('Weighted Row','5×5–8'),ex('Walking Lunge','4×10/side'),ex('Ab Wheel Rollout','4×8–12','reps')])},
    B:{home:workout(5,'B','home','Performance: five pull-ups and maximal safe tension from dumbbells plus bands.',[ex('Dumbbell + Heavy Band Romanian Deadlift','4×8–10'),ex('Pull-Up','4×3–5','reps'),ex('Pike Push-Up or Heavy Band Press','3×8–12','reps'),ex('Dumbbell + Band Hip Thrust','4×12'),ex('Heavy Farmer Carry','3×60 sec','time')]),gym:workout(5,'B','gym','Performance: 100+ lb RDL sets, five pull-ups and total-body capacity.',[ex('Barbell Romanian Deadlift','4×5'),ex('Pull-Up or Weighted Pull-Up','4×3–5','reps'),ex('Overhead Press','4×3–5'),ex('Barbell Hip Thrust','4×6'),ex('Heavy Farmer Carry','3×45 sec','time')])}
  }
};

export function getStrengthWorkout(level:number,key:'A'|'B',mode:GymMode){return strengthLibrary[Math.max(1,Math.min(5,level)) as StrengthLevel][key][mode];}


export function getExpressStrengthWorkout(level:number,key:'A'|'B',mode:GymMode):Workout {
  const full=getStrengthWorkout(level,key,mode);
  const home=mode==='home';
  const extra=key==='A'
    ? ex(home?'Dumbbell Hip Thrust':'Barbell Hip Thrust','2×8–12')
    : ex(home?'Reverse Lunge':'Leg Press','2×8–12');
  const core=key==='A'?ex('Dead Bug','2×8/side','reps'):ex('Pallof Press','2×10/side');
  // Keep the original level-specific main lifts and their history keys.
  return workout(level,key,mode,'Full-body strength and core. Keep 2–3 good reps in reserve; choose a comfortable load and rest as needed.',[
    ...full.exercises.slice(0,3).map(e=>({...e,prescription:e.prescription.replace(/^\d+\s*[×x]/,'2×')})),extra,core
  ]);
}

// Healthspan programme: preserve the legacy library for older logged sessions.
export function getHealthspanWorkout(level:number,key:'A'|'B',mode:GymMode,express:boolean,variation=0):Workout {
  const home=mode==='home',sets=express?2:3,main=`${sets}×8–12`,side=`${sets}×8–12/side`,rotation=variation%2===1;
  const withAlt=(name:string,prescription:string,track:TrackingType,alternate:string,alternateTrack:TrackingType=track,cues:string[]=[]):Exercise=>({...ex(name,prescription,track,cues),alternate,alternateTrack});
  const exercises=key==='A'?[
    withAlt(home?(level>=4?'Double-Dumbbell Front Squat':'Goblet Squat'):'Back Squat',main,'weight',home?'Dumbbell Box Squat':'Leg Press','weight',['Use a comfortable depth.']),
    withAlt(home?(rotation?'Incline Dumbbell Press':'Dumbbell Bench Press'):(rotation?'Incline Dumbbell Press':'Barbell Bench Press'),main,'weight',home?'Dumbbell Floor Press':'Machine Chest Press','weight'),
    withAlt('Seated Cable Row',main,'weight','Chest-Supported Dumbbell Row','weight'),
    withAlt(home?'Dumbbell Romanian Deadlift':'Barbell Romanian Deadlift',main,'weight','Cable Pull-Through','weight',['Hinge through the hips, stop before discomfort.']),
    withAlt(rotation?'Dead Bug':'Pallof Press','2×8–12/side',rotation?'reps':'weight',rotation?'Bird Dog':'Resistance-Band Pallof Press','reps')
  ]:[
    withAlt(rotation?'Supported Reverse Lunge':'Low Step-Up',side,'weight','Supported Split Squat','weight',['Use support and a comfortable height.']),
    withAlt(level<=2?'Lat Pulldown':level===3?'Band-Assisted Pull-Up':'Pull-Up',level<=2?main:`${sets}×3–8`,level<=2?'weight':'reps',level<=2?'Kneeling Band Lat Pulldown':'Lat Pulldown',level<=2?'reps':'weight'),
    withAlt('Seated Dumbbell Overhead Press',main,'weight','Half-Kneeling Band Press','reps'),
    withAlt(rotation?'Dumbbell Glute Bridge':'Dumbbell Hip Thrust',main,'weight',rotation?'Hip Thrust':'Glute Bridge','weight'),
    {...withAlt("Farmer's Carry",'2×30–45 sec','time',"Farmer's Hold",'time',['Use a safe clear path; breathe normally.']),track:'carry' as TrackingType,alternateTrack:'carry' as TrackingType}
  ];
  const result=workout(level,key,mode,'Train the major movement patterns with controlled form, leaving 2–3 good reps in reserve. Rest as needed.',exercises);
  return {...result,warmup:['3 min easy movement','5 comfortable squats and hip hinges','5 easy wall or bench push-ups','20 sec single-leg balance per side near support']};
}
