import {useState,useEffect} from 'react';
import {sb} from './lib';
import Login from './Login';
import Game from './Game';

export default function App(){
  const [session,set]=useState();
  useEffect(()=>{sb.auth.onAuthStateChange((_,s)=>set(s))},[]);
  return session?(<Game user={session.user.id}/>):(<Login/>);
}
