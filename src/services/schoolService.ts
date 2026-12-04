import { supabase } from '../lib/supabase';
import {
  average,
  formatDate,
  formatShortDate,
  progressStatus,
} from '../lib/formatters';
import type {
  Activity,
  AuthSchoolContext,
  ClassRow,
  Grade,
  Section,
  Student,
  StudentProgress,
  StudentProject,
  Subject,
} from '../lib/database.types';

export interface SchoolDashboardData {
  name: string;
  academicYear: string;
  stats: {
    totalStudents: number;
    averageProgress: number;
    projectsCompleted: number;
    studentsOnTrack: number;
    activeClasses: number;
    subjectsOffered: number;
  };
  topStudents: { name: string; progress: number; class: string }[];
  recentActivities: { id: string; title: string; date: string }[];
}

export interface SchoolStudentRow {
  id: string;
  name: string;
  rollNo: string;
  class: string;
  section: string;
  progress: number;
  projects: number;
  status: 'on-track' | 'excellent' | 'needs-attention';
  lastActive: string;
}

export interface SchoolClassItem {
  id: string;
  name: string;
  studentCount: number;
  avgProgress: number;
  subjects: string[];
}

export interface SchoolAnalyticsData {
  overallProgress: number;
  totalStudents: number;
  studentsOnTrack: number;
  projectsCompleted: number;
  classDistribution: { name: string; value: number }[];
  subjectPerformance: { subject: string; avg: number }[];
  statusDistribution: {
    excellent: number;
    onTrack: number;
    needsAttention: number;
  };
}

export interface SchoolProgressBundle {
  classes: {
    id: string;
    name: string;
    studentCount: number;
    avgProgress: number;
    subjects: { name: string; avgProgress: number }[];
  }[];
  students: SchoolStudentRow[];
  stats: SchoolDashboardData['stats'] & {
    totalTeachers: number;
    completionRate: number;
  };
  activities: { id: string; title: string; date: string; type: string }[];
  achievements: {
    id: string;
    title: string;
    description: string;
    count: number;
    suffix?: string;
  }[];
}

async function fetchSchoolStudents(schoolId: string) {
  const { data: students, error } = await supabase
    .from('students')
    .select('*')
    .eq('school_id', schoolId)
    .eq('is_active', true);

  if (error) throw error;
  return (students ?? []) as Student[];
}

async function fetchNameMap(profileIds: string[]) {
  if (profileIds.length === 0) return new Map<string, string>();
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', profileIds);
  return new Map(
    ((data ?? []) as { id: string; full_name: string | null }[]).map((p) => [
      p.id,
      p.full_name ?? 'Student',
    ])
  );
}

async function fetchProgressMap(studentIds: string[]) {
  if (studentIds.length === 0) return new Map<string, StudentProgress>();
  const { data } = await supabase
    .from('student_progress')
    .select('*')
    .in('student_id', studentIds);
  return new Map(
    ((data ?? []) as StudentProgress[]).map((p) => [p.student_id, p])
  );
}

async function fetchClassStructure(schoolId: string) {
  const { data: grades } = await supabase
    .from('grades')
    .select('*')
    .eq('school_id', schoolId)
    .order('display_order');

  const gradeRows = (grades ?? []) as Grade[];
  const gradeIds = gradeRows.map((g) => g.id);

  const { data: classes } = gradeIds.length
    ? await supabase.from('classes').select('*').in('grade_id', gradeIds).order('display_order')
    : { data: [] };

  const classRows = (classes ?? []) as ClassRow[];
  const classIds = classRows.map((c) => c.id);

  const { data: sections } = classIds.length
    ? await supabase.from('sections').select('*').in('class_id', classIds)
    : { data: [] };

  return {
    grades: gradeRows,
    classes: classRows,
    sections: (sections ?? []) as Section[],
  };
}

function buildClassLabel(
  student: Student,
  grades: Grade[],
  classes: ClassRow[],
  sections: Section[]
): { className: string; sectionName: string; label: string } {
  const grade = grades.find((g) => g.id === student.grade_id);
  const cls = classes.find((c) => c.id === student.class_id);
  const section = sections.find((s) => s.id === student.section_id);
  const className = cls?.name ?? grade?.name ?? '—';
  const sectionName = section?.name ?? '—';
  return {
    className,
    sectionName,
    label: `${className}-${sectionName}`,
  };
}

export async function fetchSchoolDashboard(
  ctx: AuthSchoolContext
): Promise<SchoolDashboardData> {
  const schoolId = ctx.school.id;
  const students = await fetchSchoolStudents(schoolId);
  const studentIds = students.map((s) => s.id);
  const profileIds = students.map((s) => s.profile_id).filter(Boolean) as string[];

  const [nameMap, progressMap, projectsRes, activitiesRes, subjectsRes, structure] =
    await Promise.all([
      fetchNameMap(profileIds),
      fetchProgressMap(studentIds),
      supabase.from('student_projects').select('student_id, status, progress').in('student_id', studentIds),
      supabase
        .from('activities')
        .select('*')
        .in('student_id', studentIds)
        .order('created_at', { ascending: false })
        .limit(5),
      supabase.from('subjects').select('id').eq('status', 'published'),
      fetchClassStructure(schoolId),
    ]);

  const progressValues = studentIds.map(
    (id) => Math.round(progressMap.get(id)?.overall_progress ?? 0)
  );
  const avgProgress = average(progressValues);
  const onTrack = progressValues.filter((p) => p >= 55).length;
  const projects = (projectsRes.data ?? []) as StudentProject[];
  const completedProjects = projects.filter(
    (p) => p.status === 'completed' || Number(p.progress) >= 100
  ).length;

  const studentRows: SchoolStudentRow[] = students.map((student) => {
    const progress = Math.round(progressMap.get(student.id)?.overall_progress ?? 0);
    const { className, sectionName } = buildClassLabel(
      student,
      structure.grades,
      structure.classes,
      structure.sections
    );
    return {
      id: student.id,
      name: student.profile_id ? nameMap.get(student.profile_id) ?? 'Student' : 'Student',
      rollNo: student.roll_number ?? student.admission_number ?? '—',
      class: className,
      section: sectionName,
      progress,
      projects: projects.filter((p) => p.student_id === student.id).length,
      status: progressStatus(progress),
      lastActive: '—',
    };
  });

  const topStudents = [...studentRows]
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3)
    .map((s) => ({
      name: s.name,
      progress: s.progress,
      class: `${s.class}-${s.section}`,
    }));

  const activities = ((activitiesRes.data ?? []) as Activity[]).map((act) => ({
    id: act.id,
    title: act.title,
    date: formatShortDate(act.created_at),
  }));

  const sectionCount = new Set(
    students.map((s) => `${s.class_id}-${s.section_id}`)
  ).size;

  return {
    name: ctx.school.name,
    academicYear: ctx.school.academic_year ?? new Date().getFullYear().toString(),
    stats: {
      totalStudents: students.length,
      averageProgress: avgProgress,
      projectsCompleted: completedProjects,
      studentsOnTrack: onTrack,
      activeClasses: sectionCount || structure.classes.length,
      subjectsOffered: subjectsRes.data?.length ?? 0,
    },
    topStudents,
    recentActivities: activities,
  };
}

export async function fetchSchoolStudentsList(
  ctx: AuthSchoolContext
): Promise<SchoolStudentRow[]> {
  const bundle = await buildSchoolProgressBundle(ctx);
  return bundle.students;
}

export async function fetchSchoolClasses(
  ctx: AuthSchoolContext
): Promise<SchoolClassItem[]> {
  const bundle = await buildSchoolProgressBundle(ctx);
  return bundle.classes.map((c) => ({
    id: c.id,
    name: c.name,
    studentCount: c.studentCount,
    avgProgress: c.avgProgress,
    subjects: c.subjects.map((s) => s.name),
  }));
}

export async function fetchSchoolAnalytics(
  ctx: AuthSchoolContext
): Promise<SchoolAnalyticsData> {
  const bundle = await buildSchoolProgressBundle(ctx);
  const students = bundle.students;

  const statusDistribution = {
    excellent: students.filter((s) => s.status === 'excellent').length,
    onTrack: students.filter((s) => s.status === 'on-track').length,
    needsAttention: students.filter((s) => s.status === 'needs-attention').length,
  };

  const subjectPerformance = bundle.classes[0]?.subjects.map((s) => ({
    subject: s.name,
    avg: s.avgProgress,
  })) ?? [];

  const allSubjects = new Map<string, number[]>();
  bundle.classes.forEach((cls) => {
    cls.subjects.forEach((sub) => {
      const list = allSubjects.get(sub.name) ?? [];
      list.push(sub.avgProgress);
      allSubjects.set(sub.name, list);
    });
  });

  const mergedSubjects = Array.from(allSubjects.entries()).map(([subject, values]) => ({
    subject,
    avg: average(values),
  }));

  return {
    overallProgress: bundle.stats.averageProgress,
    totalStudents: bundle.stats.totalStudents,
    studentsOnTrack: bundle.stats.studentsOnTrack,
    projectsCompleted: bundle.stats.projectsCompleted,
    classDistribution: bundle.classes.map((c) => ({
      name: c.name,
      value: c.studentCount,
    })),
    subjectPerformance: mergedSubjects.length > 0 ? mergedSubjects : subjectPerformance,
    statusDistribution,
  };
}

export async function fetchSchoolProgressBundle(
  ctx: AuthSchoolContext
): Promise<SchoolProgressBundle> {
  return buildSchoolProgressBundle(ctx);
}

async function buildSchoolProgressBundle(
  ctx: AuthSchoolContext
): Promise<SchoolProgressBundle> {
  const schoolId = ctx.school.id;
  const dashboard = await fetchSchoolDashboard(ctx);
  const students = await fetchSchoolStudents(schoolId);
  const studentIds = students.map((s) => s.id);
  const structure = await fetchClassStructure(schoolId);
  const progressMap = await fetchProgressMap(studentIds);
  const profileIds = students.map((s) => s.profile_id).filter(Boolean) as string[];
  const nameMap = await fetchNameMap(profileIds);

  const { data: subjectsData } = await supabase
    .from('subjects')
    .select('id, name')
    .eq('status', 'published')
    .order('display_order');

  const subjects = (subjectsData ?? []) as Subject[];

  const { data: projectsData } = studentIds.length
    ? await supabase.from('student_projects').select('student_id, status, progress').in('student_id', studentIds)
    : { data: [] };
  const projects = (projectsData ?? []) as StudentProject[];

  const { data: activitiesData } = studentIds.length
    ? await supabase
        .from('activities')
        .select('*')
        .in('student_id', studentIds)
        .order('created_at', { ascending: false })
        .limit(10)
    : { data: [] };

  const studentRows: SchoolStudentRow[] = students.map((student) => {
    const progress = Math.round(progressMap.get(student.id)?.overall_progress ?? 0);
    const { className, sectionName } = buildClassLabel(
      student,
      structure.grades,
      structure.classes,
      structure.sections
    );
    return {
      id: student.id,
      name: student.profile_id ? nameMap.get(student.profile_id) ?? 'Student' : 'Student',
      rollNo: student.roll_number ?? student.admission_number ?? '—',
      class: className,
      section: sectionName,
      progress,
      projects: projects.filter((p) => p.student_id === student.id).length,
      status: progressStatus(progress),
      lastActive: formatShortDate(new Date().toISOString()),
    };
  });

  const classes = structure.sections.map((section) => {
    const cls = structure.classes.find((c) => c.id === section.class_id);
    const grade = structure.grades.find((g) => g.id === cls?.grade_id);
    const label = `${cls?.name ?? grade?.name ?? '—'}-${section.name}`;
    const classStudents = students.filter((s) => s.section_id === section.id);
    const progressValues = classStudents.map((s) =>
      Math.round(progressMap.get(s.id)?.overall_progress ?? 0)
    );

    return {
      id: section.id,
      name: label,
      studentCount: classStudents.length,
      avgProgress: average(progressValues),
      subjects: subjects.map((sub) => ({
        name: sub.name,
        avgProgress: average(progressValues),
      })),
    };
  });

  const { count: achievementCount } = await supabase
    .from('student_achievements')
    .select('id', { count: 'exact', head: true })
    .in('student_id', studentIds);

  return {
    classes,
    students: studentRows,
    stats: {
      ...dashboard.stats,
      totalTeachers: 0,
      completionRate: dashboard.stats.averageProgress,
    },
    activities: ((activitiesData ?? []) as Activity[]).map((act) => ({
      id: act.id,
      title: act.title,
      date: formatShortDate(act.created_at),
      type: act.activity_type,
    })),
    achievements: [
      {
        id: 'ach1',
        title: 'Projects Completed',
        description: 'Total projects finished by students',
        count: dashboard.stats.projectsCompleted,
      },
      {
        id: 'ach2',
        title: 'Skill Milestones',
        description: 'Skills achieved across all students',
        count: achievementCount ?? 0,
      },
      {
        id: 'ach3',
        title: 'Active Participation',
        description: 'Students regularly active',
        count:
          dashboard.stats.totalStudents > 0
            ? Math.round((dashboard.stats.studentsOnTrack / dashboard.stats.totalStudents) * 100)
            : 0,
        suffix: '%',
      },
      {
        id: 'ach4',
        title: 'Programs Running',
        description: 'Active learning programs',
        count: dashboard.stats.activeClasses,
      },
    ],
  };
}
