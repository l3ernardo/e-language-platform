
"use server";

import { redirect } from "next/navigation";
import { activateAccount } from "@/lib/invitations/activation-service";

export type ActivationState = {
  message: string;
};

export async function activateAccountAction(
  _previousState: ActivationState,
  formData: FormData,
): Promise<ActivationState> {
  const password = formData.get("password");
  const confirmation = formData.get("confirmation");

  if (password !== confirmation) {
    return {
      message: "Passwords do not match.",
    };
  }

  const result = await activateAccount({
    token: formData.get("token"),
    password,
  });

  if (!result.success) {
    return {
      message:
        "Unable to activate account. The invitation may be invalid, expired or already used.",
    };
  }

  redirect("/sign-in");
}
