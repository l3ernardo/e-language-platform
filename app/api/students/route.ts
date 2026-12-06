
import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth-authorization";
import { createStudentSchema } from "@/lib/validations/student.schema";
import { prisma } from "@/lib/prisma";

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

  const result = createStudentSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      { error: "Validation failed" },
      { status: 400 },
    );
  }

  try {
    const student = await prisma.student.create({
      data: {
        name: result.data.name,
        email: result.data.email || null,
        phone: result.data.phone || null,
        teacherId: user.id,
        status: "ACTIVE",
      },
      select: studentSelect,
    });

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
