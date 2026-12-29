import { redirect } from "next/navigation";

import { getCurrentUserState } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";
import { getPermittedProfileValue } from "@/lib/profile-field-permissions";

// Check current academic eligibility on every protected invocation.
export async function requireStudentWorkspaceAccess() {
  const currentUser = await getCurrentUserState();

  if (currentUser.status === "unauthenticated") {
    redirect("/sign-in");
  }

  if (
    currentUser.status === "suspended" ||
    currentUser.user.role !== "STUDENT"
  ) {
    redirect("/unauthorized");
  }

  const { user } = currentUser;

  const student = await prisma.student.findUnique({
    where: {
      userId: user.id,
    },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      preferredName: true,
      dateOfBirth: true,
      learningInterests: true,
      previousLearningExperience: true,
      learningLanguage: true,
      proficiencyLevel: true,
      learningGoals: true,
      currentFocus: true,
      timeZone: true,
      status: true,
      teacherId: true,
      teacher: { select: { name: true } },
    },
  });

  if (!student || student.status !== "ACTIVE") {
    redirect("/unauthorized");
  }

  return {
    user,
    student: {
      ...student,
      name: getPermittedProfileValue(
        user.role,
        "personal.name",
        student.name,
      ) ?? student.name,
      preferredName: getPermittedProfileValue(
        user.role,
        "personal.preferredName",
        student.preferredName,
      ),
      email: getPermittedProfileValue(
        user.role,
        "personal.email",
        student.email,
      ),
      phone: getPermittedProfileValue(
        user.role,
        "personal.phone",
        student.phone,
      ),
      learningLanguage: getPermittedProfileValue(
        user.role,
        "learning.language",
        student.learningLanguage,
      ),
      proficiencyLevel: getPermittedProfileValue(
        user.role,
        "learning.proficiencyLevel",
        student.proficiencyLevel,
      ),
      learningGoals: getPermittedProfileValue(
        user.role,
        "learning.goals",
        student.learningGoals,
      ),
      currentFocus: getPermittedProfileValue(
        user.role,
        "learning.currentFocus",
        student.currentFocus,
      ),
      status: getPermittedProfileValue(
        user.role,
        "enrollment.status",
        student.status,
      ) ?? student.status,
    },
  };
}
