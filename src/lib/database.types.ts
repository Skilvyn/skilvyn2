export type UserRole = 'super_admin' | 'student' | 'school';
export type PublishStatus = 'draft' | 'scheduled' | 'published' | 'archived';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  phone: string | null;
  is_active: boolean;
  school_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface School {
  id: string;
  name: string;
  code: string | null;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  welcome_message: string | null;
  academic_year: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  is_active: boolean;
}

export interface Grade {
  id: string;
  school_id: string;
  name: string;
  display_order: number;
}

export interface ClassRow {
  id: string;
  grade_id: string;
  name: string;
  display_order: number;
}

export interface Section {
  id: string;
  class_id: string;
  name: string;
}

export interface Student {
  id: string;
  profile_id: string | null;
  school_id: string;
  grade_id: string | null;
  class_id: string | null;
  section_id: string | null;
  admission_number: string | null;
  roll_number: string | null;
  parent_email: string | null;
  parent_phone: string | null;
  is_active: boolean;
}

export interface StudentProgress {
  student_id: string;
  overall_progress: number;
  modules_progress: number;
  projects_progress: number;
  assessments_progress: number;
  skills_progress: number;
  participation_progress: number;
  updated_at: string;
}

export interface Subject {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  difficulty: string | null;
  display_order: number;
  status: PublishStatus;
}

export interface Module {
  id: string;
  subject_id: string;
  name: string;
  description: string | null;
  difficulty: string | null;
  duration_minutes: number | null;
  display_order: number;
  status: PublishStatus;
}

export interface StudentModule {
  id: string;
  student_id: string;
  module_id: string;
  status: string;
  progress: number;
  completed_at: string | null;
}

export interface Resource {
  id: string;
  title: string;
  description: string | null;
  resource_type: string;
  url: string | null;
  subject_id: string | null;
  module_id: string | null;
  status: PublishStatus;
  created_at: string;
}

export interface Project {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  difficulty: string | null;
  subject_id: string | null;
  due_date: string | null;
  status: PublishStatus;
}

export interface StudentProject {
  id: string;
  project_id: string;
  student_id: string;
  status: string;
  progress: number;
  submitted_at: string | null;
  completed_at: string | null;
  score: number | null;
}

export interface Assessment {
  id: string;
  title: string;
  description: string | null;
  assessment_type: string;
  subject_id: string | null;
  max_score: number | null;
  status: PublishStatus;
}

export interface StudentAssessment {
  id: string;
  assessment_id: string;
  student_id: string;
  score: number | null;
  max_score: number | null;
  percentage: number | null;
  feedback: string | null;
  completed_at: string | null;
}

export interface Skill {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
}

export interface StudentSkill {
  id: string;
  student_id: string;
  skill_id: string;
  progress: number;
  level: string | null;
}

export interface Achievement {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
}

export interface StudentAchievement {
  id: string;
  student_id: string;
  achievement_id: string;
  earned_at: string;
}

export interface Activity {
  id: string;
  student_id: string;
  activity_type: string;
  title: string;
  description: string | null;
  created_at: string;
}

export interface Feedback {
  id: string;
  student_id: string;
  feedback_text: string;
  focus_areas: string[];
  created_at: string;
}

export interface LearningPath {
  id: string;
  name: string;
  description: string | null;
  status: PublishStatus;
}

export interface StudentLearningPath {
  id: string;
  student_id: string;
  learning_path_id: string;
  current_stage_id: string | null;
  progress: number;
  status: string;
}

export interface LearningPathStage {
  id: string;
  learning_path_id: string;
  name: string;
  description: string | null;
  display_order: number;
}

export type PortalRole = 'student' | 'school';

export interface AuthStudentContext {
  student: Student;
  profile: Profile;
  school: School | null;
  gradeName: string | null;
  className: string | null;
  sectionName: string | null;
}

export interface AuthSchoolContext {
  school: School;
  profile: Profile;
}

export interface ContactInquiry {
  id: string;
  source: string;
  inquiry_type: string | null;
  name: string | null;
  email: string;
  phone: string | null;
  role: string | null;
  organization: string | null;
  cohort: string | null;
  target_grades: string | null;
  message: string | null;
  status: string;
  created_at: string;
}
