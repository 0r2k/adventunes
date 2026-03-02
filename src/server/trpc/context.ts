import { auth } from "@clerk/nextjs/server";

import { isAdmin } from "@/lib/auth/admin";
import { prisma } from "@/lib/prisma";

export async function createTRPCContext() {
  const { userId } = await auth();
  const admin = await isAdmin();

  return {
    prisma,
    userId,
    isAdmin: admin,
  };
}

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;
