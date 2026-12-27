import Link from "next/link";
import { StudentPage, studentCard, studentMuted } from "../../components/student-page-ui";
import { PasswordForm } from "./password-form";

export default function AccountSettings() {
  return <StudentPage title="Account Settings" icon="profile">
    <Link href="/student/profile" className="text-sm text-brand-violet">‹ My Profile</Link>
    <section className={studentCard + " space-y-3"}><h3 className="font-bold">Change password</h3><p className={studentMuted}>Use your current password to set a new one.</p><PasswordForm /></section>
    <section className={studentCard + " space-y-2"}><h3 className="font-bold">Privacy information</h3><p className={studentMuted}>Your school manages your student profile. Contact your teacher or school administration for privacy requests.</p></section>
  </StudentPage>;
}
