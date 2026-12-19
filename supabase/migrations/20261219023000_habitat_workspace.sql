-- Isolated, owner-private initial workspace. Shared household membership is deferred.
create schema habitat;
revoke all on schema habitat from public, anon;
grant usage on schema habitat to authenticated;
create table habitat.workspaces (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null default 1 check(revision>0),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<=3000000),
 updated_at timestamptz not null default now()
);
alter table habitat.workspaces enable row level security;
alter table habitat.workspaces force row level security;
revoke all on habitat.workspaces from public, anon, authenticated;
grant select, insert, update, delete on habitat.workspaces to authenticated;
create policy habitat_owner_select on habitat.workspaces for select to authenticated using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
create policy habitat_owner_insert on habitat.workspaces for insert to authenticated with check ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
create policy habitat_owner_update on habitat.workspaces for update to authenticated using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true') with check ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
create policy habitat_owner_delete on habitat.workspaces for delete to authenticated using ((select auth.uid())=user_id and coalesce((select auth.jwt()->>'is_anonymous'),'false')<>'true');
-- Security invoker bridge uses existing public Data API schema without changing project-wide exposed schemas.
create function public.habitat_workspace_read()
returns table(revision bigint,data jsonb) language sql stable security invoker set search_path='' as $$
 select w.revision,w.data from habitat.workspaces w where w.user_id=(select auth.uid());
$$;
create function public.habitat_workspace_write(expected_revision bigint,payload jsonb)
returns table(revision bigint) language plpgsql security invoker set search_path='' as $$
begin
 if expected_revision is null then
 return query insert into habitat.workspaces as w(user_id,data) values ((select auth.uid()),payload) on conflict(user_id) do nothing returning w.revision;
 else
 return query update habitat.workspaces w set data=payload,revision=w.revision+1,updated_at=now() where w.user_id=(select auth.uid()) and w.revision=expected_revision returning w.revision;
 end if;
end;
$$;
revoke all on function public.habitat_workspace_read() from public, anon, authenticated;
revoke all on function public.habitat_workspace_write(bigint,jsonb) from public, anon, authenticated;
grant execute on function public.habitat_workspace_read() to authenticated;
grant execute on function public.habitat_workspace_write(bigint,jsonb) to authenticated;
