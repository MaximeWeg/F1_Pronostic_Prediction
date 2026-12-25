const URL_='https://hyisiluvzogptegkujyf.supabase.co', KEY=process.env.SUPABASE_SECRET_KEY;
async function f1(path){
  let out=[],offset=0,total=1;
  while(offset<total){
    await new Promise(r=>setTimeout(r,500));
    const res=await fetch(`https://api.jolpi.ca/ergast/f1/${path}.json?limit=100&offset=${offset}`,{headers:{'User-Agent':'F1PronosticPrediction/1.0 (+https://github.com/MaximeWeg/F1_Pronostic_Prediction)'}});
    if(!res.ok)throw Error(path+' '+res.status);
    const m=(await res.json()).MRData; total=+m.total; offset+=100;
    const t=m.RaceTable||m.DriverTable||m.ConstructorTable||m.StandingsTable;
    out.push(...(t.Races||t.Drivers||t.Constructors||t.StandingsLists));
  }
  return out;
}
async function upsert(table,on,rows){
  if(!rows.length)return;
  const headers={apikey:KEY,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'};
  if(KEY.startsWith('ey'))headers.Authorization='Bearer '+KEY;
  const res=await fetch(`${URL_}/rest/v1/${table}?on_conflict=${on}`,{method:'POST',headers,body:JSON.stringify(rows)});
  if(!res.ok)throw Error(await res.text());
}
const at=x=>new Date(x.date+'T'+(x.time||'00:00:00Z'));
const released=r=>{const d=new Date(r.date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+((9-d.getUTCDay())%7||7));return Date.now()>=d};
const year=new Date().getUTCFullYear();
for(const season of [year,year+1]){
  const races=await f1(season+'/races'); if(!races.length)continue;
  let drivers=await f1(season+'/drivers'), teams=await f1(season+'/constructors');
  if(!drivers.length){drivers=await f1(season-1+'/drivers');teams=await f1(season-1+'/constructors')}
  await upsert('entries','season,kind,id',[
    ...drivers.map(d=>({season,kind:'driver',id:d.driverId,name:d.givenName+' '+d.familyName})),
    ...teams.map(t=>({season,kind:'constructor',id:t.constructorId,name:t.name}))]);
  const by={};
  for(const [k,path,field] of [['r','results','Results'],['q','qualifying','QualifyingResults'],['s','sprint','SprintResults']]){
    by[k]={};for(const x of await f1(season+'/'+path))(by[k][x.round]??=[]).push(...x[field]);
  }
  const top=(list,n)=>list?[...list].sort((a,b)=>a.position-b.position).slice(0,n).map(x=>x.Driver.driverId):null;
  const events=[];
  for(const r of races){
    const add=(kind,label,when,result)=>events.push({season,round:+r.round,kind,title:`${r.raceName}: ${label}`,
      locks_at:when,result:released(r)?result:null,final:released(r)&&!!result});
    const before=days=>new Date(at(r)-days*864e5);
    add('q','Qualifying pole',r.Qualifying?at(r.Qualifying):before(1),top(by.q[r.round],1));
    add('r','Grand Prix top 10',at(r),top(by.r[r.round],10));
    if(r.Sprint){
      const sq=r.SprintQualifying||r.SprintShootout, pole=by.s[r.round]?.find(x=>x.grid=='1');
      add('sq','Sprint qualifying pole',sq?at(sq):before(2),pole?[pole.Driver.driverId]:null);
      add('s','Sprint top 8',at(r.Sprint),top(by.s[r.round],8));
    }
  }
  const done=races.filter(released), last=done.at(-1);
  const start=races[0].FirstPractice?at(races[0].FirstPractice):new Date(at(races[0])-3*864e5);
  for(const [kind,path,list,key] of [['drivers','driverstandings','DriverStandings','driver'],['constructors','constructorstandings','ConstructorStandings','constructor']]){
    let result=null;
    if(last){const s=await f1(`${season}/${last.round}/${path}`);
      const id=key=='driver'?'driverId':'constructorId';
      result=s[0]?.[list].map(x=>x[key=='driver'?'Driver':'Constructor'][id])??null}
    events.push({season,round:0,kind,title:kind=='drivers'?'Drivers’ championship':'Constructors’ championship',
      locks_at:start,result,final:done.length==races.length});
  }
  await upsert('events','season,round,kind',events);
  console.log('Synced',season);
}
