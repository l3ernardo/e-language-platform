import { prisma } from "@/lib/prisma";
import { requireTeacher } from "@/lib/students/require-teacher";
import { deriveStudentLearningStatus } from "@/lib/students/student-directory-domain";

export async function getStudentDirectory() {
  const teacher = await requireTeacher();

  const students = await prisma.student.findMany({
    where: {
      teacherId: teacher.id,
    },
    select: {
      id: true,
      name: true,
      preferredName: true,
      email: true,
      learningLanguage: true,
      proficiencyLevel: true,
      currentFocus: true,
      status: true,
      statusReason: true,
      assignments: {
        where: {
          assignedByTeacherId: teacher.id,
          status: "ACTIVE",
        },
        select: {
          dueDate: true,
          capsuleVersion: {
            select: {
              resources: {
                select: {
                  id: true,
                },
              },
            },
          },
          completions: {
            select: {
              resourceId: true,
            },
          },
        },
      },
    },
    orderBy: [
      { name: "asc" },
      { id: "asc" },
    ],
  });

  return students.map((student) => {
    const learning = deriveStudentLearningStatus(
      student.assignments.map((assignment) => ({
        dueDate: assignment.dueDate,
        resources: assignment.capsuleVersion.resources,
        completions: assignment.completions,
      })),
      new Date(),
      student.status,
    );

    return {
      id: student.id,
      name: student.name,
      preferredName: student.preferredName,
      email: student.email,
      learningLanguage: student.learningLanguage,
      proficiencyLevel: student.proficiencyLevel,
      currentFocus: student.currentFocus,
      status: student.status,
      statusReason: student.statusReason,
      learningStatus: learning.status,
      learningStatusDetail: learning.detail,
    };
  });
}

export type StudentDirectoryItem =
  Awaited<ReturnType<typeof getStudentDirectory>>[number];
