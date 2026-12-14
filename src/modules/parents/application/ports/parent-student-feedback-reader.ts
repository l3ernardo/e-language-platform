
import type { ParentStudentFeedback } from "../dto/parent-student-feedback";

export interface ParentStudentFeedbackReader {
  findByGuardianId(
    guardianUserId: string,
  ): Promise<ParentStudentFeedback[]>;
}
