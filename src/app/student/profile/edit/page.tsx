import Link from "next/link";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { StudentPage, studentCard, studentMuted } from "../../components/student-page-ui";
import { ProfileForm } from "./profile-form";

export default async function EditProfile({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const { student } = await requireStudentWorkspaceAccess();
  const { section } = await searchParams;
  const learning = section === "learning";
  return <StudentPage title={learning ? "My Learning Profile" : "Personal Information"} icon="profile">
    <Link href="/student/profile" className="text-sm text-brand-violet">‹ My Profile</Link>
    <div className={studentCard + " space-y-4"}>
      {!learning && <div className={studentMuted}>
        <p>Full name: {student.name}</p><p>Email: {student.email || "Not provided"}</p>
        <p>Contact your teacher to request identity or email changes.</p>
      </div>}
      <ProfileForm section={learning ? "learning" : "personal"} values={{
        preferredName: student.preferredName ?? "", phone: student.phone ?? "", timeZone: student.timeZone ?? "", learningGoals: student.learningGoals ?? "", learningInterests: student.learningInterests ?? "", previousLearningExperience: student.previousLearningExperience ?? ""
      }} />
    </div>
  </StudentPage>;
}
