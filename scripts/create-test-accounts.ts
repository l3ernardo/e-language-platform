import "dotenv/config";

import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";

const teacherEmail = "teacher@gmail.com";
const studentEmail = "student@gmail.com";

const teacherPassword = "123456789123!";
const studentPassword = "123456789123!";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (
    [teacherPassword, studentPassword].some(
      (password) => password.length < 12 || password.length > 128
    )
  ) {
    throw new Error("Passwords must be 12–128 characters.");
  }

  const existing = await prisma.user.findMany({
    where: { email: { in: [teacherEmail, studentEmail] } },
    select: { email: true },
  });

  if (existing.length) {
    throw new Error(
      `Account already exists: ${existing.map((u) => u.email).join(", ")}`
    );
  }

  const teacher = await auth.api.createUser({
    body: {
      name: "Test Teacher",
      email: teacherEmail,
      password: teacherPassword,
      role: "TEACHER",
    },
  });

  const student = await auth.api.createUser({
    body: {
      name: "Test Student",
      email: studentEmail,
      password: studentPassword,
      role: "STUDENT",
    },
  });

  await prisma.student.create({
    data: {
      name: "Test Student",
      email: studentEmail,
      userId: student.user.id,
      teacherId: teacher.user.id,
      status: "ACTIVE",
    },
  });

  console.log("Teacher and student accounts created successfully.");
  console.log(`Teacher: ${teacherEmail}`);
  console.log(`Student: ${studentEmail}`);
}

main()
  .catch((error: unknown) => {
    console.error("Account creation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });