import {useState,useEffect} from 'react';
import {sb,data,toast,fail,color,when,opensAt,status} from './lib';

export default function Picker({event,events,entries,user,onSaved}){
  const kind=event.kind, pool=entries.filter(e=>e.season==event.season&&e.kind==(kind=='constructors'?'constructor':'driver'));
  const size={q:1,sq:1,s:8,r:10}[kind]||pool.length, state=status(event,events);
  const draft='draft:'+user+event.id;
  const [picks,set]=useState([]),[saved,setSaved]=useState([]),[all,setAll]=useState([]),[busy,setBusy]=useState(false);
  useEffect(()=>{data(sb.from('predictions').select('user_id,picks,profiles(name)').eq('event_id',event.id)).then(rows=>{
    const mine=rows.find(r=>r.user_id==user)?.picks||[];let d;try{d=JSON.parse(localStorage[draft])}catch{}
    setAll(rows);setSaved(mine);set(state=='open'&&d||mine)}).catch(fail)},[]);
  const change=p=>{set(p);try{localStorage[draft]=JSON.stringify(p)}catch{}};
  const move=(i,by)=>{const p=[...picks];[p[i],p[i+by]]=[p[i+by],p[i]];change(p)};
  const name=id=>pool.find(e=>e.id==id)?.name||id;
  const save=async()=>{setBusy(true);try{await data(sb.from('predictions').upsert({user_id:user,event_id:event.id,picks}));setSaved(picks);try{localStorage.removeItem(draft)}catch{};toast('Prediction saved ✓');onSaved()}catch(e){fail(e)}setBusy(false)};
  const res=event.result?.slice(0,size);
  const mark=(id,i)=>!res?'':res[i]==id?' ✅':res.includes(id)&&size>1?' 🟡':' ✖';
  if(state=='soon')return (<div className="card"><h2>Not open yet</h2><p className="mut">Picks open {when(opensAt(event,events))}.</p></div>);
  const dirty=picks.join()!=saved.join(), open=state=='open';
  return (<div>
    <p className="mut">{open?'Locks':'Locked'} {when(event.locks_at)}{open&&size>1?'. Tap names in finishing order.':''}</p>
    {Array.from({length:size},(_,i)=>{const id=picks[i];return (<div className="slot" key={i} style={color(id)}><b>P{i+1}</b><span className={id?'grow':'grow mut'}>{id?name(id)+mark(id,i):open&&i==picks.length?'Your next pick':'Empty'}</span>
      {open&&id&&(<>{size>1&&(<><button aria-label="Move up" disabled={!i} onClick={()=>move(i,-1)}>▲</button><button aria-label="Move down" disabled={i>=picks.length-1} onClick={()=>move(i,1)}>▼</button></>)}<button aria-label="Remove" onClick={()=>change(picks.filter((_,j)=>j!=i))}>✕</button></>)}</div>)})}
    {open&&(picks.length<size||size==1)&&(<div className="pool">{pool.filter(e=>!picks.includes(e.id)).map(e=>(<button key={e.id} style={color(e.id)} onClick={()=>change(size==1?[e.id]:[...picks,e.id])}>{e.name}</button>))}</div>)}
    {open&&(<div className="save row"><span className="grow">{picks.length<size?picks.length+' of '+size+' picked':dirty?'Not saved yet':'Saved ✓'}</span>
      <button disabled={!picks.length} onClick={()=>change([])}>Clear</button><button className="pri" disabled={busy||!dirty||picks.length!=size} onClick={save}>Save</button></div>)}
    {res&&(<div className="card"><b>{event.final?'Result':'Current standings'}</b><ol>{res.map(id=>(<li key={id}>{name(id)}</li>))}</ol></div>)}
    {!open&&(<div className="card"><b>Everyone’s picks</b>{all.length?all.map(r=>(<details key={r.user_id}><summary>{r.profiles.name}</summary><ol>{r.picks.map((p,i)=>(<li key={p}>{name(p)}{mark(p,i)}</li>))}</ol></details>)):(<p className="mut">Nobody saved a pick.</p>)}</div>)}
  </div>);
}

