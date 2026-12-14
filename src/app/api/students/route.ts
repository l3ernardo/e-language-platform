
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth-authorization";
import { createStudentSchema } from "@/lib/validations/student.schema";
import { prisma } from "@/lib/prisma";

import {
  createStudent,
} from "@/lib/students/student-management";

const studentSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  createdAt: true,
} as const;

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
  }

  if (user.role !== "TEACHER") {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403 },
    );
  }

  try {
    const students = await prisma.student.findMany({
      where: {
        teacherId: user.id,
      },
      select: studentSelect,
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json({ students });
  } catch {
    return NextResponse.json(
      { error: "Unable to retrieve students" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 },
    );
  }

  if (user.role !== "TEACHER") {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const parsed = createStudentSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed" },
      { status: 400 },
    );
  }

  try {
    const result = await createStudent(parsed.data);

    if (!result.success) {
      return NextResponse.json(
        { error: "Unable to register student" },
        { status: 500 },
      );
    }

    const student = {
      id: result.student.id,
      name: result.student.name,
      email: result.student.email,
      phone: result.student.phone,
      status: result.student.status,
      createdAt: result.student.createdAt,
    };

    return NextResponse.json(
      { student },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to register student" },
      { status: 500 },
    );
  }
}
