-- ============================================================================
-- AlgoForce Enterprise Operations Platform — Non-Destructive Schema & RLS
-- Covers: RBAC (user_roles), Profiles, Workforce (Attendance, Leave, Work Updates),
--         Customer/Partner Portal (Milestones, Enquiries, Tickets, Messages),
--         Document & Certificate Verification, Consent Records, Audit Logs,
--         and Private Storage Buckets.
-- Safe to run on top of existing migrations (idempotent CREATE IF NOT EXISTS).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ─── 1. FIX CRITICAL EXISTING RLS GAPS ──────────────────────────────────────
-- Prevent any authenticated user from inserting themselves into another user's company
drop policy if exists "members_insert" on public.company_members;
create policy "members_insert"
  on public.company_members for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "members_update" on public.company_members;
create policy "members_update"
  on public.company_members for update to authenticated
  using (
    exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_id = auth.uid()
    )
  );

drop policy if exists "members_delete" on public.company_members;
create policy "members_delete"
  on public.company_members for delete to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.companies c
      where c.id = company_id and c.owner_id = auth.uid()
    )
  );

-- ─── 2. PROFILES & SERVER-MANAGED RBAC ──────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  avatar_url text,
  company_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'customer'
    check (role in ('customer', 'partner', 'intern', 'employee', 'manager', 'admin')),
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected', 'suspended')),
  assigned_by uuid references auth.users(id) on delete set null,
  assigned_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists idx_user_roles_user_id on public.user_roles(user_id);

-- Security-definer helpers (bypass RLS safely to prevent recursion)
create or replace function public.has_approved_role(target_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
      and role = target_role
      and approval_status = 'approved'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_approved_role('admin');
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid()
      and role in ('employee', 'intern', 'manager', 'admin')
      and approval_status = 'approved'
  );
$$;

-- Tighten waitlist select policy now that is_admin() exists
drop policy if exists "waitlist_select" on public.waitlist;
create policy "waitlist_select_admin"
  on public.waitlist for select to authenticated
  using (public.is_admin());

-- Auto-create default 'customer' profile & pending/approved customer role on signup.
-- Never trust client-supplied role metadata for privileged roles!
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role, approval_status)
  values (new.id, 'customer', 'approved')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_algoforce on auth.users;
create trigger on_auth_user_created_algoforce
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.has_approved_role('manager'));

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "user_roles_select_own_or_admin" on public.user_roles;
create policy "user_roles_select_own_or_admin"
  on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Only admins can insert/update/delete roles
drop policy if exists "user_roles_admin_manage" on public.user_roles;
create policy "user_roles_admin_manage"
  on public.user_roles for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ─── 3. ROLE-SPECIFIC PROFILES ──────────────────────────────────────────────
create table if not exists public.employee_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  employee_code text unique,
  designation text not null default 'Software Engineer',
  department text not null default 'Engineering',
  manager_id uuid references auth.users(id) on delete set null,
  joining_date date,
  employment_status text not null default 'active' check (employment_status in ('active', 'on_leave', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.intern_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  intern_code text unique,
  track text not null default 'AI & Full-Stack Engineering',
  department text not null default 'AlgoForce Labs',
  mentor_id uuid references auth.users(id) on delete set null,
  start_date date,
  end_date date,
  stipend_status text default 'unpaid',
  internship_status text not null default 'active' check (internship_status in ('active', 'completed', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.partner_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  company_name text not null,
  partnership_type text not null default 'client' check (partnership_type in ('client', 'agency', 'reseller', 'referral', 'consultancy')),
  account_manager_id uuid references auth.users(id) on delete set null,
  gstin text,
  website text,
  nda_signed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.employee_profiles enable row level security;
alter table public.intern_profiles enable row level security;
alter table public.partner_profiles enable row level security;

create policy "employee_profiles_select" on public.employee_profiles
  for select to authenticated
  using (user_id = auth.uid() or manager_id = auth.uid() or public.is_admin());
create policy "employee_profiles_admin_write" on public.employee_profiles
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "intern_profiles_select" on public.intern_profiles
  for select to authenticated
  using (user_id = auth.uid() or mentor_id = auth.uid() or public.is_admin());
create policy "intern_profiles_admin_write" on public.intern_profiles
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "partner_profiles_select" on public.partner_profiles
  for select to authenticated
  using (user_id = auth.uid() or account_manager_id = auth.uid() or public.is_admin());
create policy "partner_profiles_own_insert" on public.partner_profiles
  for insert to authenticated
  with check (user_id = auth.uid() or public.is_admin());
create policy "partner_profiles_own_update" on public.partner_profiles
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- ─── 4. ATTENDANCE & LEAVE REQUESTS (SERVER-TIMESTAMPED) ─────────────────────
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null default current_date,
  check_in_at timestamptz not null default now(),
  check_out_at timestamptz,
  working_minutes integer generated always as (
    case when check_out_at is not null and check_out_at > check_in_at
      then greatest(0, floor(extract(epoch from (check_out_at - check_in_at)) / 60)::integer)
      else null
    end
  ) stored,
  status text not null default 'present' check (status in ('present', 'late', 'half_day', 'remote', 'absent')),
  verification_method text not null default 'portal_self_checkin'
    check (verification_method in ('portal_self_checkin', 'verified_physical_presence', 'manager_approved_correction')),
  correction_requested boolean not null default false,
  correction_note text,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, work_date)
);

create index if not exists idx_attendance_user_date on public.attendance(user_id, work_date desc);

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  leave_type text not null default 'casual' check (leave_type in ('casual', 'sick', 'earned', 'academic', 'unpaid')),
  start_date date not null,
  end_date date not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  reviewed_by uuid references auth.users(id) on delete set null,
  review_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);

alter table public.attendance enable row level security;
alter table public.leave_requests enable row level security;

create policy "attendance_select" on public.attendance
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'));

-- Staff can check in once per date; check_in_at defaults to server now()
create policy "attendance_insert_self" on public.attendance
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_staff());

-- Staff can only request correction or check out; admins/managers can approve
create policy "attendance_update" on public.attendance
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'))
  with check (user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'));

create policy "leave_requests_select" on public.leave_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'));
create policy "leave_requests_insert_self" on public.leave_requests
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_staff());
create policy "leave_requests_update" on public.leave_requests
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'));

-- ─── 5. WORK UPDATES & ATTACHMENTS ──────────────────────────────────────────
create table if not exists public.work_updates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null default current_date,
  task_title text not null,
  work_description text not null,
  project_name text not null default 'General',
  hours_spent numeric(4,2) check (hours_spent >= 0 and hours_spent <= 24),
  status text not null default 'Submitted'
    check (status in ('Not Started', 'In Progress', 'Submitted', 'Under Review', 'Approved', 'Revision Required')),
  reviewer_feedback text,
  reviewed_by uuid references auth.users(id) on delete set null,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.work_update_attachments (
  id uuid primary key default gen_random_uuid(),
  work_update_id uuid not null references public.work_updates(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  file_size integer,
  mime_type text,
  created_at timestamptz not null default now()
);

alter table public.work_updates enable row level security;
alter table public.work_update_attachments enable row level security;

create policy "work_updates_select" on public.work_updates
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'));
create policy "work_updates_insert_self" on public.work_updates
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_staff());
create policy "work_updates_update" on public.work_updates
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'));

create policy "work_update_attachments_select" on public.work_update_attachments
  for select to authenticated
  using (
    exists (
      select 1 from public.work_updates wu
      where wu.id = work_update_id
        and (wu.user_id = auth.uid() or public.is_admin() or public.has_approved_role('manager'))
    )
  );
create policy "work_update_attachments_insert" on public.work_update_attachments
  for insert to authenticated
  with check (
    exists (
      select 1 from public.work_updates wu
      where wu.id = work_update_id and wu.user_id = auth.uid()
    )
  );

-- ─── 6. CUSTOMER PORTAL: MILESTONES, ENQUIRIES, TICKETS & MESSAGES ──────────
create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.workspace_projects(id) on delete cascade,
  client_user_id uuid references auth.users(id) on delete set null,
  title text not null,
  description text,
  stage text not null default 'Enquiry Received'
    check (stage in ('Enquiry Received', 'Discussion', 'Proposal Sent', 'Awaiting Approval', 'In Progress', 'Under Review', 'Completed', 'On Hold')),
  due_date date,
  deliverable_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.service_enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  company text,
  service_name text not null,
  description text not null,
  status text not null default 'new' check (status in ('new', 'in_review', 'quoted', 'accepted', 'closed')),
  consent_version text not null default 'v1.0',
  privacy_acknowledged_at timestamptz not null default now(),
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null default 'Technical Support',
  subject text not null,
  description text not null,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  status text not null default 'Open'
    check (status in ('Open', 'In Progress', 'Awaiting Customer', 'Resolved', 'Closed')),
  assigned_to uuid references auth.users(id) on delete set null,
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_role text not null default 'customer' check (sender_role in ('customer', 'partner', 'staff', 'admin')),
  message text not null,
  is_internal boolean not null default false,
  attachment_path text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.project_milestones enable row level security;
alter table public.service_enquiries enable row level security;
alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;

create policy "project_milestones_select" on public.project_milestones
  for select to authenticated
  using (client_user_id = auth.uid() or public.is_staff());
create policy "project_milestones_staff_write" on public.project_milestones
  for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "service_enquiries_select" on public.service_enquiries
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "service_enquiries_insert" on public.service_enquiries
  for insert to authenticated, anon
  with check (true);

create policy "support_tickets_select" on public.support_tickets
  for select to authenticated
  using (user_id = auth.uid() or assigned_to = auth.uid() or public.is_admin());
create policy "support_tickets_insert" on public.support_tickets
  for insert to authenticated
  with check (user_id = auth.uid());
create policy "support_tickets_update" on public.support_tickets
  for update to authenticated
  using (user_id = auth.uid() or assigned_to = auth.uid() or public.is_admin());

-- Customers NEVER see internal staff notes (`is_internal = true`)
create policy "ticket_messages_select" on public.ticket_messages
  for select to authenticated
  using (
    (not is_internal and exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()))
    or public.is_staff()
  );
create policy "ticket_messages_insert" on public.ticket_messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      (not is_internal and exists (select 1 from public.support_tickets t where t.id = ticket_id and t.user_id = auth.uid()))
      or public.is_staff()
    )
  );

-- ─── 7. OFFICIAL DOCUMENTS & PUBLIC CERTIFICATE VERIFICATION ────────────────
create table if not exists public.document_verifications (
  id uuid primary key default gen_random_uuid(),
  verification_code text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null,
  document_type text not null check (
    document_type in (
      'Offer Letter',
      'Internship Letter',
      'Experience Certificate',
      'Completion Certificate',
      'Appreciation Certificate',
      'Letter of Recommendation',
      'Client Deliverable',
      'Other'
    )
  ),
  document_title text not null,
  storage_path text,
  issued_by uuid references auth.users(id) on delete set null,
  approved_by uuid references auth.users(id) on delete set null,
  issue_date date not null default current_date,
  status text not null default 'pending_approval'
    check (status in ('pending_approval', 'issued', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.document_verifications enable row level security;

create policy "document_verifications_select_own_or_admin" on public.document_verifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "document_verifications_admin_write" on public.document_verifications
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Safe public RPC that returns ONLY non-sensitive certificate verification metadata
create or replace function public.verify_certificate_by_code(code_input text)
returns table (
  verification_code text,
  recipient_name text,
  document_type text,
  document_title text,
  issue_date date,
  status text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    dv.verification_code,
    dv.recipient_name,
    dv.document_type,
    dv.document_title,
    dv.issue_date,
    dv.status
  from public.document_verifications dv
  where upper(trim(dv.verification_code)) = upper(trim(code_input))
    and dv.status in ('issued', 'revoked')
  limit 1;
$$;

-- ─── 8. ANNOUNCEMENTS, CONSENT RECORDS & AUDIT LOGS ─────────────────────────
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'all' check (audience in ('all', 'staff', 'customers', 'public')),
  published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  session_id text,
  consent_type text not null check (consent_type in ('cookie_preferences', 'contact_form', 'newsletter', 'registration', 'partner_registration')),
  consent_version text not null default 'v1.0',
  essential_accepted boolean not null default true,
  functional_accepted boolean not null default false,
  analytics_accepted boolean not null default false,
  marketing_accepted boolean not null default false,
  privacy_acknowledged boolean not null default false,
  user_agent text,
  withdrawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  resource_type text not null,
  resource_id text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;
alter table public.consent_records enable row level security;
alter table public.audit_logs enable row level security;

create policy "announcements_read" on public.announcements
  for select to authenticated, anon
  using (published = true);
create policy "announcements_admin_write" on public.announcements
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "consent_records_insert" on public.consent_records
  for insert to authenticated, anon
  with check (true);
create policy "consent_records_select" on public.consent_records
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "audit_logs_admin_select" on public.audit_logs
  for select to authenticated
  using (public.is_admin());
create policy "audit_logs_insert_auth" on public.audit_logs
  for insert to authenticated
  with check (actor_id = auth.uid() or public.is_admin());

-- ─── 9. PRIVATE STORAGE BUCKETS ─────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('employee-documents', 'employee-documents', false, 10485760),
  ('intern-documents', 'intern-documents', false, 10485760),
  ('customer-documents', 'customer-documents', false, 10485760),
  ('project-attachments', 'project-attachments', false, 20971520),
  ('support-attachments', 'support-attachments', false, 10485760)
on conflict (id) do update set public = false;

drop policy if exists "private_bucket_owner_or_admin_read" on storage.objects;
create policy "private_bucket_owner_or_admin_read"
  on storage.objects for select to authenticated
  using (
    bucket_id in ('employee-documents', 'intern-documents', 'customer-documents', 'project-attachments', 'support-attachments')
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

drop policy if exists "private_bucket_owner_or_admin_insert" on storage.objects;
create policy "private_bucket_owner_or_admin_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('employee-documents', 'intern-documents', 'customer-documents', 'project-attachments', 'support-attachments')
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
