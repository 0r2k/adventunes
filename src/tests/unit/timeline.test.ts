import { AudioVariant, SegmentType } from "@prisma/client";
import { describe, expect, it } from "vitest";

import { buildSlides, ensureTimelineOrder, findActiveSlideIndex, formatMsToTimestamp, parseTimestampToMs } from "@/features/hymns/utils/timeline";
import type { HymnDetail } from "@/features/hymns/types";

const hymnFixture: HymnDetail = {
  id: "h1",
  number: 1,
  title: "Cantad alegres al Señor",
  category: { id: "c1", name: "Himno", slug: "himno" },
  tags: [],
  segments: [
    { id: "s1", segmentKey: "verse-1", type: SegmentType.VERSE, label: "Estrofa 1", lyrics: "A", displayOrder: 0 },
    { id: "s2", segmentKey: "chorus", type: SegmentType.CHORUS, label: "Coro", lyrics: "B", displayOrder: 1 },
    { id: "s3", segmentKey: "verse-2", type: SegmentType.VERSE, label: "Estrofa 2", lyrics: "C", displayOrder: 2 },
  ],
  audioVariants: [
    { id: "a1", variant: AudioVariant.VOICE_BG, title: null, storagePath: "x", durationMs: 120000 },
  ],
  timeline: [
    { id: "t1", audioVariant: AudioVariant.VOICE_BG, segmentId: "s1", startMs: 0, orderIndex: 0 },
    { id: "t2", audioVariant: AudioVariant.VOICE_BG, segmentId: "s2", startMs: 40_000, orderIndex: 1 },
    { id: "t3", audioVariant: AudioVariant.VOICE_BG, segmentId: "s3", startMs: 70_000, orderIndex: 2 },
    { id: "t4", audioVariant: AudioVariant.VOICE_BG, segmentId: "s2", startMs: 95_000, orderIndex: 3 },
  ],
};

describe("timeline helpers", () => {
  it("parses timestamps", () => {
    expect(parseTimestampToMs("00:40")).toBe(40_000);
    expect(parseTimestampToMs("01:02:03")).toBe(3_723_000);
    expect(formatMsToTimestamp(95_000)).toBe("01:35");
  });

  it("builds slides in text mode preserving chorus reuses", () => {
    const slides = buildSlides(hymnFixture, "TEXT");
    expect(slides).toHaveLength(4);
    expect(slides[1]?.segmentKey).toBe("chorus");
    expect(slides[3]?.segmentKey).toBe("chorus");
  });

  it("finds active slide by current time", () => {
    const slides = buildSlides(hymnFixture, "VOICE_BG");
    expect(findActiveSlideIndex(slides, 0)).toBe(0);
    expect(findActiveSlideIndex(slides, 45_000)).toBe(1);
    expect(findActiveSlideIndex(slides, 96_000)).toBe(3);
  });

  it("validates timeline order", () => {
    expect(
      ensureTimelineOrder([
        { audioVariant: AudioVariant.VOICE_BG, startMs: 0, orderIndex: 0 },
        { audioVariant: AudioVariant.VOICE_BG, startMs: 40_000, orderIndex: 1 },
        { audioVariant: AudioVariant.BG_ONLY, startMs: 0, orderIndex: 0 },
      ]),
    ).toBe(true);

    expect(
      ensureTimelineOrder([
        { audioVariant: AudioVariant.VOICE_BG, startMs: 0, orderIndex: 1 },
        { audioVariant: AudioVariant.VOICE_BG, startMs: 40_000, orderIndex: 0 },
      ]),
    ).toBe(false);
  });
});
