import { NextResponse } from "next/server";
import { createStudentSchema } from "@/lib/validations/student.schema";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const result = createStudentSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: result.error.issues,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        message: "Student data validated successfully",
        data: result.data,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}