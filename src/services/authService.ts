import { supabase } from '../lib/supabase';
import type {
  AuthSchoolContext,
  AuthStudentContext,
  PortalRole,
  Profile,
  School,
  Student,
} from '../lib/database.types';

export async function resolveLoginEmail(
  identifier: string,
  portal: PortalRole
): Promise<string | null> {
  const trimmed = identifier.trim();
  if (!trimmed) return null;

  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }

  const { data, error } = await supabase.rpc('resolve_login_email', {
    p_identifier: trimmed,
    p_portal: portal,
  });

  if (error) {
    // RPC may not exist until migration is applied; fall back to treating as email
    console.warn('resolve_login_email RPC unavailable:', error.message);
    return trimmed.toLowerCase();
  }

  return typeof data === 'string' ? data : null;
}

export async function signIn(
  identifier: string,
  password: string,
  portal: PortalRole
): Promise<{ error: string | null }> {
  const email = await resolveLoginEmail(identifier, portal);
  if (!email) {
    return { error: 'Account not found. Check your credentials.' };
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: error.message };
  }

  return { error: null };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as Profile | null;
}

export async function fetchStudentContext(
  userId: string
): Promise<AuthStudentContext | null> {
  const { data: student, error: studentError } = await supabase
    .from('students')
    .select('*')
    .eq('profile_id', userId)
    .maybeSingle();

  if (studentError) throw studentError;
  if (!student) return null;

  const studentRow = student as Student;

  const [profileResult, schoolResult, gradeResult, classResult, sectionResult] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      studentRow.school_id
        ? supabase.from('schools').select('*').eq('id', studentRow.school_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      studentRow.grade_id
        ? supabase.from('grades').select('name').eq('id', studentRow.grade_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      studentRow.class_id
        ? supabase.from('classes').select('name').eq('id', studentRow.class_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      studentRow.section_id
        ? supabase.from('sections').select('name').eq('id', studentRow.section_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

  if (profileResult.error) throw profileResult.error;
  if (!profileResult.data) return null;

  return {
    student: studentRow,
    profile: profileResult.data as Profile,
    school: (schoolResult.data as School | null) ?? null,
    gradeName: (gradeResult.data as { name: string } | null)?.name ?? null,
    className: (classResult.data as { name: string } | null)?.name ?? null,
    sectionName: (sectionResult.data as { name: string } | null)?.name ?? null,
  };
}

export async function fetchSchoolContext(
  userId: string
): Promise<AuthSchoolContext | null> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) return null;

  const profileRow = profile as Profile;
  if (!profileRow.school_id) return null;

  const { data: school, error: schoolError } = await supabase
    .from('schools')
    .select('*')
    .eq('id', profileRow.school_id)
    .maybeSingle();

  if (schoolError) throw schoolError;
  if (!school) return null;

  return {
    profile: profileRow,
    school: school as School,
  };
}

export function mapProfileRoleToPortal(
  role: Profile['role']
): PortalRole | null {
  if (role === 'student') return 'student';
  if (role === 'school') return 'school';
  return null;
}
