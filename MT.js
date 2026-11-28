'use client';
import { useState, useEffect, useRef } from 'react';

const LINKS = { YouTube: 'https://youtube.com/@MT', Kick: 'https://kick.com/MT', Facebook: 'https://facebook.com/MT', TikTok: 'https://tiktok.com/@mt' };
const SCH = [['Sun', 'YouTube'], ['Mon', 'Kick'], ['Tue', 'TikTok'], ['Wed', 'YouTube'], ['Thu', 'Facebook'], ['Fri', 'Kick'], ['Sat', 'TikTok']];
const BAD = ['fuck', 'shit', 'bitch', 'asshole', 'idiot', 'stupid', 'scam', 'nazi'];
const SKILLS = ['Marketing', 'Sales', 'Finance', 'Security', 'Video', 'Support', 'Ads', 'Developer'];
const TASKS = [
  ...['YouTube', 'Kick', 'Facebook', 'TikTok'].map(p => ({ id: 'sub-' + p, t: 'Subscribe on ' + p + ' MT', p: 50, link: p })),
  { id: 'lc', t: 'Like + comment on the last 3 posts', p: 30, link: 'YouTube', daily: 1 },
  { id: 'share', t: 'Share MT with a friend', p: 20, daily: 1 },
  { id: 'login', t: 'Daily login', p: 10, daily: 1 },
  { id: 'profile', t: 'Complete profile (PUBG ID)', p: 40 },
];
const TOPICS = ['PUBG UC giveaway tips', 'Top 5 clutch moments', 'This week live schedule', 'VIP tournament teaser', 'Points and levels explained', 'Community highlights'];
const VERS = ['Short 15s', 'Short 30s', 'Caption-led', 'Clip + story'];
const DEF = { users: {}, me: null, msgs: [], tours: [], reqs: [], batches: [], vipReq: [], vipSales: [], vids: [], att: [], props: [], mgr: null, skills: Object.fromEntries(SKILLS.map(s => [s, true])), bal: { recharge: 150, reserve: 50, ads: 0, dev: 0 } };

const today = () => new Date().toISOString().slice(0, 10);
const isVip = u => !!u && u.vipUntil > Date.now();
const level = x => (x >= 20000 ? 'Legendary' : x >= 5000 ? 'Pro' : 'Beginner');
const clean = t => BAD.reduce((s, w) => s.replace(new RegExp(w, 'gi'), '***'), String(t).slice(0, 300));
const daysLeft = u => Math.ceil((u.vipUntil - Date.now()) / 864e5);
const uid = () => Date.now() + '' + Math.floor(Math.random() * 1e4);

// Add points to a user (VIP x3, daily cap on task points). Returns points gained.
function give(n, name, p, live) {
  const u = n.users[name]; if (!u) return 0;
  const k = today(); if (!u.cap || u.cap.d !== k) u.cap = { d: k, v: 0 };
  if (!live && u.cap.v + p > 300) return 0;
  if (!live) u.cap.v += p;
  const g = p * (isVip(u) ? 3 : 1);
  u.pts += g; u.xp += g; return g;
}

function Logo({ s = 34 }) {
  return (<svg width={s} height={s} viewBox="0 0 512 512"><rect width="512" height="512" rx="96" fill="#0e0b05" stroke="#d4af37" strokeWidth="14" /><path d="M110 390V122h60l86 140 86-140h60v268h-52V218l-94 148-94-148v172z" fill="#d4af37" /></svg>);
}

export default function MT({ admin }) {
  const [db, setDb] = useState(null);
  const [tab, setTab] = useState(admin ? 'Manager' : 'Home');
  const [mgr, setMgr] = useState(false);

  useEffect(() => {
    let d = {}; try { d = JSON.parse(localStorage.getItem('mt_db') || '{}'); } catch (e) {}
    setDb({ ...DEF, ...d, skills: { ...DEF.skills, ...(d.skills || {}) }, bal: { ...DEF.bal, ...(d.bal || {}) } });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);
  useEffect(() => { if (db) try { localStorage.setItem('mt_db', JSON.stringify(db)); } catch (e) {} }, [db]);
  const u = db && db.me ? db.users[db.me] : null;
  useEffect(() => { document.body.classList.toggle('vip', isVip(u)); }, [u]);

  if (!db) return <div className="wrap">Loading…</div>;
  const upd = fn => setDb(d => { const n = structuredClone(d); fn(n); return n; });
  const c = { db, upd, u, mgr, setMgr, setTab };
  const tabs = ['Home', 'Tasks', 'Live', 'Points', 'UC', 'VIP', 'Chat', 'Tournaments', 'Manager'];

  return (
    <div className="wrap">
      <div className="hd"><Logo /><b>MT</b>{isVip(u) && <span className="badge">VIP</span>}<span className="sp" />
        {u ? <span>{u.pts} pts · {level(u.xp)}</span> : null}
        {u && <button className="g" onClick={() => upd(n => { n.me = null; })}>Logout</button>}</div>
      {isVip(u) && daysLeft(u) <= 3 && <div className="warn">Your VIP expires in {daysLeft(u)} day(s). Renew in the VIP tab.</div>}
      <div className="nav">{tabs.map(t => <button key={t} className={tab === t ? '' : 'g'} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === 'Home' && <Home c={c} />}
      {tab === 'Tasks' && <Tasks c={c} />}
      {tab === 'Live' && <Live c={c} />}
      {tab === 'Points' && <Points c={c} />}
      {tab === 'UC' && <UC c={c} />}
      {tab === 'VIP' && <VIP c={c} />}
      {tab === 'Chat' && <Chat c={c} />}
      {tab === 'Tournaments' && <Tourn c={c} />}
      {tab === 'Manager' && <Manager c={c} />}
    </div>
  );
}

function NeedLogin({ c }) { return <div className="card">Please <a href="#" onClick={e => { e.preventDefault(); c.setTab('Home'); }} style={{ color: '#d4af37' }}>register or log in</a> first.</div>; }

function Home({ c }) {
  const { db, upd, u } = c;
  const [mode, setMode] = useState('Register'); const [name, setName] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  const go = () => {
    const nm = name.trim(); setErr('');
    if (nm.length < 3 || pw.length < 4) return setErr('Name needs 3+ characters and password 4+.');
    if (mode === 'Register') {
      if (db.users[nm]) return setErr('That name is taken.');
      upd(n => { n.users[nm] = { pw: btoa(pw), pts: 0, xp: 0, pubg: '', team: '', vipUntil: 0, vipPaid: false, done: {}, log: [] }; n.me = nm; });
    } else {
      const x = db.users[nm]; if (!x || x.pw !== btoa(pw)) return setErr('Wrong name or password.');
      upd(n => { n.me = nm; });
    }
  };
  return (<>
    <div className="card" style={{ textAlign: 'center' }}><Logo s={90} /><h1>MT</h1>
      <p className="mut">Platform + TikTok + YouTube + Facebook + Kick. Earn points, win UC, join live shows and tournaments.</p></div>
    {u ? <div className="card">Welcome back, <b>{db.me}</b>. {u.pts} points · {level(u.xp)}.<br /><button style={{ marginTop: 8 }} onClick={() => c.setTab('Tasks')}>Go to tasks</button></div> :
      <div className="card"><div className="row"><button className={mode === 'Register' ? '' : 'g'} onClick={() => setMode('Register')}>Register</button><button className={mode === 'Login' ? '' : 'g'} onClick={() => setMode('Login')}>Login</button></div>
        <input placeholder="Username" value={name} onChange={e => setName(e.target.value)} />
        <input placeholder="Password" type="password" value={pw} onChange={e => setPw(e.target.value)} />
        {err && <div className="warn">{err}</div>}<button onClick={go}>{mode}</button></div>}
    <div className="card"><b>Install MT:</b> open this site in Chrome or Safari and choose “Install app” / “Add to Home Screen”.</div>
  </>);
}

function Tasks({ c }) {
  const { db, upd, u } = c; const opened = useRef({}); const [msg, setMsg] = useState(''); const [pubg, setPubg] = useState(u ? u.pubg : ''); const [team, setTeam] = useState(u ? u.team : '');
  if (!u) return <NeedLogin c={c} />;
  const key = t => (t.daily ? t.id + today() : t.id);
  const open = t => { window.open(LINKS[t.link], '_blank'); opened.current[t.id] = Date.now(); };
  const claim = t => {
    if (t.link && Date.now() - (opened.current[t.id] || 0) < 8000) return setMsg('Open the link first and stay 8 seconds, then claim.');
    if (t.id === 'profile' && u.pubg.trim().length < 5) return setMsg('Save your PUBG ID below first.');
    let g = 0;
    upd(n => { const x = n.users[n.me]; if (x.done[key(t)]) return; g = give(n, n.me, t.p); if (g) { x.done[key(t)] = 1; x.log.unshift(t.t + ' +' + g); x.log = x.log.slice(0, 10); } });
    setMsg(g ? 'Points added.' : 'Already claimed or daily task cap reached.');
  };
  return (<>
    <h2>Follow MT</h2>
    {Object.keys(LINKS).map(p => <a key={p} className="btn big" href={LINKS[p]} target="_blank" rel="noreferrer">{p === 'TikTok' ? 'TikTok @mt' : p + ' MT'}</a>)}
    <h2>Tasks</h2>{msg && <div className="warn">{msg}</div>}
    {TASKS.map(t => { const d = u.done[key(t)]; return (<div className="card row" key={t.id}><div style={{ flex: 1 }}>{t.t}<div className="mut">+{t.p}{isVip(u) ? ' ×3' : ''} pts{t.daily ? ' · daily' : ''}</div></div>
      {t.link && !d && <button className="g" onClick={() => open(t)}>Open</button>}
      <button disabled={!!d} onClick={() => claim(t)}>{d ? 'Done' : 'Claim'}</button></div>); })}
    <div className="card"><h3>Profile</h3><input placeholder="PUBG ID" value={pubg} onChange={e => setPubg(e.target.value)} />
      <input placeholder="Team name (for team chat)" value={team} onChange={e => setTeam(e.target.value)} />
      <button onClick={() => { upd(n => { n.users[n.me].pubg = pubg.replace(/\D/g, '').slice(0, 14); n.users[n.me].team = team.trim().slice(0, 20); }); setMsg('Profile saved.'); }}>Save profile</button></div>
  </>);
}

function Live({ c }) {
  const { db, upd, u } = c; const [run, setRun] = useState(false); const [sec, setSec] = useState(0); const [cm, setCm] = useState(''); const [msg, setMsg] = useState('');
  useEffect(() => { if (!run) return; const i = setInterval(() => { if (!document.hidden) setSec(s => s + 1); }, 1000); return () => clearInterval(i); }, [run]);
  const [dn, pf] = SCH[new Date().getDay()]; const k = 'live' + today();
  const done = u && u.done[k]; const ok = sec >= 600 && cm.trim().length >= 5;
  const claim = () => { let g = 0; upd(n => { const x = n.users[n.me]; if (x.done[k]) return; x.done[k] = 1; g = give(n, n.me, 100, true); n.att.push({ user: n.me, d: today(), p: pf }); }); setRun(false); setMsg('Live points added: +' + g); };
  return (<>
    <h2>Live schedule</h2>
    <div className="card">{SCH.map(([d, p], i) => <div key={d} className="row"><b style={{ width: 50, color: i === new Date().getDay() ? '#d4af37' : undefined }}>{d}</b>{p}</div>)}</div>
    <div className="card"><h3>Today: {pf} live ({dn})</h3>
      <a className="btn" href={LINKS[pf]} target="_blank" rel="noreferrer">Open {pf} live</a>
      {!u ? <NeedLogin c={c} /> : done ? <p>You already got today’s live points.</p> : <>
        <p className="mut">Stay 10 minutes with this tab visible and post a comment. Timer pauses when the tab is hidden. Reward: 100 pts.</p>
        <div className="stat">{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')} / 10:00</div>
        <div className="bar"><i style={{ width: Math.min(100, sec / 6) + '%' }} /></div>
        <button style={{ margin: '8px 0' }} onClick={() => setRun(!run)}>{run ? 'Pause' : 'Start watching'}</button>
        <input placeholder="Type the comment you posted in the live chat" value={cm} onChange={e => setCm(e.target.value)} />
        <button disabled={!ok} onClick={claim}>Claim live points</button></>}
      {msg && <div className="warn">{msg}</div>}</div>
  </>);
}

function Points({ c }) {
  const { u } = c; if (!u) return <NeedLogin c={c} />;
  const nx = u.xp >= 20000 ? null : u.xp >= 5000 ? 20000 : 5000;
  return (<>
    <div className="card"><div className="stat">{u.pts} points</div><div>Level: <b>{level(u.xp)}</b> · lifetime {u.xp}</div>
      {nx && <><div className="bar" style={{ margin: '8px 0' }}><i style={{ width: Math.min(100, u.xp / nx * 100) + '%' }} /></div><div className="mut">{nx - u.xp} more to {nx === 5000 ? 'Pro' : 'Legendary'}</div></>}</div>
    <div className="card"><b>Levels</b><br />Beginner: start · Pro: 5000 · Legendary: 20000<br /><b>VIP:</b> ×3 points on everything you earn.</div>
    <div className="card"><b>Anti-cheat</b><div className="mut">Each task once (or once per day). Links must be opened for 8 seconds before claiming. Live timer pauses if the tab is hidden. Daily task cap of 300 base points. Manager reviews all UC requests.</div></div>
    <div className="card"><b>Recent</b>{u.log.length ? u.log.map((l, i) => <div key={i} className="mut">{l}</div>) : <div className="mut">No activity yet.</div>}</div>
  </>);
}

function UC({ c }) {
  const { db, upd, u } = c; const [n, setN] = useState(1); const [msg, setMsg] = useState('');
  if (!u) return <NeedLogin c={c} />;
  const mine = db.reqs.filter(r => r.user === db.me);
  const req = () => {
    const units = Math.floor(Number(n));
    if (!u.pubg) return setMsg('Add your PUBG ID in the Tasks tab (Profile) first.');
    if (units < 1 || units > 50) return setMsg('Choose 1 to 50 units.');
    if (u.pts < units * 1000) return setMsg('Not enough points. You need ' + units * 1000 + '.');
    upd(x => { x.users[x.me].pts -= units * 1000; x.reqs.push({ id: uid(), user: x.me, pubg: x.users[x.me].pubg, units, status: 'pending', t: Date.now() }); });
    setMsg('Request sent. The manager recharges in a batch.');
  };
  return (<>
    <div className="card"><h3>UC recharge</h3><p>1000 points = 10 UC. PUBG ID: <b>{u.pubg || 'not set'}</b></p>
      <input type="number" min="1" max="50" value={n} onChange={e => setN(e.target.value)} />
      <div className="mut">{Math.floor(Number(n)) * 1000 || 0} points → {Math.floor(Number(n)) * 10 || 0} UC. Nothing is charged automatically; the manager approves batches.</div>
      <button style={{ marginTop: 8 }} onClick={req}>Request UC</button>{msg && <div className="warn">{msg}</div>}</div>
    <div className="card"><b>My requests</b>{mine.length ? mine.map(r => <div key={r.id} className="msg">{r.units * 10} UC · {r.status}</div>) : <div className="mut">None yet.</div>}</div>
  </>);
}

function VIP({ c }) {
  const { db, upd, u } = c; const [msg, setMsg] = useState('');
  if (!u) return <NeedLogin c={c} />;
  const first = !u.vipPaid; const eur = first ? 5 : 10; const days = first ? 14 : 30;
  const pend = db.vipReq.some(r => r.user === db.me && r.status === 'pending');
  return (<>
    <div className="card vipcard"><h3>MT VIP</h3>
      <div>{first ? '5 € for the first 2 weeks' : '10 € per 30 days'}</div>
      <ul><li>Gold background and VIP badge</li><li>×3 points on everything</li><li>VIP-only tournaments</li><li>Expiry alert before it ends</li></ul>
      <div>{isVip(u) ? 'Active until ' + new Date(u.vipUntil).toLocaleDateString() + ' (' + daysLeft(u) + ' days left)' : 'Not active'}</div></div>
    <div className="card"><p className="mut">Pay {eur} € to MT via PayPal Business, then send the request. The manager confirms your payment and activates VIP. Nothing is charged by this app.</p>
      <button disabled={pend} onClick={() => { upd(n => { n.vipReq.push({ id: uid(), user: n.me, eur, days, status: 'pending' }); }); setMsg('Request sent.'); }}>{pend ? 'Waiting for manager' : (isVip(u) ? 'Renew VIP' : 'Request VIP') + ' (' + eur + ' €)'}</button>{msg && <div className="warn">{msg}</div>}</div>
  </>);
}

function Chat({ c, fixed }) {
  const { db, upd, u, mgr } = c; const [mode, setMode] = useState('public'); const [to, setTo] = useState(''); const [txt, setTxt] = useState('');
  if (!u) return <NeedLogin c={c} />;
  const key = fixed || (mode === 'public' ? 'pub' : mode === 'private' ? 'p:' + [db.me, to.trim()].sort().join('|') : 't:' + u.team);
  const ok = fixed || mode === 'public' || (mode === 'private' && to.trim()) || (mode === 'team' && u.team);
  const list = db.msgs.filter(m => m.ch === key).slice(-50);
  const send = () => {
    if (!txt.trim() || !ok) return;
    const last = [...db.msgs].reverse().find(m => m.from === db.me);
    if (last && Date.now() - last.t < 2000) return;
    upd(n => { n.msgs.push({ id: uid(), ch: key, from: n.me, text: clean(txt), t: Date.now() }); n.msgs = n.msgs.slice(-500); }); setTxt('');
  };
  return (<div className="card">
    {!fixed && <div className="row"><button className={mode === 'public' ? '' : 'g'} onClick={() => setMode('public')}>Public</button><button className={mode === 'private' ? '' : 'g'} onClick={() => setMode('private')}>Private</button><button className={mode === 'team' ? '' : 'g'} onClick={() => setMode('team')}>Team</button></div>}
    {!fixed && mode === 'private' && <input placeholder="Username to chat with" value={to} onChange={e => setTo(e.target.value)} />}
    {!fixed && mode === 'team' && !u.team && <div className="warn">Set your team name in Tasks → Profile.</div>}
    <div style={{ maxHeight: 260, overflowY: 'auto', margin: '8px 0' }}>{list.length ? list.map(m => <div className="msg" key={m.id}><b>{m.from}</b> <small>{new Date(m.t).toLocaleTimeString()}</small><br />{m.text}{mgr && <button className="g" style={{ marginLeft: 8, padding: '2px 8px' }} onClick={() => upd(n => { n.msgs = n.msgs.filter(x => x.id !== m.id); })}>Delete</button>}</div>) : <div className="mut">No messages yet.</div>}</div>
    <div className="row"><input placeholder="Message" value={txt} onChange={e => setTxt(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button onClick={send}>Send</button></div>
    <div className="mut">Bad words are masked automatically. Managers can delete messages.</div>
  </div>);
}

function Tourn({ c }) {
  const { db, upd, u } = c; const [sel, setSel] = useState(null);
  return (<>
    <h2>Tournaments</h2>
    {!db.tours.length && <div className="card mut">No tournaments yet. The manager creates them at /admin.</div>}
    {db.tours.map(t => <div key={t.id} className={'card' + (t.vip ? ' vipcard' : '')}><h3>{t.title} {t.vip && <span className="badge" style={{ background: '#1a1303', color: '#d4af37' }}>VIP</span>}</h3>
      <div>Prize: {t.prize} · {new Date(t.time).toLocaleString()}</div>
      <button style={{ marginTop: 6 }} onClick={() => setSel(sel === t.id ? null : t.id)}>{sel === t.id ? 'Close chat' : 'Open chat'}</button>
      {sel === t.id && (t.vip && !isVip(u) ? <div className="warn">VIP members only.</div> : <Chat c={c} fixed={'T:' + t.id} />)}</div>)}
  </>);
}

function Manager({ c }) {
  const { db, upd, mgr, setMgr } = c; const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [sec, setSec] = useState('Dashboard');
  if (!mgr) return (<div className="card"><h3>Manager panel</h3>
    <p className="mut">{db.mgr ? 'Enter your manager password.' : 'First time: create your manager password (6+ characters).'}</p>
    <input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Manager password" />{err && <div className="warn">{err}</div>}
    <button onClick={() => { if (!db.mgr) { if (pw.length < 6) return setErr('Use 6+ characters.'); upd(n => { n.mgr = btoa(pw); }); setMgr(true); } else if (btoa(pw) === db.mgr) setMgr(true); else setErr('Wrong password.'); }}>{db.mgr ? 'Enter' : 'Create password'}</button></div>);
  const S = ['Dashboard', 'Recharge', 'VIP', 'Video', 'Budget', 'Claude', 'Moderation', 'Tournaments'];
  return (<>
    <div className="row">{S.map(s => <button key={s} className={sec === s ? '' : 'g'} onClick={() => setSec(s)}>{s}</button>)}<button className="g" onClick={() => setMgr(false)}>Lock</button></div>
    {sec === 'Dashboard' && <Dash c={c} />}{sec === 'Recharge' && <Recharge c={c} />}{sec === 'VIP' && <VipAdmin c={c} />}{sec === 'Video' && <Video c={c} />}
    {sec === 'Budget' && <Budget c={c} />}{sec === 'Claude' && <ClaudeBox c={c} />}{sec === 'Moderation' && <Mod c={c} />}{sec === 'Tournaments' && <TourAdmin c={c} />}
  </>);
}

function Dash({ c }) {
  const { db } = c; const b = db.bal; const rev = db.vipSales.reduce((s, x) => s + x.eur, 0);
  const items = [['Profit (VIP revenue)', rev + ' €'], ['Balance', b.recharge + b.reserve + b.ads + b.dev + ' €'], ['Members', Object.keys(db.users).length], ['VIP sales', db.vipSales.length], ['Recharge batches', db.batches.length], ['Video batches', db.vids.length], ['Live attendance today', db.att.filter(a => a.d === today()).length], ['Live attendance total', db.att.length]];
  return (<><div className="grid">{items.map(([k, v]) => <div className="card" key={k}><div className="mut">{k}</div><div className="stat">{v}</div></div>)}</div>
    <div className="card"><b>Balance split</b><div>Recharge {b.recharge} € · Reserve {b.reserve} € · Ads {b.ads} € · Dev {b.dev} € (free)</div></div></>);
}

function Recharge({ c }) {
  const { db, upd } = c; const [n, setN] = useState(10);
  const pend = db.reqs.filter(r => r.status === 'pending');
  let sum = 0; const pick = []; for (const r of pend) { if (sum + r.units <= Number(n)) { sum += r.units; pick.push(r); } }
  const approve = () => { if (!pick.length) return; const ids = pick.map(r => r.id); upd(x => { x.reqs.forEach(r => { if (ids.includes(r.id)) r.status = 'approved'; }); x.batches.push({ id: uid(), t: Date.now(), uc: sum * 10, items: pick.map(r => ({ pubg: r.pubg, user: r.user, uc: r.units * 10 })) }); }); };
  return (<>
    <div className="card"><b>Batch by number</b><input type="number" value={n} onChange={e => setN(e.target.value)} />
      <div>Number {n} × 10 UC = <b>{Number(n) * 10} UC</b> max. Selected: {pick.length} requests, <b>{sum * 10} UC</b>.</div>
      {pick.map(r => <div key={r.id} className="msg">{r.user} · PUBG {r.pubg} · {r.units * 10} UC</div>)}
      <button style={{ marginTop: 8 }} disabled={!pick.length} onClick={approve}>Approve All</button>
      <div className="mut">Approving records the batch. You then recharge the PUBG IDs manually. Nothing is charged automatically.</div></div>
    <div className="card"><b>Pending: {pend.length}</b></div>
    {db.batches.slice().reverse().map(b => <div key={b.id} className="card"><b>Batch {new Date(b.t).toLocaleString()} · {b.uc} UC</b>{b.items.map((i, k) => <div key={k} className="mut">{i.pubg} ({i.user}) {i.uc} UC</div>)}</div>)}
  </>);
}

function VipAdmin({ c }) {
  const { db, upd } = c; const pend = db.vipReq.filter(r => r.status === 'pending');
  const approve = ids => upd(n => { n.vipReq.forEach(r => { if (ids.includes(r.id) && r.status === 'pending') { const u = n.users[r.user]; if (u) { u.vipUntil = Math.max(Date.now(), u.vipUntil || 0) + r.days * 864e5; u.vipPaid = true; n.vipSales.push({ user: r.user, eur: r.eur, t: Date.now() }); } r.status = 'approved'; } }); });
  return (<><div className="card"><b>VIP requests ({pend.length})</b><div className="mut">Approve only after you see the PayPal payment.</div>
    {pend.map(r => <div key={r.id} className="row msg"><span style={{ flex: 1 }}>{r.user} · {r.eur} € · {r.days} days</span><button onClick={() => approve([r.id])}>Approve</button></div>)}
    <button style={{ marginTop: 8 }} disabled={!pend.length} onClick={() => approve(pend.map(r => r.id))}>Approve All</button></div>
    <div className="card"><b>Sales:</b> {db.vipSales.length} · {db.vipSales.reduce((s, x) => s + x.eur, 0)} €</div></>);
}

function Video({ c }) {
  const { db, upd } = c;
  const prep = () => upd(n => { n.vids.push({ id: uid(), d: today(), status: 'ready', videos: TOPICS.map(t => ({ title: t, plat: Object.fromEntries(Object.keys(LINKS).map(p => [p, VERS.map(v => t + ' — ' + p + ' · ' + v)])) })) }); });
  return (<><div className="card"><b>Video batch</b><div className="mut">Claude prepares 6 videos per day, 4 versions per platform (YouTube, Kick, Facebook, TikTok). Nothing is posted automatically.</div>
    <button style={{ marginTop: 8 }} onClick={prep}>Prepare today’s batch</button></div>
    {db.vids.slice().reverse().map(b => <div className="card" key={b.id}><b>{b.d} · {b.videos.length} videos × 4 platforms × 4 versions · {b.status}</b>
      {b.videos.map(v => <div key={v.title} className="mut">• {v.title}</div>)}
      <button style={{ marginTop: 8 }} disabled={b.status !== 'ready'} onClick={() => upd(n => { n.vids.find(x => x.id === b.id).status = 'published'; })}>{b.status === 'ready' ? 'Publish All' : 'Published'}</button>
      {b.status === 'ready' && <div className="mut">Publish All marks the batch approved. You upload the files on each platform yourself.</div>}</div>)}</>);
}

function Budget({ c }) {
  const { db, upd } = c; const b = db.bal;
  const prep = () => upd(n => { n.props = [{ id: uid(), t: 'Recharge pool (UC for members)', a: b.recharge, s: 'pending' }, { id: uid(), t: 'Reserve (emergency / refunds)', a: b.reserve, s: 'pending' }, { id: uid(), t: 'Ads', a: b.ads, s: 'pending' }, { id: uid(), t: 'Developer (free tools only)', a: b.dev, s: 'pending' }]; });
  const ap = ids => upd(n => { n.props.forEach(p => { if (ids.includes(p.id)) p.s = 'approved'; }); });
  const pend = db.props.filter(p => p.s === 'pending');
  return (<><div className="card"><b>Budget: 200 € PayPal Business</b><div className="mut">Claude prepares the plan. You approve. No automatic payments.</div>
    <button style={{ marginTop: 8 }} onClick={prep}>Prepare plan</button></div>
    {db.props.map(p => <div key={p.id} className="card row"><span style={{ flex: 1 }}>{p.t}: <b>{p.a} €</b></span><button disabled={p.s !== 'pending'} onClick={() => ap([p.id])}>{p.s === 'pending' ? 'Approve' : 'Approved'}</button></div>)}
    {pend.length > 0 && <button onClick={() => ap(pend.map(p => p.id))}>Approve All</button>}</>);
}

function ClaudeBox({ c }) {
  const { db, upd } = c; const [q, setQ] = useState(''); const [out, setOut] = useState(''); const [busy, setBusy] = useState(false);
  const [gate, setGate] = useState(() => { try { return sessionStorage.getItem('mt_gate') || ''; } catch (e) { return ''; } });
  const ask = async prompt => {
    setBusy(true); setOut('');
    try { sessionStorage.setItem('mt_gate', gate); } catch (e) {}
    const skills = Object.keys(db.skills).filter(s => db.skills[s]);
    try {
      const r = await fetch('/api/claude', { method: 'POST', headers: { 'content-type': 'application/json', 'x-gate': gate }, body: JSON.stringify({ prompt, skills }) });
      const d = await r.json(); setOut(d.text || d.error || 'No answer.');
    } catch (e) { setOut('Could not reach Claude.'); }
    setBusy(false);
  };
  const report = () => ask('Daily report. Stats: ' + JSON.stringify({ members: Object.keys(db.users).length, vipSales: db.vipSales.length, vipRevenueEUR: db.vipSales.reduce((s, x) => s + x.eur, 0), pendingRecharges: db.reqs.filter(r => r.status === 'pending').length, recharges: db.batches.length, videoBatches: db.vids.length, liveToday: db.att.filter(a => a.d === today()).length, balance: db.bal }) + '. Give a short report and 3 recommended actions for the manager to approve.');
  return (<>
    <div className="card"><b>Skills</b><div className="row" style={{ marginTop: 6 }}>{SKILLS.map(s => <button key={s} className={db.skills[s] ? '' : 'g'} onClick={() => upd(n => { n.skills[s] = !n.skills[s]; })}>{s} {db.skills[s] ? 'ON' : 'OFF'}</button>)}</div></div>
    <div className="card"><input type="password" placeholder="Gate key (MT_API_GATE from Vercel)" value={gate} onChange={e => setGate(e.target.value)} />
      <textarea rows="3" placeholder="Ask Claude…" value={q} onChange={e => setQ(e.target.value)} />
      <div className="row"><button disabled={busy || !q.trim()} onClick={() => ask(q)}>Ask Claude</button><button className="g" disabled={busy} onClick={report}>Daily report</button></div>
      {busy && <div className="mut">Claude is working…</div>}{out && <pre>{out}</pre>}</div></>);
}

function Mod({ c }) {
  const { db, upd } = c;
  return (<div className="card"><b>Recent messages</b><div className="mut">Masked words: {BAD.join(', ')}</div>
    {db.msgs.slice(-30).reverse().map(m => <div key={m.id} className="msg"><b>{m.from}</b> [{m.ch.startsWith('T:') ? 'tournament' : m.ch === 'pub' ? 'public' : m.ch.startsWith('t:') ? 'team' : 'private'}] {m.text}
      <button className="g" style={{ marginLeft: 8, padding: '2px 8px' }} onClick={() => upd(n => { n.msgs = n.msgs.filter(x => x.id !== m.id); })}>Delete</button></div>)}</div>);
}

function TourAdmin({ c }) {
  const { db, upd } = c; const [f, setF] = useState({ title: '', prize: '', time: '', vip: false });
  const add = () => { if (!f.title.trim() || !f.time) return; upd(n => { n.tours.push({ id: uid(), title: f.title.trim(), prize: f.prize.trim() || '—', time: f.time, vip: f.vip }); }); setF({ title: '', prize: '', time: '', vip: false }); };
  return (<><div className="card"><b>Create tournament</b>
    <input placeholder="Title" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
    <input placeholder="Prize (e.g. 600 UC)" value={f.prize} onChange={e => setF({ ...f, prize: e.target.value })} />
    <input type="datetime-local" value={f.time} onChange={e => setF({ ...f, time: e.target.value })} />
    <label><input type="checkbox" style={{ width: 'auto' }} checked={f.vip} onChange={e => setF({ ...f, vip: e.target.checked })} /> VIP only</label><br />
    <button onClick={add}>Create</button></div>
    {db.tours.map(t => <div key={t.id} className="card row"><span style={{ flex: 1 }}>{t.title} · {t.prize} · {new Date(t.time).toLocaleString()}</span><button className="g" onClick={() => upd(n => { n.tours = n.tours.filter(x => x.id !== t.id); })}>Delete</button></div>)}</>);
}
