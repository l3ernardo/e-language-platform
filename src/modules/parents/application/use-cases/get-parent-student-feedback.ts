
import type { ParentStudentFeedbackReader } from "../ports/parent-student-feedback-reader";

export class GetParentStudentFeedback {
  constructor(
    private readonly feedbackReader: ParentStudentFeedbackReader,
  ) {}

  execute(guardianUserId: string) {
    return this.feedbackReader.findByGuardianId(guardianUserId);
  }
}
