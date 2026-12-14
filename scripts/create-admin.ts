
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
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const existingAdmin = await prisma.user.findFirst({
    where: {
      role: "ADMIN",
    },
    select: {
      id: true,
    },
  });

  if (existingAdmin) {
    throw new Error(
      "An administrator already exists. Bootstrap aborted.",
    );
  }

  const rl = createInterface({
    input: stdin,
    output: stdout,
  });

  let name: string;
  let email: string;

  try {
    const confirmation = await rl.question(
      "Create an administrator in the configured database? Type CREATE: ",
    );

    if (confirmation !== "CREATE") {
      console.log("Bootstrap cancelled.");
      return;
    }

    name = (await rl.question("Administrator name: ")).trim();

    email = emailSchema.parse(
      (await rl.question("Administrator email: "))
        .trim()
        .toLowerCase(),
    );
  } finally {
    rl.close();
  }

  if (!name) {
    throw new Error("Administrator name is required.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new Error(
      "An account with this email already exists.",
    );
  }

  const password = await readPassword("Password: ");
  const confirmation = await readPassword("Confirm password: ");

  if (password.length < 12 || password.length > 128) {
    throw new Error(
      "Password must contain between 12 and 128 characters.",
    );
  }

  if (password !== confirmation) {
    throw new Error("Passwords do not match.");
  }

  await auth.api.createUser({
    body: {
      name,
      email,
      password,
      role: "ADMIN",
    },
  });

  console.log("Administrator created successfully.");
}

main()
  .catch((error: unknown) => {
    console.error("Administrator bootstrap failed.");

    if (error instanceof Error) {
      console.error("Error type:", error.name);
      console.error("Error message:", error.message);
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });