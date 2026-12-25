import {useState,useEffect} from 'react';
import {sb,data,toast,fail} from './lib';

export default function Login(){
  const [isNew,setNew]=useState(false),[busy,setBusy]=useState(false);
  const go=async x=>{x.preventDefault();setBusy(true);const f=Object.fromEntries(new FormData(x.target));
    const {data,error}=await sb.auth[isNew?'signUp':'signInWithPassword'](f);setBusy(false);
    if(error)fail(error);else if(!data.session)toast('Check your email to confirm your account.')};
  return (<><div className="hero"><h1>PIT WALL</h1><p>Call the grid. Beat your friends.</p></div>
    <form className="card" onSubmit={go}>
    <p><input className="grow" style={{width:'100%'}} name="email" type="email" required placeholder="Email" aria-label="Email"/></p>
    <p><input style={{width:'100%'}} name="password" type="password" required minLength="6" placeholder="Password (6 characters or more)" aria-label="Password"/></p>
    <div className="row"><button className="pri grow" disabled={busy}>{isNew?'Create account':'Sign in'}</button>
    <button type="button" onClick={()=>setNew(!isNew)}>{isNew?'I have an account':'I’m new'}</button></div></form></>);
}

