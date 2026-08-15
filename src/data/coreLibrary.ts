type CoreExercise={name:string;prescription:string;track:'reps'|'time'|'weight';cues?:string[]};
type CoreWorkout={title:string;description:string;exercises:CoreExercise[]};
const ex=(name:string,prescription:string,track:CoreExercise['track']='reps',cues:string[]=[]):CoreExercise=>({name,prescription,track,cues});
const make=(level:number,key:'A'|'B',description:string,exercises:CoreExercise[]):CoreWorkout=>({title:`Level ${level} · Core ${key}`,description,exercises});

export const coreLibrary:Record<number,Record<'A'|'B',CoreWorkout>>={
  1:{
    A:make(1,'A','Foundation: controlled anti-extension and side-body stability.',[ex('Heel Slide','2×8/side'),ex('Dead Bug','2×6/side'),ex('Knee Side Plank','2×20 sec/side','time'),ex('Glute Bridge Hold','2×30 sec','time')]),
    B:make(1,'B','Foundation: trunk control, rotation resistance and back-friendly endurance.',[ex('Bird Dog','2×6/side'),ex('Tall-Kneeling Band Pallof Press','2×8/side'),ex('Bear Hover','2×20 sec','time'),ex('Suitcase Hold','2×30 sec/side','time')])
  },
  2:{
    A:make(2,'A','Build: longer levers and stronger lateral stability.',[ex('Dead Bug Heel Tap','2×8/side'),ex('Forearm Plank','2×30 sec','time'),ex('Side Plank','2×25 sec/side','time'),ex('Slow Mountain Climber','2×8/side')]),
    B:make(2,'B','Build: anti-rotation strength and controlled movement.',[ex('Half-Kneeling Band Pallof Press','2×10/side'),ex('Bear Hover Shoulder Tap','2×6/side'),ex('Bird Dog Row with Band','2×8/side'),ex('Suitcase Carry','2×40 sec/side','time')])
  },
  3:{
    A:make(3,'A','Intermediate: stronger bracing through dynamic limb movement.',[ex('Band-Resisted Dead Bug','2×8/side'),ex('Body Saw Plank','2×8'),ex('Side Plank Hip Lift','2×8/side'),ex('Reverse Crunch','2×10')]),
    B:make(3,'B','Intermediate: rotation control, carries and coordinated stability.',[ex('Split-Stance Pallof Press','2×10/side'),ex('Bear Plank Dumbbell Drag','2×8/side'),ex('Half-Kneeling Band Chop','2×8/side'),ex('Farmer Carry','2×45 sec','time')])
  },
  4:{
    A:make(4,'A','Advanced: challenging anti-extension and lateral-chain endurance.',[ex('Stability-Ball Rollout','3×8'),ex('Long-Lever Plank','2×30 sec','time'),ex('Side Plank with Top-Leg Lift','2×8/side'),ex('Hollow Hold','2×25 sec','time')]),
    B:make(4,'B','Advanced: loaded anti-rotation and total-body bracing.',[ex('Tall-Kneeling Cable Pallof Press','3×8/side','weight'),ex('Renegade Row','2×8/side','weight'),ex('Cable Chop','2×10/side','weight'),ex('Heavy Suitcase Carry','2×45 sec/side','time')])
  },
  5:{
    A:make(5,'A','Performance: high-tension anti-extension and complete trunk control.',[ex('Ab Wheel Rollout','3×8'),ex('Plank Shoulder Tap','2×12/side'),ex('Star Side Plank','2×25 sec/side','time'),ex('Hollow-Body Rock','2×12')]),
    B:make(5,'B','Performance: heavy carries and strong multi-directional bracing.',[ex('Cable Pallof Press Walkout','3×6/side','weight'),ex('Renegade Row','3×8/side','weight'),ex('Half-Kneeling Cable Lift','2×10/side','weight'),ex('Heavy Farmer Carry','2×60 sec','time')])
  }
};
export function getCoreWorkout(level:number,key:'A'|'B'){return coreLibrary[Math.max(1,Math.min(5,level))][key];}
