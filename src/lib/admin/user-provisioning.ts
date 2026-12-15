
import { z } from "zod";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "./require-admin";

const createTeacherSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
});

export type CreateTeacherResult =
  | {
      success: true;
    }
  | {
      success: false;
      message: string;
    };

export async function createTeacher(
  input: unknown,
): Promise<CreateTeacherResult> {
  await requireAdmin();

  const parsed = createTeacherSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please provide a valid name and email address.",
    };
  }

  const { name, email } = parsed.data;

  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    return {
      success: false,
      message: "An account with this email already exists.",
    };
  }

  try {
    await auth.api.createUser({
      body: {
        name,
        email,
        role: "TEACHER",
      },
    });

    return {
      success: true,
    };
  } catch {
    return {
      success: false,
      message: "Unable to create the teacher account.",
    };
  }
}