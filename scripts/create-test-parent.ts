
import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { Writable } from "node:stream";
import { z } from "zod";

import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";

const emailSchema = z.email();

async function readPassword(prompt: string): Promise<string> {
  if (!stdin.isTTY || !stdout.isTTY) {
    throw new Error("An interactive terminal is required.");
  }

  const mutedOutput = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  });

  stdout.write(prompt);

  const hidden = createInterface({
    input: stdin,
    output: mutedOutput,
    terminal: true,
  });

  try {
    return await hidden.question("");
  } finally {
    hidden.close();
    stdout.write("\n");
  }
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("This test utility cannot run in production.");
  }

  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const rl = createInterface({
    input: stdin,
    output: stdout,
  });

  let name: string;
  let email: string;
  let selectedStudentId: string;

  try {
    console.log("\nCreate a test parent account");
    console.log("--------------------------------");

    const confirmation = await rl.question(
      "This will create a PARENT account and link it to a student. Type CREATE: ",
    );

    if (confirmation !== "CREATE") {
      console.log("Operation cancelled.");
      return;
    }

    name = (await rl.question("Parent name: ")).trim();

    email = emailSchema.parse(
      (await rl.question("Parent email: ")).trim().toLowerCase(),
    );

    const students = await prisma.student.findMany({
      where: {
        status: "ACTIVE",
        teacher: {
          role: "TEACHER",
        },
      },
      select: {
        id: true,
        name: true,
        preferredName: true,
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    if (students.length === 0) {
      throw new Error(
        "No active students with an assigned teacher were found.",
      );
    }

    console.log("\nAvailable students:");

    students.forEach((student, index) => {
      const displayName = student.preferredName
        ? `${student.name} (${student.preferredName})`
        : student.name;

      console.log(
        `${index + 1}. ${displayName} — Teacher: ${student.teacher?.name}`,
      );
    });

    const selection = Number(
      await rl.question("\nSelect a student number: "),
    );

    if (
      !Number.isInteger(selection) ||
      selection < 1 ||
      selection > students.length
    ) {
      throw new Error("Invalid student selection.");
    }

    selectedStudentId = students[selection - 1].id;
  } finally {
    rl.close();
  }

  if (!name) {
    throw new Error("Parent name is required.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      role: true,
    },
  });

  if (existingUser) {
    throw new Error(
      existingUser.role === "PARENT"
        ? "A parent account with this email already exists. Use another email for this test."
        : "An account with this email already exists with a different role.",
    );
  }

  const password = await readPassword("Password: ");
  const passwordConfirmation = await readPassword("Confirm password: ");

  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must contain between 12 and 128 characters.");
  }

  if (password !== passwordConfirmation) {
    throw new Error("Passwords do not match.");
  }

  // Use Better Auth so the password is securely hashed by the auth system.
  await auth.api.createUser({
    body: {
      name,
      email,
      password,
      role: "PARENT",
    },
  });

  const parent = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      role: true,
    },
  });

  if (!parent || parent.role !== "PARENT") {
    throw new Error(
      "The parent account was not found with the expected PARENT role.",
    );
  }

  const student = await prisma.student.findUnique({
    where: { id: selectedStudentId },
    select: {
      id: true,
      name: true,
      teacherId: true,
      teacher: {
        select: {
          id: true,
          role: true,
        },
      },
    },
  });

  if (
    !student ||
    !student.teacherId ||
    student.teacher?.role !== "TEACHER"
  ) {
    throw new Error(
      "The selected student no longer has a valid assigned teacher. No relationship was created.",
    );
  }

  await prisma.guardianStudent.create({
    data: {
      guardianUserId: parent.id,
      studentId: student.id,
      createdByTeacherId: student.teacherId,
      status: "ACTIVE",
    },
  });

  console.log("\nTest parent created successfully.");
  console.log(`Parent email: ${email}`);
  console.log(`Parent role: ${parent.role}`);
  console.log(`Linked student: ${student.name}`);
  console.log("\nYou can now sign in using the parent email and password.");
}

main()
  .catch((error: unknown) => {
    console.error("\nTest parent creation failed.");

    if (error instanceof Error) {
      console.error("Error:", error.message);
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
