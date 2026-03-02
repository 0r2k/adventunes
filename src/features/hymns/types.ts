import { AudioVariant, SegmentType, ThemeMode } from "@prisma/client";
import { z } from "zod";

export const playbackModeSchema = z.enum(["TEXT", "VOICE_BG", "BG_ONLY"]);
export type PlaybackMode = z.infer<typeof playbackModeSchema>;

export const audioVariantSchema = z.nativeEnum(AudioVariant);
export const segmentTypeSchema = z.nativeEnum(SegmentType);
export const themeModeSchema = z.nativeEnum(ThemeMode);

export const segmentInputSchema = z.object({
  id: z.string().optional(),
  segmentKey: z.string().min(1),
  type: segmentTypeSchema,
  label: z.string().min(1),
  lyrics: z.string().min(1),
  displayOrder: z.number().int().nonnegative(),
});

export const audioInputSchema = z.object({
  id: z.string().optional(),
  variant: audioVariantSchema,
  title: z.string().optional(),
  storagePath: z.string().min(1),
  durationMs: z.number().int().positive().optional(),
  mimeType: z.string().optional(),
  fileSize: z.number().int().positive().optional(),
});

export const timelineInputSchema = z.object({
  id: z.string().optional(),
  audioVariant: audioVariantSchema,
  segmentKey: z.string().min(1),
  startMs: z.number().int().nonnegative(),
  orderIndex: z.number().int().nonnegative(),
});

export const hymnUpsertSchema = z.object({
  id: z.string().optional(),
  number: z.number().int().positive(),
  title: z.string().min(1),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  categorySlug: z.string().min(1),
  tagNames: z.array(z.string()).default([]),
  segments: z.array(segmentInputSchema).min(1),
  audios: z.array(audioInputSchema).default([]),
  timeline: z.array(timelineInputSchema).default([]),
});

export type HymnUpsertInput = z.infer<typeof hymnUpsertSchema>;

export interface HymnListItem {
  id: string;
  number: number;
  title: string;
  categoryName: string;
  tags: string[];
  hasVoiceBg: boolean;
  hasBgOnly: boolean;
}

export interface HymnDetail {
  id: string;
  number: number;
  title: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  tags: Array<{ id: string; name: string; slug: string }>;
  segments: Array<{
    id: string;
    segmentKey: string;
    type: SegmentType;
    label: string;
    lyrics: string;
    displayOrder: number;
  }>;
  audioVariants: Array<{
    id: string;
    variant: AudioVariant;
    title: string | null;
    storagePath: string;
    durationMs: number | null;
  }>;
  timeline: Array<{
    id: string;
    audioVariant: AudioVariant;
    segmentId: string;
    startMs: number;
    orderIndex: number;
  }>;
}

export interface PresentationSlide {
  entryId: string;
  segmentId: string;
  segmentKey: string;
  label: string;
  lyrics: string;
  type: SegmentType;
  startMs?: number;
  audioVariant?: AudioVariant;
}
