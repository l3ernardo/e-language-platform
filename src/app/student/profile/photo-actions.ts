"use server";
import { revalidatePath } from "next/cache";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { prisma } from "@/lib/prisma";

export async function savePhoto(image: string | null): Promise<{ success: boolean; message: string }> {
  const { user } = await requireStudentWorkspaceAccess();
  if (image !== null && (typeof image !== "string" || image.length > 300000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))) {
    return { success: false, message: "Invalid photo." };
  }
  try {
    await prisma.user.update({ where: { id: user.id }, data: { image } });
    revalidatePath("/student", "layout");
    return { success: true, message: image ? "Photo updated." : "Photo removed." };
  } catch { return { success: false, message: "Unable to update photo." }; }
}
