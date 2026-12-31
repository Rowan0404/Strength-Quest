import React, { useEffect, useMemo, useState } from 'react';
import Today from './Today';
import Progress from './Progress';
import { evaluateBadges } from '../lib/badges';
import Meals from './Meals';
import Settings from './Settings';
import Cardio from './Cardio';
import { getSettings, getStreak, listBadges, listSessions, listCardio, listWaterLogs, listSupplementLogs, listProteinEntries, listBenchmarks, requestPersistentStorage, setSettings as saveSettings, setStreak as saveStreak } from '../lib/db';

export type Tab = 'today'|'meals'|'cardio'|'progress'|'settings';

function NavIcon({name}:{name:Tab}){
  const paths:Record<Tab,React.ReactNode>={
    today:<><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M9 20v-6h6v6"/></>,
    meals:<><path d="M7 3v8M4 3v5c0 2 6 2 6 0V3M7 11v10M16 3c3 3 3 8 0 10v8M16 3v10h4"/></>,
    cardio:<><circle cx="7" cy="17" r="4"/><circle cx="18" cy="17" r="4"/><path d="m7 17 4-8h4l3 8M9 13h7M10 6h4"/></>,
    progress:<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
    settings:<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>
  };
  return <svg className="navIcon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

export default function App(){
  const [tab, setTab] = useState<Tab>('today');
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [streak, setStreak] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [cardio, setCardio] = useState<any[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [water, setWater] = useState<any[]>([]);
  const [supplements, setSupplements] = useState<any[]>([]);
  const [protein, setProtein] = useState<any[]>([]);
  const [benchmarks,setBenchmarks]=useState<any[]>([]);

  async function refresh(){
    const [s, st, ss, cc, ww, su, pp, bb, bm] = await Promise.all([getSettings(), getStreak(), listSessions(), listCardio(), listWaterLogs(), listSupplementLogs(), listProteinEntries(), listBadges(), listBenchmarks()]);
    setSettings(s); setStreak(st); setSessions(ss); setCardio(cc); setWater(ww); setSupplements(su); setProtein(pp); setBadges(bb);setBenchmarks(bm);
      // evaluate badge unlocks
      await evaluateBadges({ sessions: ss as any, cardio: cc as any, streakCurrent: st.current, cardioGoalMinPerWeek: (s as any).cardioGoalMinPerWeek ?? 240 });
      const bb2 = await listBadges();
      setBadges(bb2);
    setReady(true);
  }
  useEffect(()=>{ void requestPersistentStorage(); void refresh(); }, []);

  const ctx = useMemo(()=>({
    ready, settings, streak, sessions, cardio, water, supplements, protein, badges, benchmarks,
    setTab,
    async updateSettings(next:any){ setSettings(next); await saveSettings(next); },
    async updateStreak(next:any){ setStreak(next); await saveStreak(next); },
    async reload(){ await refresh(); }
  }), [ready, settings, streak, sessions, cardio, water, supplements, protein, badges, benchmarks]);

  if (!ready) return <div className="container"><div className="card">Loading…</div></div>;

  return (
    <>
      {tab==='today' && <Today ctx={ctx} />}
      {tab==='meals' && <Meals ctx={ctx} />}
      {tab==='cardio' && <Cardio ctx={ctx} />}
      {tab==='progress' && <Progress ctx={ctx} />}
      {tab==='settings' && <Settings ctx={ctx} />}

      <div className="nav">
        <button className={tab==='today' ? 'active' : ''} onClick={()=>setTab('today')}><NavIcon name="today"/><span>Today</span></button>
        <button className={tab==='meals' ? 'active' : ''} onClick={()=>setTab('meals')}><NavIcon name="meals"/><span>Protein</span></button>
        <button className={tab==='cardio' ? 'active' : ''} onClick={()=>setTab('cardio')}><NavIcon name="cardio"/><span>Move</span></button>
        <button className={tab==='progress' ? 'active' : ''} onClick={()=>setTab('progress')}><NavIcon name="progress"/><span>Progress</span></button>
        <button className={tab==='settings' ? 'active' : ''} onClick={()=>setTab('settings')}><NavIcon name="settings"/><span>Settings</span></button>
      </div>
    </>
  );
}

