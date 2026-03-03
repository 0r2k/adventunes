"use client";

import { AudioVariant, HymnStatus, SegmentType } from "@prisma/client";
import { Plus, Trash2, Upload } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { upsertHymnAction } from "@/features/admin/hymns/actions";
import { formatMsToTimestamp, parseTimestampToMs } from "@/features/hymns/utils/timeline";
import { parseCsvList } from "@/lib/utils";

export interface EditableHymn {
  id: string;
  number: number;
  title: string;
  status: HymnStatus;
  categorySlug: string;
  tagNames: string[];
  segments: Array<{
    segmentKey: string;
    type: SegmentType;
    label: string;
    lyrics: string;
    displayOrder: number;
  }>;
  audios: Array<{
    variant: AudioVariant;
    title: string;
    storagePath: string;
    durationMs?: number;
    mimeType?: string;
    fileSize?: number;
  }>;
  timeline: Array<{
    audioVariant: AudioVariant;
    segmentKey: string;
    startMs: number;
    orderIndex: number;
  }>;
}

interface HymnFormProps {
  categories: Array<{ id: string; name: string; slug: string }>;
  tags: Array<{ id: string; name: string; slug: string }>;
  initialData?: EditableHymn;
}

interface HymnFormValues {
  id?: string;
  number: number;
  title: string;
  status: HymnStatus;
  categorySlug: string;
  tagCsv: string;
  segments: Array<{
    segmentKey: string;
    type: SegmentType;
    label: string;
    lyrics: string;
    displayOrder: number;
  }>;
  audios: Array<{
    variant: AudioVariant;
    title: string;
    storagePath: string;
    durationMs?: number;
    mimeType?: string;
    fileSize?: number;
  }>;
  timeline: Array<{
    audioVariant: AudioVariant;
    segmentKey: string;
    startAt: string;
  }>;
}

export function HymnForm({ categories, tags, initialData }: HymnFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const defaultCategory = initialData?.categorySlug ?? categories[0]?.slug ?? "himno";
  const categoryOptions =
    categories.length > 0
      ? categories.map((item) => ({ value: item.slug, label: item.name }))
      : [{ value: "himno", label: "Himno" }];

  const form = useForm<HymnFormValues>({
    defaultValues: {
      id: initialData?.id,
      number: initialData?.number ?? 1,
      title: initialData?.title ?? "",
      status: initialData?.status ?? HymnStatus.DRAFT,
      categorySlug: defaultCategory,
      tagCsv: initialData?.tagNames?.join(", ") ?? "",
      segments:
        initialData?.segments ??
        [
          {
            segmentKey: "segment-1",
            type: SegmentType.VERSE,
            label: "Segmento 1",
            lyrics: "",
            displayOrder: 0,
          },
        ],
      audios: [
        initialData?.audios?.find((a) => a.variant === AudioVariant.VOICE_BG) ?? {
          variant: AudioVariant.VOICE_BG,
          title: "Voz + fondo",
          storagePath: "",
        },
        initialData?.audios?.find((a) => a.variant === AudioVariant.BG_ONLY) ?? {
          variant: AudioVariant.BG_ONLY,
          title: "Solo fondo",
          storagePath: "",
        },
      ],
      timeline:
        initialData?.timeline?.map((entry) => ({
          audioVariant: entry.audioVariant,
          segmentKey: entry.segmentKey,
          startAt: formatMsToTimestamp(entry.startMs),
        })) ?? [],
    },
  });

  const segmentsArray = useFieldArray({
    control: form.control,
    name: "segments",
  });

  const audiosArray = useFieldArray({
    control: form.control,
    name: "audios",
  });

  const timelineArray = useFieldArray({
    control: form.control,
    name: "timeline",
  });

  const watchedSegments = form.watch("segments");

  const segmentOptions = useMemo(
    () => watchedSegments.map((segment) => ({ value: segment.segmentKey, label: segment.label || segment.segmentKey })),
    [watchedSegments],
  );

  async function handleAudioUpload(index: number, file: File | null) {
    if (!file) {
      return;
    }

    setUploadingIndex(index);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/admin/upload-audio", {
        method: "POST",
        body,
      });

      const payload = (await response.json()) as {
        storagePath?: string;
        mimeType?: string;
        fileSize?: number;
        error?: string;
      };

      if (!response.ok || !payload.storagePath) {
        throw new Error(payload.error ?? "Upload failed");
      }

      form.setValue(`audios.${index}.storagePath`, payload.storagePath, { shouldDirty: true });
      form.setValue(`audios.${index}.mimeType`, payload.mimeType ?? file.type, { shouldDirty: true });
      form.setValue(`audios.${index}.fileSize`, payload.fileSize ?? file.size, { shouldDirty: true });
      setFeedback(`Audio subido: ${file.name}`);
    } catch (error) {
      console.error(error);
      setFeedback("No se pudo subir el audio.");
    } finally {
      setUploadingIndex(null);
    }
  }

  function addTimelineEntry() {
    const fallbackSegmentKey = watchedSegments[0]?.segmentKey ?? "segment-1";
    timelineArray.append({
      audioVariant: AudioVariant.VOICE_BG,
      segmentKey: fallbackSegmentKey,
      startAt: "00:00",
    });
  }

  function markNow(variant: AudioVariant) {
    const audio = document.querySelector<HTMLAudioElement>(`audio[data-variant='${variant}']`);
    const ms = audio ? Math.round(audio.currentTime * 1000) : 0;
    const fallbackSegmentKey = watchedSegments[0]?.segmentKey ?? "segment-1";

    timelineArray.append({
      audioVariant: variant,
      segmentKey: fallbackSegmentKey,
      startAt: formatMsToTimestamp(ms),
    });
  }

  function onSubmit(values: HymnFormValues) {
    startTransition(async () => {
      try {
        const timelineParsed = values.timeline.map((entry) => ({
          audioVariant: entry.audioVariant,
          segmentKey: entry.segmentKey,
          startMs: parseTimestampToMs(entry.startAt),
        }));

        const groupedOrderCounters = new Map<AudioVariant, number>();
        const timelineWithOrder = timelineParsed
          .sort((a, b) => {
            if (a.audioVariant !== b.audioVariant) {
              return a.audioVariant.localeCompare(b.audioVariant);
            }
            return a.startMs - b.startMs;
          })
          .map((entry) => {
            const current = groupedOrderCounters.get(entry.audioVariant) ?? 0;
            groupedOrderCounters.set(entry.audioVariant, current + 1);
            return {
              ...entry,
              orderIndex: current,
            };
          });

        const response = await upsertHymnAction({
          id: values.id,
          number: values.number,
          title: values.title,
          status: values.status,
          categorySlug: values.categorySlug,
          tagNames: parseCsvList(values.tagCsv),
          segments: values.segments.map((segment, index) => ({
            ...segment,
            displayOrder: index,
          })),
          audios: values.audios.filter((audio) => audio.storagePath.trim().length > 0),
          timeline: timelineWithOrder,
        });

        setFeedback(response.message);

        if (response.success && response.hymnId) {
          router.push(`/admin/hymns/${response.hymnId}/edit`);
          router.refresh();
        }
      } catch (error) {
        console.error(error);
        setFeedback("Error validando datos del himno.");
      }
    });
  }

  return (
    <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
      <section className="grid gap-4 rounded-xl border border-stone-800 bg-stone-900/70 p-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="number">Número de himno</Label>
          <Input id="number" type="number" min={1} {...form.register("number", { valueAsNumber: true })} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="title">Título</Label>
          <Input id="title" {...form.register("title", { required: true })} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Estado</Label>
          <Select
            id="status"
            {...form.register("status")}
            options={[
              { value: HymnStatus.DRAFT, label: "Borrador" },
              { value: HymnStatus.PUBLISHED, label: "Publicado" },
              { value: HymnStatus.ARCHIVED, label: "Archivado" },
            ]}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Categoría</Label>
          <Select
            id="category"
            {...form.register("categorySlug")}
            options={categoryOptions}
          />
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="tags">Etiquetas (separadas por coma)</Label>
          <Input id="tags" list="tag-suggestions" placeholder="culto, niños, navidad, JA" {...form.register("tagCsv")} />
          <datalist id="tag-suggestions">
            {tags.map((tag) => (
              <option key={tag.id} value={tag.name} />
            ))}
          </datalist>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-100">Letra del himno</h2>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              segmentsArray.append({
                segmentKey: `segment-${Date.now()}`,
                type: SegmentType.VERSE,
                label: `Bloque ${segmentsArray.fields.length + 1}`,
                lyrics: "",
                displayOrder: segmentsArray.fields.length,
              })
            }
          >
            <Plus className="mr-1 h-4 w-4" />
            Agregar bloque
          </Button>
        </div>

        <div className="grid gap-4">
          {segmentsArray.fields.map((field, index) => (
            <div key={field.id} className="rounded-lg border border-stone-700 bg-stone-950/40 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  Bloque #{index + 1}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 text-red-400 hover:bg-red-950/30 hover:text-red-300"
                  onClick={() => segmentsArray.remove(index)}
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Quitar</span>
                </Button>
              </div>

              <input type="hidden" {...form.register(`segments.${index}.segmentKey`)} />
              <input type="hidden" {...form.register(`segments.${index}.type`)} />
              <input type="hidden" {...form.register(`segments.${index}.label`)} />

              <Textarea
                rows={4}
                placeholder="Escribe la letra aquí..."
                className="resize-none border-stone-800 bg-stone-900 font-serif text-lg leading-relaxed text-stone-200 focus:border-amber-500/50 focus:ring-amber-500/20"
                {...form.register(`segments.${index}.lyrics`)}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <h2 className="text-lg font-semibold text-stone-100">Archivos de audio</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {audiosArray.fields.map((field, index) => {
            const variant = form.getValues(`audios.${index}.variant`);
            const label = variant === AudioVariant.VOICE_BG ? "Voz + fondo (Principal)" : "Solo fondo (Instrumental)";

            return (
              <div key={field.id} className="space-y-3 rounded-lg border border-stone-700 bg-stone-950/40 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-amber-100">{label}</h3>
                  {uploadingIndex === index ? (
                    <span className="text-xs animate-pulse text-amber-400">Subiendo...</span>
                  ) : null}
                </div>

                <input type="hidden" {...form.register(`audios.${index}.variant`)} />
                <input type="hidden" {...form.register(`audios.${index}.title`)} />

                <div className="flex flex-col gap-3">
                  <Input
                    placeholder="https://..."
                    {...form.register(`audios.${index}.storagePath`)}
                    className="h-8 border-stone-800 bg-stone-900 text-xs text-stone-400"
                  />

                  <div className="flex items-center gap-2">
                    <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-stone-600 bg-stone-900/50 px-4 py-3 text-sm text-stone-300 transition-colors hover:border-amber-500/50 hover:bg-stone-800 hover:text-amber-100">
                      <Upload className="h-4 w-4" />
                      {form.watch(`audios.${index}.storagePath`) ? "Cambiar archivo" : "Subir archivo MP3"}
                      <input
                        type="file"
                        accept="audio/mpeg,audio/mp3"
                        className="hidden"
                        onChange={(event) => handleAudioUpload(index, event.target.files?.[0] ?? null)}
                      />
                    </label>
                  </div>
                </div>

                {form.watch(`audios.${index}.storagePath`) ? (
                  <div className="mt-2 rounded bg-stone-900 p-2">
                    <audio
                      data-variant={variant}
                      controls
                      preload="metadata"
                      src={form.watch(`audios.${index}.storagePath`)}
                      className="h-8 w-full"
                    />
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-xs text-stone-400 hover:text-amber-300"
                        onClick={() => markNow(variant)}
                      >
                        ⏱ Marcar tiempo en timeline
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-100">Timeline de diapositivas</h2>
          <Button type="button" variant="outline" onClick={addTimelineEntry}>
            <Plus className="mr-1 h-4 w-4" />
            Agregar marca
          </Button>
        </div>

        <div className="grid gap-2">
          {timelineArray.fields.map((field, index) => (
            <div key={field.id} className="grid gap-2 rounded-md border border-stone-700 bg-stone-950/40 p-2 md:grid-cols-4">
              <Select
                options={[
                  { value: AudioVariant.VOICE_BG, label: "Voz + fondo" },
                  { value: AudioVariant.BG_ONLY, label: "Solo fondo" },
                ]}
                {...form.register(`timeline.${index}.audioVariant`)}
              />
              <Select options={segmentOptions} {...form.register(`timeline.${index}.segmentKey`)} />
              <Input placeholder="mm:ss o hh:mm:ss" {...form.register(`timeline.${index}.startAt`)} />
              <Button type="button" variant="destructive" onClick={() => timelineArray.remove(index)}>
                <Trash2 className="mr-1 h-4 w-4" />
                Quitar
              </Button>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando..." : "Guardar himno"}
        </Button>
        {feedback ? <p className="text-sm text-stone-200">{feedback}</p> : null}
      </div>
    </form>
  );
}
