import {useState,useEffect} from 'react';
import {sb,data,fail,LABEL,status} from './lib';
import Picker from './Picker';

export default function Game({user}){
  const [d,set]=useState(),[err,setErr]=useState(),[season,setSeason]=useState(),[tab,setTab]=useState('Race'),[round,setRound]=useState(),[kind,setKind]=useState(),[,tick]=useState(0);
  const load=async()=>{try{setErr();set({
    me:await data(sb.from('profiles').select().eq('id',user).maybeSingle()),
    events:await data(sb.from('events').select().order('locks_at').limit(1000)),
    entries:await data(sb.from('entries').select().order('name').limit(1000)),
    board:await data(sb.from('leaderboard').select().order('total',{ascending:false})),
    mine:(await data(sb.from('predictions').select('event_id').eq('user_id',user).limit(1000))).map(x=>x.event_id)})}catch(e){setErr(e.message)}};
  useEffect(()=>{load()},[tab]);
  useEffect(()=>{const t=setInterval(()=>tick(x=>x+1),1000);return()=>clearInterval(t)},[]);
  if(err)return (<div className="card"><p>Couldn’t load: {err}</p><button onClick={load}>Try again</button></div>);
  if(!d)return 'Loading…';
  const join=x=>{x.preventDefault();data(sb.from('profiles').insert({id:user,name:x.target.nick.value.trim()})).then(load).catch(fail)};
  if(!d.me)return (<form className="card row" onSubmit={join}><input className="grow" name="nick" required minLength="2" maxLength="20" placeholder="Your player name"/><button className="pri">Join</button></form>);
  const seasons=[...new Set(d.events.map(e=>e.season))].sort();
  if(!seasons.length)return 'No F1 data yet. Run the sync workflow on GitHub.';
  const s=season||seasons.at(-1), ev=d.events.filter(e=>e.season==s);
  const rounds=[...new Set(ev.filter(e=>e.round).map(e=>e.round))];
  const next=ev.find(e=>e.round&&new Date(e.locks_at)>Date.now());
  const r=round||next?.round||rounds.at(-1);
  const list=ev.filter(e=>tab=='Race'?e.round==r:!e.round);
  const cur=list.find(e=>e.kind==kind)||list.find(e=>status(e,ev)=='open')||list[0];
  const left=next?Math.max(0,new Date(next.locks_at)-Date.now())/1000|0:0;
  const step=n=>{setRound(rounds[rounds.indexOf(r)+n]);setKind()};
  return (<><div className="row"><h1 className="grow">PIT WALL</h1><select aria-label="Season" value={s} onChange={x=>{setSeason(+x.target.value);setRound();setKind()}}>{seasons.map(x=>(<option key={x}>{x}</option>))}</select></div>
    {tab=='Race'&&next&&(<div className="hero"><div>{next.title.replace(':',', ')} locks in</div><div className="clock">{left/86400|0}d {(left/3600|0)%24}h {(left/60|0)%60}m {left%60}s</div></div>)}
    {tab=='Race'&&(<div className="row"><button aria-label="Previous race" disabled={r==rounds[0]} onClick={()=>step(-1)}>‹</button>
      <select className="grow" aria-label="Grand Prix" value={r} onChange={x=>{setRound(+x.target.value);setKind()}}>{rounds.map(x=>(<option key={x} value={x}>{x}. {ev.find(e=>e.round==x).title.split(':')[0]}</option>))}</select>
      <button aria-label="Next race" disabled={r==rounds.at(-1)} onClick={()=>step(1)}>›</button></div>)}
    {tab=='Race'||tab=='Season'?(<><div className="seg" style={{marginTop:10}}>{list.map(e=>(<button key={e.id} className={e.id==cur.id?'on':''} onClick={()=>setKind(e.kind)}>{LABEL[e.kind]}<small>{d.mine.includes(e.id)?'✓ saved':{open:'open',soon:'soon',locked:'locked'}[status(e,ev)]}</small></button>))}</div>
      {cur&&(<Picker key={cur.id} event={cur} events={ev} entries={d.entries} user={user} onSaved={()=>set(o=>({...o,mine:[...o.mine,cur.id]}))}/>)}</>)
    :tab=='Table'?(<div className="card"><table><tbody><tr><th>#</th><th>Player</th><th>Races</th><th>Season</th><th>Total</th></tr>
      {d.board.filter(b=>b.season==s).map((b,i)=>(<tr key={b.name} className={b.name==d.me.name?'me':''}><td>{['🥇','🥈','🥉'][i]||i+1}</td><td>{b.name}</td><td>{b.weekends}</td><td>{b.championship}</td><td><b>{b.total}</b></td></tr>))}</tbody></table>
      {!d.board.some(b=>b.season==s)&&(<p className="mut">Points appear once the first session has locked.</p>)}<p className="mut">Season points join the total after the last race.</p></div>)
    :(<><div className="card"><h2>Points</h2><p>Qualifying pole: <b>5</b>. Sprint qualifying pole: <b>3</b>.</p><p>Grand Prix and sprint: <b>2</b> for the exact place, <b>1</b> for a driver in the top 10 or 8. All drivers found: <b>+5 / +3</b>. All in order: <b>+15 / +10</b> more.</p><p>Drivers’ standings: <b>5</b> exact, <b>2</b> one place off, <b>+25</b> for the champion. Constructors: <b>8</b>, <b>3</b>, <b>+15</b>.</p><p className="mut">✅ exact, 🟡 in the top but wrong place, ✖ miss. Weekend picks open 5 days before the Grand Prix.</p></div>
      <p className="mut">Signed in as {d.me.name}. <button onClick={()=>sb.auth.signOut()}>Sign out</button></p></>)}
    <nav>{['Race','Season','Table','Rules'].map(t=>(<button key={t} className={t==tab?'pri':''} onClick={()=>{setTab(t);setKind()}}>{t}</button>))}</nav></>);
}
