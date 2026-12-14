
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { prisma } from "./prisma";

const ac = createAccessControl({
  user: ["create", "list", "get", "set-role", "ban"],
  session: ["list", "revoke"],
} as const);

// Administrative mutations will be performed through
// explicitly authorized application-owned services.
const restrictedRole = ac.newRole({
  user: [],
  session: [],
});

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },

  plugins: [
    admin({
      defaultRole: "STUDENT",
      adminRoles: ["ADMIN"],
      ac,
      roles: {
        ADMIN: restrictedRole,
        TEACHER: restrictedRole,
        STUDENT: restrictedRole,
        PARENT: restrictedRole,
      },
    }),
  ],
});
