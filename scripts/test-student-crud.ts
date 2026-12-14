
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Starting Student CRUD tests...\n");

  // CREATE
  const student = await prisma.student.create({
    data: {
      name: "John Smith",
    },
  });

  console.log("1. CREATE:", student);

  // READ — find by ID
  const foundStudent = await prisma.student.findUnique({
    where: {
      id: student.id,
    },
  });

  console.log("\n2. READ:", foundStudent);

  // UPDATE
  const updatedStudent = await prisma.student.update({
    where: {
      id: student.id,
    },
    data: {
      name: "John Smith Updated",
    },
  });

  console.log("\n3. UPDATE:", updatedStudent);

  // DELETE
  const deletedStudent = await prisma.student.delete({
    where: {
      id: student.id,
    },
  });

  console.log("\n4. DELETE:", deletedStudent);

  console.log("\nAll CRUD operations completed successfully!");
}

main()
  .catch((error) => {
    console.error("CRUD test failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
