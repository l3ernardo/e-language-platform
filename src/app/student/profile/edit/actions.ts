"use server";

import { revalidatePath } from "next/cache";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { prisma } from "@/lib/prisma";
import { canAccessProfileField } from "@/lib/profile-field-permissions";

export type ProfileSaveState = { success: boolean; message: string };
export async function saveProfile(_previous: ProfileSaveState, form: FormData): Promise<ProfileSaveState> {
  const { student } = await requireStudentWorkspaceAccess();
  const section = form.get("section");
  const allowed = (field: Parameters<typeof canAccessProfileField>[1]) => canAccessProfileField("STUDENT", field, "EDIT");
  const read = (key: string) => typeof form.get(key) === "string" ? (form.get(key) as string).trim() : "";
  if (section !== "personal" && section !== "learning") return { success: false, message: "Invalid section." };
  const learningInterests = read("learningInterests"), previousLearningExperience = read("previousLearningExperience");
  const preferredName = read("preferredName"), phone = read("phone"), timeZone = read("timeZone"), learningGoals = read("learningGoals");
  if (section === "personal") {
    if (!allowed("personal.preferredName") || !allowed("personal.phone")) return { success: false, message: "Not permitted." };
    if (preferredName.length > 100 || phone.length > 40 || timeZone.length > 100) return { success: false, message: "Please check the field lengths." };
    if (timeZone) {
      try { new Intl.DateTimeFormat("en", { timeZone }); } catch { return { success: false, message: "Enter a valid time zone, such as America/Sao_Paulo." }; }
    }
  } else if (!allowed("learning.goals") || learningGoals.length > 5000 || learningInterests.length > 1000 || previousLearningExperience.length > 5000) return { success: false, message: "Please check your goals." };
  try {
    await prisma.student.update({ where: { id: student.id }, data: section === "personal"
      ? { preferredName: preferredName || null, phone: phone || null, timeZone: timeZone || null }
      : { learningGoals: learningGoals || null, learningInterests: learningInterests || null, previousLearningExperience: previousLearningExperience || null } });
  } catch { return { success: false, message: "Unable to save changes. Please try again." }; }
  revalidatePath("/student/profile");
  return { success: true, message: "Your profile has been updated." };
}
