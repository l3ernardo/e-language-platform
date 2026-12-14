import { createStudentSchema } from "../src/lib/validations/student.schema";

const validStudent = {
  name: "John Smith",
  email: "john@example.com",
  age: 15,
};

const invalidStudent = {
  name: "J",
  email: "invalid-email",
  age: -5,
};

console.log("Valid student:");

const validResult = createStudentSchema.safeParse(validStudent);
console.log(validResult);

console.log("Invalid student:");

const invalidResult = createStudentSchema.safeParse(invalidStudent);
console.log(invalidResult);

if (!invalidResult.success) {
  console.log(
    JSON.stringify(
      invalidResult.error.issues,
      null,
      2
    )
  );
}