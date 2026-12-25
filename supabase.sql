drop function if exists save_pick; drop table if exists picks, players; -- removes the first version's tables
create table profiles(id uuid primary key references auth.users on delete cascade,
  name text not null unique check(char_length(name) between 2 and 20));
create table events(id bigint generated always as identity primary key, season int not null, round int not null,
  kind text not null check(kind in ('sq','s','q','r','drivers','constructors')),
  title text not null, locks_at timestamptz not null, result text[], final boolean not null default false,
  unique(season,round,kind));
create table entries(season int, kind text check(kind in ('driver','constructor')), id text, name text not null,
  primary key(season,kind,id));
create table predictions(user_id uuid default auth.uid() references profiles on delete cascade,
  event_id bigint references events, picks text[] not null, updated_at timestamptz default now(),
  primary key(user_id,event_id));

create function check_pick() returns trigger language plpgsql as $$
declare e events; k text; n int;
begin
  select * into e from events where id=new.event_id;
  k := case when e.kind='constructors' then 'constructor' else 'driver' end;
  n := case e.kind when 'q' then 1 when 'sq' then 1 when 's' then 8 when 'r' then 10
       else (select count(*) from entries where season=e.season and kind=k) end;
  if cardinality(new.picks)<>n or (select count(distinct x) from unnest(new.picks) x
     join entries on entries.id=x and season=e.season and kind=k)<>n
  then raise exception 'Fill every position with a different choice'; end if;
  new.updated_at := now(); return new;
end $$;
create trigger check_pick before insert or update on predictions for each row execute function check_pick();

create function is_open(e bigint) returns boolean language sql stable as
$$ select locks_at>now() from events where id=e $$;
alter table profiles enable row level security; alter table events enable row level security;
alter table entries enable row level security; alter table predictions enable row level security;
create policy a on profiles for select to authenticated using(true);
create policy b on profiles for insert to authenticated with check(id=auth.uid());
create policy c on events for select to authenticated using(true);
create policy d on entries for select to authenticated using(true);
create policy e on predictions for select to authenticated using(user_id=auth.uid() or not is_open(event_id));
create policy f on predictions for insert to authenticated with check(user_id=auth.uid() and is_open(event_id));
create policy g on predictions for update to authenticated using(user_id=auth.uid() and is_open(event_id))
  with check(user_id=auth.uid() and is_open(event_id));

create function points(kind text, p text[], r text[]) returns int language plpgsql immutable as $$
declare i int; j int; n int:=0; hit int:=0; exact int:=0; len int:=cardinality(p);
begin
  if r is null or cardinality(r)=0 then return 0; end if;
  if kind in ('q','sq') then return case when p[1]=r[1] then case kind when 'q' then 5 else 3 end else 0 end; end if;
  for i in 1..len loop
    j := array_position(r,p[i]);
    if j is null then continue; end if;
    if kind in ('r','s') then
      if j<=len then hit:=hit+1; if i=j then exact:=exact+1; n:=n+2; else n:=n+1; end if; end if;
    else
      if i=j then n:=n+case kind when 'drivers' then 5 else 8 end;
        if i=1 then n:=n+case kind when 'drivers' then 25 else 15 end; end if;
      elsif abs(i-j)=1 then n:=n+case kind when 'drivers' then 2 else 3 end; end if;
    end if;
  end loop;
  if kind in ('r','s') then
    if hit=len then n:=n+case kind when 'r' then 5 else 3 end; end if;
    if exact=len then n:=n+case kind when 'r' then 15 else 10 end; end if;
  end if;
  return n;
end $$;

create view leaderboard as
select season, name,
  coalesce(sum(points(kind,picks,result)) filter(where round>0),0) weekends,
  coalesce(sum(points(kind,picks,result)) filter(where round=0),0) championship,
  coalesce(sum(points(kind,picks,result)) filter(where round>0 or final),0) total
from predictions join events on events.id=event_id join profiles on profiles.id=user_id
where locks_at<=now() group by season,name;

revoke all on profiles,events,entries,predictions,leaderboard from anon;
grant select on profiles,events,entries,predictions,leaderboard to authenticated;
grant insert on profiles,predictions to authenticated; grant update on predictions to authenticated;
grant all on profiles,events,entries,predictions to service_role;
