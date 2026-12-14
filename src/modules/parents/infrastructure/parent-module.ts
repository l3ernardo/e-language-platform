
import { prisma } from "@/lib/prisma";

import { GetParentStudentFeedback } from "../application/use-cases/get-parent-student-feedback";
import { PrismaParentStudentFeedbackReader } from "./persistence/prisma-parent-student-feedback-reader";

export function createParentModule() {
  const feedbackReader = new PrismaParentStudentFeedbackReader(prisma);

  return {
    getParentStudentFeedback: new GetParentStudentFeedback(feedbackReader),
  };
}
