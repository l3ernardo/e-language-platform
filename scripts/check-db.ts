import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const result = await prisma.$queryRaw<
    Array<{ result: number }>
  >`SELECT 1 AS result`;

  console.log("PostgreSQL connection successful!");
  console.log("Query result:", result);
}

main()
  .catch((error) => {
    console.error("PostgreSQL connection failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });