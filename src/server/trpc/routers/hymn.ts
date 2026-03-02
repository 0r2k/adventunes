import { z } from "zod";

import { listAdminHymns } from "@/features/hymns/server/repository";
import { createTRPCRouter, adminProcedure, publicProcedure } from "@/server/trpc/trpc";

export const hymnRouter = createTRPCRouter({
  health: publicProcedure.query(() => ({ ok: true, timestamp: new Date().toISOString() })),
  adminSearch: adminProcedure
    .input(
      z.object({
        query: z.string().optional(),
      }),
    )
    .query(async ({ input }) => {
      const hymns = await listAdminHymns(input.query);
      return hymns.map((hymn) => ({
        id: hymn.id,
        number: hymn.number,
        title: hymn.title,
        status: hymn.status,
        category: hymn.category.name,
        segmentCount: hymn._count.segments,
        timelineCount: hymn._count.timeline,
      }));
    }),
});
