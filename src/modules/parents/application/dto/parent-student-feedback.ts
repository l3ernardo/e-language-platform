export type ParentVisibleStudentStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export interface ParentStudentFeedbackItem {
  id: string;
  lessonTitle: string;
  lessonDate: Date;
  updatedAt: Date;
  observations: string | null;
  strengths: string | null;
  areasForImprovement: string | null;
  pronunciationNotes: string | null;
  nextSteps: string | null;
}

export interface ParentUpcomingClass {
  id: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
}

export interface ParentStudentFeedback {
  id: string;
  name: string;
  learningLanguage: string | null;
  proficiencyLevel: string | null;
  learningGoals: string | null;
  currentFocus?: string | null;
  teacherName?: string | null;
  upcomingClass?: ParentUpcomingClass | null;
  status: ParentVisibleStudentStatus;
  feedback: ParentStudentFeedbackItem[];
}
