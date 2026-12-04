export interface Competency {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  realWorldChallenge: string;
  academicBridge: string;
  coreSkills: string[];
  sampleTopics: string[];
  iconName: string;
  accentColor: string;
}

export interface ProgramModule {
  id: string;
  title: string;
  level: 'Foundational (Grades 6–8)' | 'Intermediate (Grades 9–10)' | 'Advanced (Grades 11–12)';
  competencyId: string;
  summary: string;
  durationWeeks: number;
  learningOutcomes: string[];
  practicalProjects: string[];
  sampleNotesCount: number;
}

export interface StudentNote {
  id: string;
  title: string;
  competencyId: string;
  gradeLevel: string;
  readTime: string;
  lastUpdated: string;
  summary: string;
  content: {
    coreConcept: string;
    whyAcademicsArentEnough: string;
    realWorldScenario: string;
    practicalFramework: {
      step: number;
      name: string;
      description: string;
    }[];
    exercisePrompt: string;
    reflectionQuestion: string;
  };
  isAssigned?: boolean;
  isRead?: boolean;
}

export interface ResearchPaper {
  id: string;
  title: string;
  category: 'Pedagogy' | 'Competency Gap' | 'Adolescent Development' | 'Institutional Integration';
  publishedDate: string;
  readingTime: string;
  abstract: string;
  keyInsights: string[];
  methodologyOverview: string;
  institutionalImplications: string;
}

export interface StudentProfile {
  name: string;
  grade: string;
  school: string;
  studentId: string;
  competencyScores: {
    competencyId: string;
    level: number; // 1 to 5
    completedExercises: number;
  }[];
  recentNotes: string[];
}

export interface SchoolCohort {
  grade: string;
  totalStudents: number;
  activeModules: string[];
  completionRate: number;
  topCompetencyGrowth: string;
}
