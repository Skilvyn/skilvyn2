import { supabase } from '../lib/supabase';
import {
  average,
  formatDate,
  formatShortDate,
  moduleUiStatus,
  projectUiStatus,
} from '../lib/formatters';
import type {
  Activity,
  Assessment,
  AuthStudentContext,
  Feedback,
  LearningPathStage,
  Module,
  Project,
  Resource,
  Skill,
  StudentAchievement,
  StudentAssessment,
  StudentLearningPath,
  StudentModule,
  StudentProgress,
  StudentProject,
  StudentSkill,
  Subject,
} from '../lib/database.types';

async function getStudentId(studentContext: AuthStudentContext): Promise<string> {
  return studentContext.student.id;
}

export interface StudentDashboardData {
  name: string;
  rollNo: string;
  class: string;
  section: string;
  school: string;
  overallProgress: number;
  stats: {
    subjects: number;
    modulesCompleted: number;
    projectsCompleted: number;
    skillsDeveloped: number;
    assessmentsTaken: number;
    averageScore: number;
  };
  recentActivities: { id: string; title: string; score: string; date: string }[];
  upcomingTasks: { id: string; title: string; due: string }[];
}

export async function fetchStudentDashboard(
  ctx: AuthStudentContext
): Promise<StudentDashboardData> {
  const studentId = ctx.student.id;

  const [
    progressRes,
    subjectsRes,
    modulesRes,
    projectsRes,
    skillsRes,
    assessmentsRes,
    activitiesRes,
    assignedProjectsRes,
  ] = await Promise.all([
    supabase.from('student_progress').select('*').eq('student_id', studentId).maybeSingle(),
    supabase.from('subjects').select('id').eq('status', 'published'),
    supabase.from('student_modules').select('id, status, progress').eq('student_id', studentId),
    supabase.from('student_projects').select('id, status, progress').eq('student_id', studentId),
    supabase.from('student_skills').select('id, progress').eq('student_id', studentId),
    supabase.from('student_assessments').select('percentage, score, max_score').eq('student_id', studentId),
    supabase
      .from('activities')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('student_projects')
      .select('id, status, progress, project:projects(id, title, due_date)')
      .eq('student_id', studentId)
      .neq('status', 'completed')
      .limit(5),
  ]);

  const progress = progressRes.data as StudentProgress | null;
  const modules = (modulesRes.data ?? []) as StudentModule[];
  const projects = (projectsRes.data ?? []) as StudentProject[];
  const skills = (skillsRes.data ?? []) as StudentSkill[];
  const assessments = (assessmentsRes.data ?? []) as StudentAssessment[];
  const activities = (activitiesRes.data ?? []) as Activity[];

  const scoreValues = assessments
    .map((a) => a.percentage ?? (a.score && a.max_score ? (a.score / a.max_score) * 100 : a.score))
    .filter((v): v is number => v != null);

  const recentActivities = activities.map((act) => ({
    id: act.id,
    title: act.title,
    score:
      act.activity_type === 'assessment' && act.description
        ? act.description
        : '',
    date: formatShortDate(act.created_at),
  }));

  const upcomingTasks = (assignedProjectsRes.data ?? [])
    .map((row) => {
      const project = Array.isArray(row.project) ? row.project[0] : row.project;
      return {
        id: row.id as string,
        title: (project as { title?: string } | null)?.title ?? 'Project',
        due: formatDate((project as { due_date?: string | null } | null)?.due_date),
      };
    })
    .filter((t) => t.due !== '—')
    .slice(0, 3);

  return {
    name: ctx.profile.full_name ?? 'Student',
    rollNo: ctx.student.roll_number ?? ctx.student.admission_number ?? '—',
    class: ctx.className ?? ctx.gradeName ?? '—',
    section: ctx.sectionName ?? '—',
    school: ctx.school?.name ?? '—',
    overallProgress: Math.round(progress?.overall_progress ?? 0),
    stats: {
      subjects: subjectsRes.data?.length ?? 0,
      modulesCompleted: modules.filter((m) => m.status === 'completed' || m.progress >= 100).length,
      projectsCompleted: projects.filter((p) => p.status === 'completed' || p.progress >= 100).length,
      skillsDeveloped: skills.filter((s) => s.progress > 0).length,
      assessmentsTaken: assessments.length,
      averageScore: average(scoreValues.map((v) => Math.round(v))),
    },
    recentActivities,
    upcomingTasks,
  };
}

export interface StudentSubjectItem {
  id: string;
  name: string;
  progress: number;
  modules: number;
  completed: number;
  lastActivity: string;
  teacher: string;
}

export async function fetchStudentSubjects(
  ctx: AuthStudentContext
): Promise<StudentSubjectItem[]> {
  const studentId = ctx.student.id;

  const [subjectsRes, modulesRes, studentModulesRes] = await Promise.all([
    supabase.from('subjects').select('*').eq('status', 'published').order('display_order'),
    supabase.from('modules').select('*').eq('status', 'published'),
    supabase.from('student_modules').select('*').eq('student_id', studentId),
  ]);

  const subjects = (subjectsRes.data ?? []) as Subject[];
  const modules = (modulesRes.data ?? []) as Module[];
  const studentModules = (studentModulesRes.data ?? []) as StudentModule[];

  return subjects.map((subject) => {
    const subjectModules = modules.filter((m) => m.subject_id === subject.id);
    const smForSubject = studentModules.filter((sm) =>
      subjectModules.some((m) => m.id === sm.module_id)
    );
    const completed = smForSubject.filter(
      (sm) => sm.status === 'completed' || sm.progress >= 100
    ).length;
    const progress =
      smForSubject.length > 0
        ? Math.round(
            smForSubject.reduce((sum, sm) => sum + Number(sm.progress), 0) /
              smForSubject.length
          )
        : 0;
    const lastUpdated = smForSubject
      .map((sm) => sm.completed_at)
      .filter(Boolean)
      .sort()
      .reverse()[0];

    return {
      id: subject.id,
      name: subject.name,
      progress,
      modules: subjectModules.length,
      completed,
      lastActivity: formatDate(lastUpdated),
      teacher: '—',
    };
  });
}

export interface StudentResourceItem {
  id: string;
  title: string;
  type: string;
  subject: string;
  date: string;
}

export async function fetchStudentResources(
  ctx: AuthStudentContext
): Promise<StudentResourceItem[]> {
  const [resourcesRes, subjectsRes] = await Promise.all([
    supabase
      .from('resources')
      .select('*')
      .eq('status', 'published')
      .order('created_at', { ascending: false }),
    supabase.from('subjects').select('id, name'),
  ]);

  const resources = (resourcesRes.data ?? []) as Resource[];
  const subjectMap = new Map(
    ((subjectsRes.data ?? []) as Subject[]).map((s) => [s.id, s.name])
  );

  return resources.map((r) => ({
    id: r.id,
    title: r.title,
    type: r.resource_type,
    subject: r.subject_id ? subjectMap.get(r.subject_id) ?? 'General' : 'General',
    date: formatDate(r.created_at),
  }));
}

export interface StudentProjectItem {
  id: string;
  name: string;
  subject: string;
  status: 'completed' | 'in-progress' | 'pending';
  progress: number;
  dueDate: string;
  team: string;
  description: string;
}

export async function fetchStudentProjects(
  ctx: AuthStudentContext
): Promise<StudentProjectItem[]> {
  const studentId = ctx.student.id;

  const { data, error } = await supabase
    .from('student_projects')
    .select('*, project:projects(*)')
    .eq('student_id', studentId);

  if (error) throw error;

  const subjectsRes = await supabase.from('subjects').select('id, name');
  const subjectMap = new Map(
    ((subjectsRes.data ?? []) as Subject[]).map((s) => [s.id, s.name])
  );

  return (data ?? []).map((row: StudentProject & { project: Project | null }) => ({
    id: row.id,
    name: row.project?.title ?? 'Project',
    subject: row.project?.subject_id
      ? subjectMap.get(row.project.subject_id) ?? 'General'
      : 'General',
    status: projectUiStatus(row.status, Number(row.progress)),
    progress: Math.round(Number(row.progress)),
    dueDate: formatDate(row.project?.due_date),
    team: 'Solo',
    description: row.project?.description ?? row.project?.instructions ?? '',
  }));
}

export interface StudentAchievementItem {
  id: string;
  title: string;
  description: string;
  earnedAt: string;
  category: string;
}

export async function fetchStudentAchievements(
  ctx: AuthStudentContext
): Promise<StudentAchievementItem[]> {
  const studentId = ctx.student.id;

  const { data, error } = await supabase
    .from('student_achievements')
    .select('*, achievement:achievements(*)')
    .eq('student_id', studentId)
    .order('earned_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map(
    (row: StudentAchievement & { achievement: { title: string; description: string | null; icon: string | null } | null }) => ({
      id: row.id,
      title: row.achievement?.title ?? 'Achievement',
      description: row.achievement?.description ?? '',
      earnedAt: formatDate(row.earned_at),
      category: row.achievement?.icon ?? 'Achievement',
    })
  );
}

export interface StudentProgressData {
  id: string;
  name: string;
  rollNo: string;
  className: string;
  section: string;
  school: string;
  overallProgress: number;
  lastUpdated: string;
  stats: StudentDashboardData['stats'];
  subjects: {
    id: string;
    name: string;
    progress: number;
    status: 'completed' | 'in-progress' | 'upcoming';
    teacher: string;
    modules: {
      id: string;
      name: string;
      status: 'completed' | 'in-progress' | 'upcoming';
      completedAt?: string;
      duration?: string;
    }[];
  }[];
  skills: {
    id: string;
    name: string;
    category: 'technical' | 'core';
    progress: number;
    level?: string;
  }[];
  projects: {
    id: string;
    name: string;
    status: 'completed' | 'in-progress' | 'pending';
    progress: number;
    skills: string[];
    dueDate?: string;
    description?: string;
  }[];
  assessments: {
    id: string;
    name: string;
    score: number;
    date: string;
    subject?: string;
    feedback?: string;
  }[];
  achievements: {
    id: string;
    title: string;
    description: string;
    earnedAt: string;
  }[];
  activities: {
    id: string;
    date: string;
    description: string;
    type: 'assessment' | 'module' | 'project' | 'feedback' | 'goal' | 'achievement';
  }[];
  feedback: {
    text: string;
    focusAreas: string[];
    date?: string;
    from?: string;
  };
  learningPath: { label: string; status: 'completed' | 'current' | 'upcoming' }[];
}

export async function fetchStudentProgress(
  ctx: AuthStudentContext
): Promise<StudentProgressData> {
  const studentId = ctx.student.id;
  const dashboard = await fetchStudentDashboard(ctx);

  const [
    progressRes,
    subjectsRes,
    modulesRes,
    studentModulesRes,
    studentProjectsRes,
    studentSkillsRes,
    skillsRes,
    studentAssessmentsRes,
    assessmentsRes,
    achievementsRes,
    activitiesRes,
    feedbackRes,
    learningPathRes,
    stagesRes,
  ] = await Promise.all([
    supabase.from('student_progress').select('*').eq('student_id', studentId).maybeSingle(),
    supabase.from('subjects').select('*').eq('status', 'published').order('display_order'),
    supabase.from('modules').select('*').eq('status', 'published').order('display_order'),
    supabase.from('student_modules').select('*').eq('student_id', studentId),
    supabase.from('student_projects').select('*, project:projects(*)').eq('student_id', studentId),
    supabase.from('student_skills').select('*').eq('student_id', studentId),
    supabase.from('skills').select('*'),
    supabase.from('student_assessments').select('*').eq('student_id', studentId),
    supabase.from('assessments').select('*').eq('status', 'published'),
    supabase
      .from('student_achievements')
      .select('*, achievement:achievements(*)')
      .eq('student_id', studentId),
    supabase
      .from('activities')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('feedback')
      .select('*')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('student_learning_paths')
      .select('*')
      .eq('student_id', studentId)
      .limit(1),
    supabase.from('learning_path_stages').select('*').order('display_order'),
  ]);

  const progress = progressRes.data as StudentProgress | null;
  const subjects = (subjectsRes.data ?? []) as Subject[];
  const modules = (modulesRes.data ?? []) as Module[];
  const studentModules = (studentModulesRes.data ?? []) as StudentModule[];
  const skillRows = (skillsRes.data ?? []) as Skill[];
  const studentSkills = (studentSkillsRes.data ?? []) as StudentSkill[];
  const assessments = (assessmentsRes.data ?? []) as Assessment[];
  const studentAssessments = (studentAssessmentsRes.data ?? []) as StudentAssessment[];
  const activities = (activitiesRes.data ?? []) as Activity[];
  const latestFeedback = (feedbackRes.data?.[0] ?? null) as Feedback | null;
  const slp = (learningPathRes.data?.[0] ?? null) as StudentLearningPath | null;
  const stages = (stagesRes.data ?? []) as LearningPathStage[];

  const subjectItems = subjects.map((subject) => {
    const subjectModules = modules.filter((m) => m.subject_id === subject.id);
    const moduleItems = subjectModules.map((mod) => {
      const sm = studentModules.find((s) => s.module_id === mod.id);
      const uiStatus = moduleUiStatus(sm?.status ?? 'not_started', Number(sm?.progress ?? 0));
      return {
        id: mod.id,
        name: mod.name,
        status: uiStatus,
        completedAt: sm?.completed_at ? formatDate(sm.completed_at) : undefined,
        duration: mod.duration_minutes ? `${mod.duration_minutes}m` : undefined,
      };
    });
    const smForSubject = studentModules.filter((sm) =>
      subjectModules.some((m) => m.id === sm.module_id)
    );
    const subjectProgress =
      smForSubject.length > 0
        ? Math.round(
            smForSubject.reduce((sum, sm) => sum + Number(sm.progress), 0) /
              smForSubject.length
          )
        : 0;
    const allCompleted =
      moduleItems.length > 0 && moduleItems.every((m) => m.status === 'completed');
    const anyStarted = moduleItems.some((m) => m.status !== 'upcoming');

    return {
      id: subject.id,
      name: subject.name,
      progress: subjectProgress,
      status: allCompleted
        ? ('completed' as const)
        : anyStarted
        ? ('in-progress' as const)
        : ('upcoming' as const),
      teacher: '—',
      modules: moduleItems,
    };
  });

  const skillMap = new Map(skillRows.map((s) => [s.id, s]));
  const skills = studentSkills.map((ss) => {
    const skill = skillMap.get(ss.skill_id);
    const category: 'technical' | 'core' =
      skill?.category?.toLowerCase().includes('core') ? 'core' : 'technical';
    return {
      id: ss.id,
      name: skill?.name ?? 'Skill',
      category,
      progress: Math.round(Number(ss.progress)),
      level: ss.level ?? undefined,
    };
  });

  const assessmentMap = new Map(assessments.map((a) => [a.id, a]));
  const assessmentItems = studentAssessments.map((sa) => {
    const assessment = assessmentMap.get(sa.assessment_id);
    const score = Math.round(
      sa.percentage ??
        (sa.score && sa.max_score ? (sa.score / sa.max_score) * 100 : sa.score ?? 0)
    );
    return {
      id: sa.id,
      name: assessment?.title ?? 'Assessment',
      score,
      date: formatDate(sa.completed_at),
      subject: assessment?.subject_id
        ? subjects.find((s) => s.id === assessment.subject_id)?.name
        : undefined,
      feedback: sa.feedback ?? undefined,
    };
  });

  const pathStages = slp
    ? stages.filter((st) => st.learning_path_id === slp.learning_path_id)
    : [];
  const learningPath = pathStages.map((stage) => {
    let status: 'completed' | 'current' | 'upcoming' = 'upcoming';
    if (slp?.current_stage_id === stage.id) status = 'current';
    else if (
      slp &&
      pathStages.findIndex((s) => s.id === stage.id) <
        pathStages.findIndex((s) => s.id === slp.current_stage_id)
    ) {
      status = 'completed';
    }
    return { label: stage.name, status };
  });

  const projectItems = ((studentProjectsRes.data ?? []) as (StudentProject & { project: Project | null })[]).map(
    (row) => ({
      id: row.id,
      name: row.project?.title ?? 'Project',
      status: projectUiStatus(row.status, Number(row.progress)),
      progress: Math.round(Number(row.progress)),
      skills: [],
      dueDate: row.project?.due_date ? formatDate(row.project.due_date) : undefined,
      description: row.project?.description ?? undefined,
    })
  );

  const achievementItems = ((achievementsRes.data ?? []) as (StudentAchievement & {
    achievement: { title: string; description: string | null };
  })[]).map((row) => ({
    id: row.id,
    title: row.achievement?.title ?? 'Achievement',
    description: row.achievement?.description ?? '',
    earnedAt: formatDate(row.earned_at),
  }));

  const activityTypeMap: Record<string, StudentProgressData['activities'][0]['type']> = {
    assessment: 'assessment',
    module: 'module',
    project: 'project',
    feedback: 'feedback',
    achievement: 'achievement',
  };

  return {
    id: studentId,
    name: dashboard.name,
    rollNo: dashboard.rollNo,
    className: dashboard.class,
    section: dashboard.section,
    school: dashboard.school,
    overallProgress: dashboard.overallProgress,
    lastUpdated: formatDate(progress?.updated_at),
    stats: dashboard.stats,
    subjects: subjectItems,
    skills,
    projects: projectItems,
    assessments: assessmentItems,
    achievements: achievementItems,
    activities: activities.map((act) => ({
      id: act.id,
      date: formatDate(act.created_at),
      description: act.description ?? act.title,
      type: activityTypeMap[act.activity_type] ?? 'module',
    })),
    feedback: {
      text: latestFeedback?.feedback_text ?? 'No feedback available yet.',
      focusAreas: Array.isArray(latestFeedback?.focus_areas)
        ? (latestFeedback.focus_areas as string[])
        : [],
      date: latestFeedback ? formatDate(latestFeedback.created_at) : undefined,
      from: 'Skilvyn',
    },
    learningPath,
  };
}
