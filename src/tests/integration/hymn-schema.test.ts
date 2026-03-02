import { AudioVariant, SegmentType } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { hymnUpsertSchema } from "@/features/hymns/types";

describe("hymnUpsertSchema", () => {
  it("accepts valid payload", () => {
    const parsed = hymnUpsertSchema.safeParse({
      number: 1,
      title: "Himno de prueba",
      status: "DRAFT",
      categorySlug: "himno",
      tagNames: ["culto"],
      segments: [
        {
          segmentKey: "verse-1",
          type: SegmentType.VERSE,
          label: "Estrofa 1",
          lyrics: "Texto",
          displayOrder: 0,
        },
      ],
      audios: [
        {
          variant: AudioVariant.VOICE_BG,
          storagePath: "https://example.com/test.mp3",
        },
      ],
      timeline: [
        {
          audioVariant: AudioVariant.VOICE_BG,
          segmentKey: "verse-1",
          startMs: 0,
          orderIndex: 0,
        },
      ],
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects payload without segments", () => {
    const parsed = hymnUpsertSchema.safeParse({
      number: 1,
      title: "Himno de prueba",
      status: "DRAFT",
      categorySlug: "himno",
      tagNames: [],
      segments: [],
      audios: [],
      timeline: [],
    });

    expect(parsed.success).toBe(false);
  });
});
