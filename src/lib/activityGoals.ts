import type { CardioLog, CardioType } from './db';
export type Intensity = 'light'|'moderate'|'vigorous';
export function defaultIntensity(type:CardioType):Intensity {
  return type==='bike'||type==='incline_walk'||type==='dance'?'moderate':'light';
}
export function activityIntensity(log:CardioLog):Intensity {
  return log.intensity ?? defaultIntensity(log.type);
}
export function aerobicMinutes(log:CardioLog):number {
  const intensity=activityIntensity(log);
  return intensity==='light'?0:log.minutes*(intensity==='vigorous'?2:1);
}
export function movementMinutes(log:CardioLog):number {
  return activityIntensity(log)==='light'?log.minutes:0;
}
export type WeeklyGoal={value:number;target:number;paused?:boolean};
export function weeklyAchievement(strength:WeeklyGoal,cardio:WeeklyGoal,movement:WeeklyGoal){
  const goals=[strength,cardio,movement].filter(g=>!g.paused&&g.target>0);
  if(!goals.length)return {percent:0,tier:'Rest week'};
  const percent=Math.round(goals.reduce((n,g)=>n+Math.min(1,g.value/g.target),0)/goals.length*100);
  const meets=(g:WeeklyGoal,n:number)=>g.paused||g.target<=0||g.value>=n;
  const silver=goals.every(g=>g.value>=g.target);
  const gold=silver&&!cardio.paused&&cardio.target>0&&cardio.value>=Math.max(150,cardio.target);
  const bronze=meets(strength,Math.min(1,strength.target))&&meets(cardio,Math.min(30,cardio.target))&&meets(movement,Math.min(180,movement.target));
  return {percent,tier:gold?'Gold':silver?'Silver':bronze?'Bronze':'Building momentum'};
}
