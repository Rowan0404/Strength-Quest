import program from '../data/program.json';
import type { ISODate, WorkoutKey } from './db';
import { getStrengthWorkout, getExpressStrengthWorkout, getHealthspanWorkout, type GymMode } from '../data/strengthLibrary';
import { getCoreWorkout } from '../data/coreLibrary';

const DOW_MAP: Record<string, number> = { SU:0, MO:1, TU:2, WE:3, TH:4, FR:5, SA:6 };

export function isoToday(timezone: string = 'America/Halifax'): ISODate {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date()) as ISODate;
}
export function addDaysISO(iso: ISODate, days: number): ISODate {
  const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10);
}
export function dayOfWeekISO(iso: ISODate): number { return new Date(iso + 'T00:00:00').getDay(); }

export function computeWeekNumber(startISO: ISODate, onISO: ISODate): number {
  const start = new Date(startISO + 'T00:00:00').getTime();
  const now = new Date(onISO + 'T00:00:00').getTime();
  const diffDays = Math.floor((now - start)/86400000);
  return Math.max(1, Math.min(12, Math.floor(diffDays/7)+1));
}

export function phaseForWeek(weekNumber: number){
  for (const p of (program as any).phases){
    const [a,b] = p.weeks;
    if (weekNumber>=a && weekNumber<=b) return p;
  }
  return (program as any).phases[0];
}

export function isStrengthDay(iso: ISODate, days: ('SU'|'MO'|'TU'|'WE'|'TH'|'FR'|'SA')[]): boolean{
  const dow = dayOfWeekISO(iso);
  return days.map(d=>DOW_MAP[d]).includes(dow);
}

export type PlannedStrength = { isoDate: ISODate; workoutKey: 'A'|'B'; weekNumber: number; phase: any };

export function nextPlannedStrength(startISO: ISODate, days: ('SU'|'MO'|'TU'|'WE'|'TH'|'FR'|'SA')[], fromISO: ISODate): PlannedStrength {
  const target = days.map(d=>DOW_MAP[d]).sort((a,b)=>a-b);
  let offset=0;
  while(offset<14){
    const iso = addDaysISO(fromISO, offset);
    if (target.includes(dayOfWeekISO(iso))){
      const weekNumber = computeWeekNumber(startISO, iso);
      const phase = phaseForWeek(weekNumber);
      const idx = plannedIndexSinceStart(startISO, iso, target);
      const workoutKey = (idx%2===0) ? 'A' : 'B';
      return { isoDate: iso, workoutKey, weekNumber, phase };
    }
    offset++;
  }
  const weekNumber = computeWeekNumber(startISO, fromISO);
  return { isoDate: fromISO, workoutKey: 'A', weekNumber, phase: phaseForWeek(weekNumber) };
}

function plannedIndexSinceStart(startISO: ISODate, iso: ISODate, target: number[]): number{
  let count=0; let cur=startISO;
  while(cur<=iso){
    if (target.includes(dayOfWeekISO(cur))){
      if (cur===iso) return count;
      count++;
    }
    cur = addDaysISO(cur,1);
  }
  return count;
}

export function workoutTemplate(weekNumber: number, key: WorkoutKey, strengthLevel=1, gymMode:GymMode='home', coreVariant:'A'|'B'='A',express=false,healthspan=false,variation=0){
  const p:any = program as any;

  if (key==='CORE') {
    return getCoreWorkout(strengthLevel,coreVariant);
  }

  if (key==='GLUTE') return p.templates.GLUTE_ACCESSORY;
  if (key==='PILATES') return p.templates.PILATES_UPPER;
  if(healthspan)return getHealthspanWorkout(strengthLevel,key as 'A'|'B',gymMode,express,variation);
  return (express?getExpressStrengthWorkout:getStrengthWorkout)(strengthLevel, key as 'A'|'B', gymMode);
}


export function programMeta(){ return program as any; }
