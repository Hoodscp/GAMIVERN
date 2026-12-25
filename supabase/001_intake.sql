begin;
create schema if not exists private;
revoke all on schema private from public,anon,authenticated;
create table private.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create function public.gv_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from private.admin_users where user_id=auth.uid())
    and coalesce(auth.jwt()->'amr' @> '[{"method":"oauth"}]'::jsonb,false)
    and exists(select 1 from auth.identities where user_id=auth.uid() and provider='google')
$$;
revoke all on function public.gv_is_admin() from public,anon;
grant execute on function public.gv_is_admin() to authenticated;

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  details jsonb not null,
  email text not null,
  status text not null default 'new' check(status in ('new','review','contacted','quoted','contract','active','done','lost','archive')),
  notes text not null default '',
  follow_up date,
  consent_version text not null,
  notified boolean not null default false
);
create table public.recruitments (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid references public.inquiries on delete set null,
  created_at timestamptz not null default now(),
  title text not null check(length(trim(title))>0),
  category text not null,
  description text not null,
  requirements text not null,
  schedule text not null,
  reward text not null,
  recording text not null,
  deadline timestamptz not null,
  status text not null default 'draft' check(status in ('draft','open','closed'))
);
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recruitment_id uuid references public.recruitments on delete restrict,
  email text not null,
  details jsonb not null,
  status text not null default 'new' check(status in ('new','review','selected','declined','inactive')),
  notes text not null default '',
  adult boolean not null check(adult),
  consent_version text not null,
  notified boolean not null default false,
  unique nulls not distinct(user_id,recruitment_id)
);
create table private.audit (
  id bigint generated always as identity primary key,
  actor uuid, changed_at timestamptz default now(), entity text, record_id uuid, operation text, status text
);
create function private.gv_audit() returns trigger language plpgsql security definer set search_path='' as $$
begin
  insert into private.audit(actor,entity,record_id,operation,status)
  values(auth.uid(),tg_table_name,new.id,tg_op,new.status);
  return new;
end $$;
create trigger inquiry_changes after update of status,notes,follow_up on public.inquiries for each row execute function private.gv_audit();
create trigger recruitment_changes after insert or update on public.recruitments for each row execute function private.gv_audit();
create trigger application_changes after update of status,notes on public.applications for each row execute function private.gv_audit();

create function private.gv_check_open() returns trigger language plpgsql set search_path='' as $$
begin
  if new.recruitment_id is not null then
    perform id from public.recruitments where id=new.recruitment_id and status='open' and deadline>now() for share;
    if not found then raise exception 'closed' using errcode='P0001'; end if;
  end if;
  return new;
end $$;
create trigger check_open before insert on public.applications for each row execute function private.gv_check_open();

create function private.gv_limit_inquiries() returns trigger language plpgsql set search_path='' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(new.email));
  if exists(select 1 from public.inquiries where email=new.email and created_at>now()-interval '1 minute')
    or exists(select 1 from public.inquiries where email=new.email and details=new.details and created_at>now()-interval '1 day')
    then raise exception 'duplicate' using errcode='23505'; end if;
  return new;
end $$;
create index inquiry_email_date on public.inquiries(email,created_at);
create trigger check_limit before insert on public.inquiries for each row execute function private.gv_limit_inquiries();

alter table public.inquiries enable row level security;
alter table public.recruitments enable row level security;
alter table public.applications enable row level security;
revoke all on public.inquiries,public.recruitments,public.applications from public,anon,authenticated;
grant select on public.inquiries,public.recruitments,public.applications to authenticated;
grant update(status,notes,follow_up) on public.inquiries to authenticated;
grant update(status,notes) on public.applications to authenticated;
grant insert,update on public.recruitments to authenticated;
grant select,insert,update on public.inquiries,public.recruitments,public.applications to service_role;
create policy admin_inquiries on public.inquiries for all to authenticated using ((select public.gv_is_admin())) with check ((select public.gv_is_admin()));
create policy admin_jobs on public.recruitments for all to authenticated using ((select public.gv_is_admin())) with check ((select public.gv_is_admin()));
create policy admin_applications on public.applications for all to authenticated using ((select public.gv_is_admin())) with check ((select public.gv_is_admin()));
commit;
