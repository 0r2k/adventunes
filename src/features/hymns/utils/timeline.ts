import { AudioVariant } from "@prisma/client";

import type { HymnDetail, PlaybackMode, PresentationSlide } from "@/features/hymns/types";

const variantOrder: AudioVariant[] = [AudioVariant.VOICE_BG, AudioVariant.BG_ONLY];

export function parseTimestampToMs(value: string) {
  const clean = value.trim();
  if (!clean) return 0;

  const parts = clean.split(":").map((part) => Number.parseInt(part, 10));
  if (parts.some((part) => Number.isNaN(part) || part < 0)) {
    throw new Error("Invalid timestamp format");
  }

  if (parts.length === 2) {
    const [minutes, seconds] = parts;
    return minutes * 60_000 + seconds * 1000;
  }

  if (parts.length === 3) {
    const [hours, minutes, seconds] = parts;
    return hours * 3_600_000 + minutes * 60_000 + seconds * 1000;
  }

  throw new Error("Timestamp should be mm:ss or hh:mm:ss");
}

export function formatMsToTimestamp(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${String(hours).padStart(2, "0")}:${mm}:${ss}`;
  }

  return `${mm}:${ss}`;
}

function getTimelineVariantByMode(mode: PlaybackMode): AudioVariant | null {
  if (mode === "VOICE_BG") return AudioVariant.VOICE_BG;
  if (mode === "BG_ONLY") return AudioVariant.BG_ONLY;
  return null;
}

export function buildSlides(hymn: HymnDetail, mode: PlaybackMode): PresentationSlide[] {
  const sortedSegments = [...hymn.segments].sort((a, b) => a.displayOrder - b.displayOrder);

  if (mode === "TEXT") {
    const fallbackVariant = variantOrder.find((variant) =>
      hymn.timeline.some((entry) => entry.audioVariant === variant),
    );

    if (fallbackVariant) {
      const timelineSlides = hymn.timeline
        .filter((entry) => entry.audioVariant === fallbackVariant)
        .sort((a, b) => a.startMs - b.startMs)
        .flatMap((entry) => {
          const segment = hymn.segments.find((item) => item.id === entry.segmentId);
          if (!segment) {
            return [];
          }

          return [
            {
              entryId: entry.id,
              segmentId: segment.id,
              segmentKey: segment.segmentKey,
              label: segment.label,
              lyrics: segment.lyrics,
              type: segment.type,
              startMs: entry.startMs,
              audioVariant: fallbackVariant,
            } satisfies PresentationSlide,
          ];
        });

      if (timelineSlides.length > 0) {
        return timelineSlides;
      }
    }

    return sortedSegments.map((segment) => ({
      entryId: segment.id,
      segmentId: segment.id,
      segmentKey: segment.segmentKey,
      label: segment.label,
      lyrics: segment.lyrics,
      type: segment.type,
    }));
  }

  const selectedVariant = getTimelineVariantByMode(mode);
  if (!selectedVariant) {
    return [];
  }

  return hymn.timeline
    .filter((entry) => entry.audioVariant === selectedVariant)
    .sort((a, b) => a.startMs - b.startMs)
    .flatMap((entry) => {
      const segment = hymn.segments.find((item) => item.id === entry.segmentId);
      if (!segment) {
        return [];
      }

      return [
        {
          entryId: entry.id,
          segmentId: segment.id,
          segmentKey: segment.segmentKey,
          label: segment.label,
          lyrics: segment.lyrics,
          type: segment.type,
          startMs: entry.startMs,
          audioVariant: selectedVariant,
        } satisfies PresentationSlide,
      ];
    });
}

export function findActiveSlideIndex(slides: PresentationSlide[], currentTimeMs: number) {
  if (slides.length === 0) {
    return -1;
  }

  let activeIndex = 0;

  for (let index = 0; index < slides.length; index += 1) {
    const start = slides[index]?.startMs;
    if (typeof start !== "number") {
      continue;
    }

    if (currentTimeMs >= start) {
      activeIndex = index;
    } else {
      break;
    }
  }

  return activeIndex;
}

export function ensureTimelineOrder(
  timeline: Array<{ audioVariant: AudioVariant; startMs: number; orderIndex: number }>,
) {
  const grouped = timeline.reduce<Record<AudioVariant, Array<{ startMs: number; orderIndex: number }>>>(
    (acc, entry) => {
      acc[entry.audioVariant] ??= [];
      acc[entry.audioVariant].push({ startMs: entry.startMs, orderIndex: entry.orderIndex });
      return acc;
    },
    {
      [AudioVariant.VOICE_BG]: [],
      [AudioVariant.BG_ONLY]: [],
    },
  );

  for (const variant of Object.values(AudioVariant)) {
    const entries = grouped[variant];
    const sortedByStart = [...entries].sort((a, b) => a.startMs - b.startMs);

    for (let index = 0; index < sortedByStart.length; index += 1) {
      if (sortedByStart[index]?.orderIndex !== index) {
        return false;
      }
    }
  }

  return true;
}
