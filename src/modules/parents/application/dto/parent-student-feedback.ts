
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

export interface ParentStudentFeedback {
  id: string;
  name: string;
  feedback: ParentStudentFeedbackItem[];
}
