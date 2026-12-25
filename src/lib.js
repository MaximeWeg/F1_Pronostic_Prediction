import {createClient} from '@supabase/supabase-js';
const KEY='sb_publishable_1EsMIx7CaGhCo5v-PPxPPA_quMuQAEM';
export const sb=createClient('https://hyisiluvzogptegkujyf.supabase.co',KEY);
export const data=async q=>{const {data,error}=await q;if(error)throw error;return data};
export const toast=m=>{const t=document.createElement('div');t.className='toast';t.setAttribute('role','alert');t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),4000)};
export const fail=e=>toast(e.message);
export const COLORS={'#27f4d2':'antonelli russell mercedes','#e8002d':'hamilton leclerc ferrari','#3671c6':'max_verstappen hadjar red_bull','#ff8000':'norris piastri mclaren','#6692ff':'lawson arvid_lindblad rb','#ff87bc':'gasly colapinto alpine','#dee1e2':'bearman camara haas','#f50537':'hulkenberg bortoleto audi','#1868db':'sainz albon williams','#229971':'alonso stroll aston_martin','#b6babd':'perez bottas cadillac'};
export const color=id=>({'--c':Object.keys(COLORS).find(c=>COLORS[c].split(' ').includes(id))});
export const LABEL={sq:'Sprint quali',s:'Sprint',q:'Qualifying',r:'Grand Prix',drivers:'Drivers',constructors:'Constructors'};
export const when=d=>new Date(d).toLocaleString([],{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
export const opensAt=(e,ev)=>e.round?new Date(ev.find(x=>x.round==e.round&&x.kind=='r').locks_at)-5*864e5:0;
export const status=(e,ev)=>new Date(e.locks_at)<=Date.now()?'locked':Date.now()<opensAt(e,ev)?'soon':'open';

