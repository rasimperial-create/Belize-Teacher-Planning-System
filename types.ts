/**
 * Belize Teacher Planning System Types
 */

export type Grade = 'Infant 1' | 'Infant 2' | 'Standard 1' | 'Standard 2' | 'Standard 3' | 'Standard 4' | 'Standard 5' | 'Standard 6';

export type Cycle = 'Cycle 1' | 'Cycle 2' | 'Cycle 3' | 'Cycle 4';

export interface CurriculumEntry {
  id: string;
  grade: Grade;
  subject: string;
  cycle: Cycle;
  strand: string;
  topic: string;
  subtopic: string;
  learningOutcomes: string[];
  competencies?: string[];
  suggestedSkills?: string[];
  guideId?: string; // Reference to the uploaded guide
  sourceLabel?: string; // e.g., "My BZ Language Tree Standard 4 Teacher’s Guide"
  unitNumber?: number;
  mainFocus?: string;
  suggestedPacing?: string;
  studentBookPages?: string;
  workbookPages?: string;
  recommendedLessonFlow?: string[];
}

export interface CurriculumGuide {
  id: string;
  fileName: string;
  fileType: string;
  uploadDate: string;
  uploadedBy: string;
  grade: Grade;
  subject: string;
  cycles: Cycle[];
  topicCount: number;
  outcomeCount: number;
  status: 'Processing' | 'Needs Review' | 'Completed';
  rawText?: string;
}

export interface AcademicCalendar {
  id?: string;
  year: string;
  startDate: string;
  endDate: string;
  cycles: {
    [key in Cycle]: {
      startDate: string;
      endDate: string;
    };
  };
  holidays: {
    date: string;
    name: string;
    type: 'Holiday' | 'PD Day' | 'School Event' | 'No School';
  }[];
}

export interface PacingWeek {
  weekNumber: number;
  startDate: string;
  endDate: string;
  strand: string;
  topic: string;
  subtopics: string[];
  learningOutcomes: string[];
  isAssessment: boolean;
  isReview: boolean;
  isCompleted: boolean;
  notes?: string;
  unitNumber?: number;
  studentBookPages?: string;
  workbookPages?: string;
}

export interface PacingMap {
  id: string;
  grade: Grade;
  subject: string;
  cycle: Cycle;
  weeks: PacingWeek[];
}

export interface UnitPlan {
  id: string;
  pacingMapId: string;
  title: string;
  duration: string;
  bigIdea: string;
  essentialQuestions: string[];
  priorKnowledge: string;
  learningOutcomes: string[];
  successCriteria: string[];
  activities: string[];
  vocabulary: string[];
  differentiation: string;
  resources: string[];
  assessment: string;
  crossCurricular: string;
  skills21stCentury: string[];
}

export interface WeeklyPlan {
  id: string;
  pacingMapId: string;
  weekNumber: number;
  grade: Grade;
  subject: string;
  cycle: Cycle;
  topic: string;
  focus: string;
  status: WeeklyPlanStatus;
  dailyLessons: {
    day: string;
    date: string;
    lessonTitle: string;
    isCompleted: boolean;
    status: DailyPlanningStatus;
    lessonPlanId?: string;
    resourcePackId?: string;
  }[];
}

export type LessonStatus = 'Not Started' | 'Draft' | 'Planned' | 'Taught' | 'Completed' | 'Skipped' | 'Rescheduled' | 'In Progress';

export type WeeklyPlanStatus = 'Not Planned' | 'Partially Planned' | 'Fully Planned' | 'In Progress' | 'Completed';

export type DailyPlanningStatus = 'Not Planned' | 'Draft' | 'Planned' | 'Missing Resources' | 'Completed';

export type ResourceStatus = 'Not Generated' | 'Generated' | 'Updated' | 'Needs Refresh';

export interface LessonPlan {
  id?: string;
  weeklyPlanId?: string;
  date: string;
  grade: Grade;
  subject: string;
  duration: string;
  topic: string;
  subtopic: string;
  objectives: string[];
  learningOutcomes: string[];
  successCriteria: string[];
  materials: string[];
  priorKnowledge: string;
  introduction: string;
  development: string;
  guidedPractice: string;
  independentPractice: string;
  assessment: string;
  closure: string;
  homework: string;
  reflection: string;
  differentiation: string;
  accommodations: string;
  isCompleted: boolean;
  status: LessonStatus;
  resourceStatus: ResourceStatus;
  weekNumber: number;
  cycle: Cycle;
  lessonSequence?: number;
  linkedCurriculumIds?: string[];
  linkedPacingWeek?: number;
  plannedDate?: string | null;
  completedDate?: string | null;
  carriedForward?: boolean;
  sourceLabel?: string;
  unitNumber?: number;
  studentBookPages?: string;
  workbookPages?: string;
  keyVocabulary?: string[];
  classSize?: string;
  references?: string;
  classroomManagement?: string;
}

export interface NextLessonRecommendation {
  grade: Grade;
  subject: string;
  cycle: Cycle;
  weekNumber: number;
  topic: string;
  subtopic?: string;
  focus?: string;
  learningOutcomes: string[];
  lessonTitle: string;
  source: 'Current Week' | 'Carried Forward' | 'Overdue' | 'Next Pacing Week' | 'Curriculum Sequence' | 'Manual';
  status: 'Overdue' | 'Current' | 'Upcoming' | 'Planned';
}

export interface ResourcePack {
  id?: string;
  lessonId: string;
  authorUid: string;
  createdAt: string;
  updatedAt: string;
  
  teacherNotes: string;
  studentNotes: string;
  boardWork: string;
  
  activities: {
    wholeClass: string;
    pairGroup: string;
    independent: string;
    extension: string;
    remediation: string;
  };
  
  worksheets: {
    content: string;
    answerKey: string;
  };
  
  assessment: {
    exitTicket: string;
    miniQuiz: string;
    oralPrompts: string[];
  };
  
  visualAids: {
    chartContent: string;
    anchorChartIdeas: string;
    displayIdeas: string;
    diagrams?: string;
  };
  
  materialsList: string[];
  homework: string;
  
  videoAssistant: {
    topic: string;
    usage: string;
    timing: 'Introduction' | 'Concept Explanation' | 'Guided Practice' | 'Review';
  };
  
  teacherDisplaySupport: string;
}

export interface CurriculumFile {
  id: string;
  name: string;
  type: string;
  path: string;
  size: number;
  lastModified: number;
  content?: string;
  status: 'Pending' | 'Processing' | 'Completed' | 'Failed' | 'Skipped' | 'Needs Review';
  error?: string;
  workspaceId: string;
  authorUid: string;
  createdAt: string;
  extractedData?: {
    grade: string;
    subject: string;
    units: {
      title: string;
      objectives: string[];
    }[];
  };
}

export interface CurriculumFolder {
  id: string;
  name: string;
  path: string;
  workspaceId: string;
  authorUid: string;
  createdAt: string;
  fileIds: string[];
}
