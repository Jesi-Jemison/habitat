-- Candidate staging via authenticated, RLS-constrained Data API. No anon access,
-- service role key or SECURITY DEFINER. Background user and owner are distinct.
create schema if not exists habitat_jobs;
revoke all on schema habitat_jobs from public,anon;
grant usage on schema habitat_jobs to authenticated;
create table habitat_jobs.gmail_config (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 job_user_id uuid unique not null references auth.users(id) on delete cascade,
 approved_senders text[] not null default '{}', check(owner_id<>job_user_id)
);
create table habitat_jobs.gmail_run (
 owner_id uuid primary key references habitat_jobs.gmail_config(owner_id) on delete cascade,
 last_run_at timestamptz, last_status text check(last_status in ('ok','failed')), last_count integer check(last_count between 0 and 20)
);
create table habitat_jobs.gmail_queue (
 owner_id uuid not null references habitat_jobs.gmail_config(owner_id) on delete cascade,
 gmail_id text not null check (length(gmail_id) between 1 and 200),
 item jsonb not null check (jsonb_typeof(item)='object' and octet_length(item::text) <= 80000),
 created_at timestamptz not null default now(), primary key(owner_id,gmail_id)
);
create table habitat_jobs.gmail_receipt (
 owner_id uuid not null references habitat_jobs.gmail_config(owner_id) on delete cascade,
 gmail_id text not null check(length(gmail_id) between 1 and 200), created_at timestamptz not null default now(), primary key(owner_id,gmail_id)
);
alter table habitat_jobs.gmail_receipt enable row level security;
alter table habitat_jobs.gmail_config enable row level security;
alter table habitat_jobs.gmail_run enable row level security;
alter table habitat_jobs.gmail_queue enable row level security;
revoke all on all tables in schema habitat_jobs from public,anon,authenticated;
grant select,update(approved_senders) on habitat_jobs.gmail_config to authenticated;
grant select,update(last_run_at,last_status,last_count) on habitat_jobs.gmail_run to authenticated;
grant select,insert(owner_id,gmail_id,item),delete on habitat_jobs.gmail_queue to authenticated;
grant select,insert(owner_id,gmail_id) on habitat_jobs.gmail_receipt to authenticated;
create policy gmail_receipt_job_select on habitat_jobs.gmail_receipt for select to authenticated using(exists(select 1 from habitat_jobs.gmail_config c where c.owner_id=gmail_receipt.owner_id and c.job_user_id=(select auth.uid())));
create policy gmail_receipt_job_insert on habitat_jobs.gmail_receipt for insert to authenticated with check(exists(select 1 from habitat_jobs.gmail_config c where c.owner_id=gmail_receipt.owner_id and c.job_user_id=(select auth.uid())));
create policy gmail_config_read on habitat_jobs.gmail_config for select to authenticated using(owner_id=(select auth.uid()) or job_user_id=(select auth.uid()));
create policy gmail_config_owner_update on habitat_jobs.gmail_config for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy gmail_run_read on habitat_jobs.gmail_run for select to authenticated using(exists(select 1 from habitat_jobs.gmail_config c where c.owner_id=gmail_run.owner_id));
create policy gmail_run_job_update on habitat_jobs.gmail_run for update to authenticated using(exists(select 1 from habitat_jobs.gmail_config c where c.owner_id=gmail_run.owner_id and c.job_user_id=(select auth.uid()))) with check(exists(select 1 from habitat_jobs.gmail_config c where c.owner_id=gmail_run.owner_id and c.job_user_id=(select auth.uid())));
create policy gmail_queue_job_insert on habitat_jobs.gmail_queue for insert to authenticated with check (
 exists(select 1 from habitat_jobs.gmail_config c where c.owner_id=gmail_queue.owner_id and c.job_user_id=(select auth.uid()) and gmail_queue.item->>'sender'=any(c.approved_senders))
 and gmail_queue.item->>'gmailMessageId'=gmail_queue.gmail_id and gmail_queue.item->>'state'='Needs review'
);
-- Only the actual owner can read or delete email-derived candidate records.
create policy gmail_queue_owner_select on habitat_jobs.gmail_queue for select to authenticated using(owner_id=(select auth.uid()));
create policy gmail_queue_owner_delete on habitat_jobs.gmail_queue for delete to authenticated using(owner_id=(select auth.uid()));
create function public.habitat_gmail_job_config() returns table(owner_id uuid,approved_senders text[], gmail_ids text[]) language sql stable set search_path='' as $$
 select c.owner_id,c.approved_senders,array(select r.gmail_id from habitat_jobs.gmail_receipt r where r.owner_id=c.owner_id and r.created_at>=now()-interval '14 days') from habitat_jobs.gmail_config c where c.job_user_id=(select auth.uid())
$$;
create function public.habitat_gmail_job_write(payload jsonb) returns integer language plpgsql set search_path='' as $$
declare n integer; begin
 if jsonb_typeof(payload) is distinct from 'array' or jsonb_array_length(payload)>20 or octet_length(payload::text)>1000000 then raise exception 'Invalid candidate batch'; end if;
 with candidates as (
 select distinct on (i->>'gmailMessageId') c.owner_id,i->>'gmailMessageId' gmail_id,i item from habitat_jobs.gmail_config c cross join lateral jsonb_array_elements(payload) i where c.job_user_id=(select auth.uid()) and i->>'sender'=any(c.approved_senders) and i->>'state'='Needs review'
 ), inserted as (
 insert into habitat_jobs.gmail_receipt(owner_id,gmail_id) select owner_id,gmail_id from candidates on conflict(owner_id,gmail_id) do nothing returning owner_id,gmail_id
 ) insert into habitat_jobs.gmail_queue(owner_id,gmail_id,item) select c.owner_id,c.gmail_id,c.item from candidates c join inserted i using(owner_id,gmail_id);
 get diagnostics n=row_count; return n;
end $$;
create function public.habitat_gmail_job_status(status text, item_count integer) returns integer language plpgsql set search_path='' as $$
declare n integer; begin
 if status not in ('ok','failed') or item_count<0 or item_count>20 then raise exception 'Invalid job status'; end if;
 update habitat_jobs.gmail_run r set last_run_at=now(),last_status=status,last_count=item_count where exists(select 1 from habitat_jobs.gmail_config c where c.owner_id=r.owner_id and c.job_user_id=(select auth.uid()));
 get diagnostics n=row_count; return n;
end $$;
create function public.habitat_gmail_queue_read() returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('lastRunAt',r.last_run_at,'lastStatus',r.last_status,'lastCount',r.last_count,'items',coalesce((select jsonb_agg(q.item order by q.created_at desc) from (select item,created_at from habitat_jobs.gmail_queue where owner_id=c.owner_id and created_at>=now()-interval '14 days' order by created_at desc limit 50) q),'[]'::jsonb)) from habitat_jobs.gmail_config c join habitat_jobs.gmail_run r on r.owner_id=c.owner_id where c.owner_id=(select auth.uid())
$$;
revoke execute on function public.habitat_gmail_job_config(),public.habitat_gmail_job_write(jsonb),public.habitat_gmail_job_status(text,integer),public.habitat_gmail_queue_read() from public,anon,authenticated;
grant execute on function public.habitat_gmail_job_config(),public.habitat_gmail_job_write(jsonb),public.habitat_gmail_job_status(text,integer),public.habitat_gmail_queue_read() to authenticated;
create function habitat_jobs.sync_verified_senders() returns trigger language plpgsql set search_path='' as $$ begin
 if new.user_id=(select auth.uid()) then
 update habitat_jobs.gmail_config set approved_senders=array(select distinct lower(s->>'sender') from jsonb_array_elements(new.data->'sources') s where s->>'status'='Active' and s->>'received'='true' and s->>'sender' ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$') where owner_id=new.user_id;
 end if;
 return new;
end $$;
revoke execute on function habitat_jobs.sync_verified_senders() from public,anon;
grant execute on function habitat_jobs.sync_verified_senders() to authenticated;
create trigger habitat_gmail_sync_senders after update of data on habitat.workspaces for each row execute function habitat_jobs.sync_verified_senders();
