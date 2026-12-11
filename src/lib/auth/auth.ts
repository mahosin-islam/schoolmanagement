import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { prisma } from "@/lib/db/prisma";
import {
  sendPasswordResetEmailMessage,
  sendVerificationEmailMessage,
} from "@/lib/email";
import { ac, DEFAULT_PUBLIC_ROLE, isUserRole, roles } from "./roles";

const SEVEN_DAYS_IN_SECONDS = 60 * 60 * 24 * 7;
const ONE_DAY_IN_SECONDS = 60 * 60 * 24;
const ONE_HOUR_IN_SECONDS = 60 * 60;

export const auth = betterAuth({
  appName: "School Management",
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    autoSignIn: false,
    resetPasswordTokenExpiresIn: ONE_HOUR_IN_SECONDS,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, url }) {
      await sendPasswordResetEmailMessage({
        to: user.email,
        name: user.name,
        url,
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    async sendVerificationEmail({ user, url }) {
      await sendVerificationEmailMessage({
        to: user.email,
        name: user.name,
        url,
      });
    },
  },
  session: {
    expiresIn: SEVEN_DAYS_IN_SECONDS,
    updateAge: ONE_DAY_IN_SECONDS,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: DEFAULT_PUBLIC_ROLE,
        input: false,
        returned: true,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-up/email") {
        return;
      }

      const rawEmail =
        ctx.body &&
        typeof ctx.body === "object" &&
        "email" in ctx.body &&
        typeof ctx.body.email === "string"
          ? ctx.body.email.trim().toLowerCase()
          : "";

      if (!rawEmail) {
        return;
      }

      const existingUser = await prisma.user.findUnique({
        where: { email: rawEmail },
        select: { id: true, emailVerified: true },
      });

      if (!existingUser) {
        return;
      }

      if (existingUser.emailVerified) {
        throw new APIError("UNPROCESSABLE_ENTITY", {
          message:
            "This email is already registered. Please sign in instead.",
          code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL",
        });
      }

      throw new APIError("UNPROCESSABLE_ENTITY", {
        message:
          "This email is already registered but not verified yet. Please verify your inbox or resend the verification email.",
        code: "EMAIL_ALREADY_REGISTERED_UNVERIFIED",
      });
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const assignedRole = isUserRole(user.role)
            ? user.role
            : DEFAULT_PUBLIC_ROLE;

          return {
            data: {
              ...user,
              role: assignedRole,
            },
          };
        },
      },
      update: {
        before: async (user) => {
          if (user.role !== undefined && !isUserRole(user.role)) {
            throw new Error("Invalid user role.");
          }

          return {
            data: user,
          };
        },
      },
    },
  },
  plugins: [
    admin({
      ac,
      roles,
      defaultRole: DEFAULT_PUBLIC_ROLE,
      adminRoles: ["ADMIN"],
    }),
    // Must remain the last plugin so Server Actions can persist auth cookies.
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = typeof auth.$Infer.Session.user;
