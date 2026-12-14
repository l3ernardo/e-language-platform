
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createTeacher } from "@/lib/admin/user-provisioning";

import { manageAccount } from "@/lib/admin/account-management";

export type CreateTeacherState = {
  message: string;
};

import { generateTeacherInvitation } from "@/lib/invitations/invitation-service";
import { changeUserRole } from "@/lib/admin/role-management";

export async function createTeacherAction(
  _previousState: CreateTeacherState,
  formData: FormData,
): Promise<CreateTeacherState> {
  const result = await createTeacher({
    name: formData.get("name"),
    email: formData.get("email"),
  });

  if (!result.success) {
    return {
      message: result.message,
    };
  }

  revalidatePath("/admin/users");

  redirect("/admin/users");
}

export type InvitationState = {
  url: string;
  message: string;
};

export async function generateInvitationAction(
  _previousState: InvitationState,
  formData: FormData,
): Promise<InvitationState> {
  const userId = formData.get("userId");

  if (typeof userId !== "string" || !userId) {
    return {
      url: "",
      message: "Invalid account.",
    };
  }

  try {
    const invitation =
      await generateTeacherInvitation(userId);

    revalidatePath("/admin/users");

    return {
      url: invitation.url,
      message: "Invitation generated. Valid for 24 hours.",
    };
  } catch (error: unknown) {
    console.error(
      "[Invitation] Generation failed:",
      error instanceof Error
        ? error.name
        : "Unknown error",
    );

    return {
      url: "",
      message: "Unable to generate invitation.",
    };
  }
}


export type AccountManagementState = {
  success: boolean;
  message: string;
};

export async function manageAccountAction(
  _previousState: AccountManagementState,
  formData: FormData,
): Promise<AccountManagementState> {
  const result = await manageAccount({
    userId: formData.get("userId"),
    operation: formData.get("operation"),
  });

  if (result.success) {
    revalidatePath("/admin/users");
  }

  return result;
}


export type RoleManagementState = {
  success: boolean;
  message: string;
};

export async function changeRoleAction(
  _previousState: RoleManagementState,
  formData: FormData,
): Promise<RoleManagementState> {
  const result = await changeUserRole({
    userId: formData.get("userId"),
    role: formData.get("role"),
  });

  if (result.success) {
    revalidatePath("/admin/users");
  }

  return result;
}
