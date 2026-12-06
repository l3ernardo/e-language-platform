
import { requireRole } from "@/lib/auth-authorization";

export async function requireTeacher() {
  return requireRole("TEACHER");
}
