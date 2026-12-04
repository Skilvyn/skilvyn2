-- ============================================================
-- SKILVYN — MINIMAL SCHOOL PORTAL SUPPORT
-- Run in Supabase SQL Editor after the main schema.
-- Adds school role, profile linkage, login resolver, and RLS.
--
-- IMPORTANT: Run supabase/00-add-school-enum.sql FIRST (alone),
-- then run this file. Enum values must commit before use.
-- ============================================================

-- 1. Link school portal users to their school
alter table profiles
  add column if not exists school_id uuid references schools(id) on delete set null;

create index if not exists idx_profiles_school on profiles(school_id);

-- 3. Helper functions
create or replace function is_school()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from profiles
    where id = auth.uid()
      and role::text = 'school'
      and is_active = true
  );
$$;

create or replace function current_school_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select school_id
  from profiles
  where id = auth.uid()
    and role::text = 'school'
    and is_active = true
  limit 1;
$$;

-- 4. Pre-auth login email resolver (security definer)
create or replace function resolve_login_email(
  p_identifier text,
  p_portal text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  if p_identifier is null or trim(p_identifier) = '' then
    return null;
  end if;

  if position('@' in p_identifier) > 0 then
    return lower(trim(p_identifier));
  end if;

  if p_portal = 'student' then
    select p.email into v_email
    from students s
    join profiles p on p.id = s.profile_id
    where lower(s.admission_number) = lower(trim(p_identifier))
       or lower(s.roll_number) = lower(trim(p_identifier))
    limit 1;

    return lower(v_email);
  end if;

  if p_portal = 'school' then
    select p.email into v_email
    from profiles p
    join schools sc on sc.id = p.school_id
    where p.role::text = 'school'
      and (
        lower(sc.code) = lower(trim(p_identifier))
        or lower(p.email) = lower(trim(p_identifier))
      )
    limit 1;

    return lower(v_email);
  end if;

  return null;
end;
$$;

grant execute on function resolve_login_email(text, text) to anon, authenticated;

-- 5. School read policies (read-only, scoped to own school)
drop policy if exists school_read_own_profile on profiles;
create policy school_read_own_profile
on profiles for select
using (id = auth.uid());

drop policy if exists school_read_own_school on schools;
create policy school_read_own_school
on schools for select
using (id = current_school_id());

drop policy if exists school_read_grades on grades;
create policy school_read_grades
on grades for select
using (school_id = current_school_id());

drop policy if exists school_read_classes on classes;
create policy school_read_classes
on classes for select
using (
  grade_id in (
    select id from grades where school_id = current_school_id()
  )
);

drop policy if exists school_read_sections on sections;
create policy school_read_sections
on sections for select
using (
  class_id in (
    select c.id
    from classes c
    join grades g on g.id = c.grade_id
    where g.school_id = current_school_id()
  )
);

drop policy if exists school_read_students on students;
create policy school_read_students
on students for select
using (school_id = current_school_id());

drop policy if exists school_read_student_profiles on profiles;
create policy school_read_student_profiles
on profiles for select
using (
  id in (
    select profile_id
    from students
    where school_id = current_school_id()
      and profile_id is not null
  )
);

drop policy if exists school_read_student_progress on student_progress;
create policy school_read_student_progress
on student_progress for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_student_modules on student_modules;
create policy school_read_student_modules
on student_modules for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_student_projects on student_projects;
create policy school_read_student_projects
on student_projects for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_student_assessments on student_assessments;
create policy school_read_student_assessments
on student_assessments for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_student_skills on student_skills;
create policy school_read_student_skills
on student_skills for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_student_achievements on student_achievements;
create policy school_read_student_achievements
on student_achievements for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_activities on activities;
create policy school_read_activities
on activities for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_feedback on feedback;
create policy school_read_feedback
on feedback for select
using (
  student_id in (
    select id from students where school_id = current_school_id()
  )
);

drop policy if exists school_read_published_subjects on subjects;
create policy school_read_published_subjects
on subjects for select
using (status = 'published' or is_super_admin());

drop policy if exists school_read_published_modules on modules;
create policy school_read_published_modules
on modules for select
using (status = 'published' or is_super_admin());

drop policy if exists school_read_published_projects on projects;
create policy school_read_published_projects
on projects for select
using (status = 'published' or is_super_admin());

drop policy if exists school_read_published_assessments on assessments;
create policy school_read_published_assessments
on assessments for select
using (status = 'published' or is_super_admin());

drop policy if exists school_read_published_resources on resources;
create policy school_read_published_resources
on resources for select
using (status = 'published' or is_super_admin());

drop policy if exists school_read_skills on skills;
create policy school_read_skills
on skills for select
using (is_super_admin() or is_school() or is_student());

drop policy if exists school_read_achievements on achievements;
create policy school_read_achievements
on achievements for select
using (is_super_admin() or is_school() or is_student());

-- 6. Student fee subscription read
drop policy if exists student_read_own_subscriptions on student_fee_subscriptions;
create policy student_read_own_subscriptions
on student_fee_subscriptions for select
using (
  student_id in (
    select id from students where profile_id = auth.uid()
  )
);
