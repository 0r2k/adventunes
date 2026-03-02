import { auth, currentUser } from "@clerk/nextjs/server";
import { cache } from "react";

import { serverEnv } from "@/lib/env/server";

const adminEmails = (serverEnv.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

const adminIds = (serverEnv.ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

export const requireUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }
  return userId;
});

export const isAdmin = cache(async () => {
  const { userId } = await auth();
  if (!userId) {
    return false;
  }

  if (adminIds.includes(userId)) {
    return true;
  }

  const user = await currentUser();
  const email = user?.emailAddresses[0]?.emailAddress?.toLowerCase();

  return email ? adminEmails.includes(email) : false;
});

export async function requireAdmin() {
  const allowed = await isAdmin();
  if (!allowed) {
    throw new Error("Forbidden");
  }
}
