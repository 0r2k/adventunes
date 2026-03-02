"use client";

import { AudioVariant, ThemeMode } from "@prisma/client";
import { ArrowLeft, ArrowRight, Music2, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { backgroundAssets } from "@/config/backgrounds";
import type { HymnDetail, PlaybackMode } from "@/features/hymns/types";
import { usePlayerStore } from "@/features/hymns/state/player-store";
import { warmAudioCache } from "@/features/pwa/audio-cache";
import { buildSlides, findActiveSlideIndex, formatMsToTimestamp } from "@/features/hymns/utils/timeline";
import { cn } from "@/lib/utils";

const modeLabels: Record<PlaybackMode, string> = {
  TEXT: "Solo texto",
  VOICE_BG: "Voz + fondo",
  BG_ONLY: "Solo fondo",
};

function getVariantByMode(mode: PlaybackMode) {
  if (mode === "VOICE_BG") return AudioVariant.VOICE_BG;
  if (mode === "BG_ONLY") return AudioVariant.BG_ONLY;
  return null;
}

export function HymnPlayer({ hymn }: { hymn: HymnDetail }) {
  const { mode, theme, activeSlideIndex, setMode, setTheme, setActiveSlideIndex } = usePlayerStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const slides = useMemo(() => buildSlides(hymn, mode), [hymn, mode]);

  const selectedVariant = getVariantByMode(mode);

  const activeAudio = useMemo(() => {
    if (!selectedVariant) {
      return null;
    }

    return hymn.audioVariants.find((audio) => audio.variant === selectedVariant) ?? null;
  }, [hymn.audioVariants, selectedVariant]);

  const activeAudioUrl = activeAudio ? `/api/audio/${activeAudio.id}` : null;

  useEffect(() => {
    if (!activeAudioUrl) {
      return;
    }

    warmAudioCache(activeAudioUrl).catch((error) => {
      console.warn("Audio cache warmup failed", error);
    });
  }, [activeAudioUrl]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (mode !== "TEXT") {
        return;
      }

      if (event.key === "ArrowRight") {
        setActiveSlideIndex(Math.min(slides.length - 1, activeSlideIndex + 1));
      }

      if (event.key === "ArrowLeft") {
        setActiveSlideIndex(Math.max(0, activeSlideIndex - 1));
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeSlideIndex, mode, setActiveSlideIndex, slides.length]);

  const activeSlide = slides[activeSlideIndex];

  const hasAutoMode = mode !== "TEXT";
  const canAutoPlay = hasAutoMode && activeAudio && slides.length > 0;
  const slideBackgroundStyle = useMemo(() => {
    if (theme === ThemeMode.CLEAN) {
      return {
        backgroundImage: `linear-gradient(to bottom right, rgba(250,250,249,0.94), rgba(245,245,244,0.9)), url(${backgroundAssets.slideClean})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      };
    }

    return {
      backgroundImage: `radial-gradient(circle at top, rgba(99,33,18,0.9), rgba(31,11,8,0.95) 55%, rgba(5,4,4,0.95)), url(${backgroundAssets.slideClassic})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }, [theme]);

  function togglePlayPause() {
    const element = audioRef.current;
    if (!element) {
      return;
    }

    if (element.paused) {
      element
        .play()
        .then(() => {
          setIsPlaying(true);
          setAudioError(null);
        })
        .catch(() => {
          setAudioError("No se pudo reproducir el audio. Verifica conexión o caché.");
        });
    } else {
      element.pause();
      setIsPlaying(false);
    }
  }

  function goNext() {
    setActiveSlideIndex(Math.min(slides.length - 1, activeSlideIndex + 1));
  }

  function goPrev() {
    setActiveSlideIndex(Math.max(0, activeSlideIndex - 1));
  }

  return (
    <div className="grid gap-4">
      <section className="rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(modeLabels) as PlaybackMode[]).map((item) => {
              const disabled =
                item !== "TEXT" &&
                !hymn.audioVariants.some((audio) => audio.variant === getVariantByMode(item));

              return (
                <Button
                  key={item}
                  variant={mode === item ? "default" : "outline"}
                  size="sm"
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setMode(item);
                    setAudioError(null);
                  }}
                >
                  {modeLabels[item]}
                </Button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant={theme === ThemeMode.CLEAN ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme(ThemeMode.CLEAN)}
            >
              Tema limpio
            </Button>
            <Button
              type="button"
              variant={theme === ThemeMode.CLASSIC ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme(ThemeMode.CLASSIC)}
            >
              Tema clásico
            </Button>
          </div>
        </div>

        {canAutoPlay && activeAudio ? (
          <div className="mt-3 rounded-lg border border-stone-700 bg-stone-950/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-stone-300">
                Audio activo: <span className="font-medium text-stone-100">{activeAudio.title ?? modeLabels[mode]}</span>
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={togglePlayPause}>
                {isPlaying ? <Pause className="mr-1 h-4 w-4" /> : <Play className="mr-1 h-4 w-4" />}
                {isPlaying ? "Pausar" : "Reproducir"}
              </Button>
            </div>
            <audio
              ref={audioRef}
              className="mt-2 w-full"
              src={activeAudioUrl ?? undefined}
              preload="auto"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onError={() => setAudioError("No se pudo cargar audio; usando modo texto como respaldo.")}
              onTimeUpdate={(event) => {
                const current = event.currentTarget.currentTime * 1000;
                const nextIndex = findActiveSlideIndex(slides, current);
                setActiveSlideIndex(Math.max(0, nextIndex));
              }}
            />
          </div>
        ) : hasAutoMode ? (
          <p className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            Este himno no tiene audio/timeline para este modo. Usa solo texto o agrega archivos desde admin.
          </p>
        ) : null}

        {audioError ? <p className="mt-3 text-sm text-red-300">{audioError}</p> : null}
      </section>

      <section
        className={cn(
          "relative min-h-[380px] overflow-hidden rounded-2xl border p-6 shadow-2xl bg-stone-900",
          theme === ThemeMode.CLEAN
            ? "border-stone-200 text-stone-900"
            : "border-amber-500/20 text-amber-50",
        )}
        style={slideBackgroundStyle}
      >
        <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,transparent_95%,rgba(245,158,11,0.2)_95%),linear-gradient(to_bottom,transparent_95%,rgba(245,158,11,0.2)_95%)] [background-size:48px_48px]" />

        <div className="relative z-10 mx-auto flex h-full max-w-4xl flex-col items-center justify-center gap-6 text-center">
          <Badge variant={theme === ThemeMode.CLEAN ? "secondary" : "default"}>{activeSlide?.label ?? "Sin diapositiva"}</Badge>
          <h1
            className={cn(
              "whitespace-pre-line text-balance text-3xl leading-tight sm:text-5xl",
              theme === ThemeMode.CLEAN ? "font-serif" : "font-bold tracking-wide",
            )}
          >
            {activeSlide?.lyrics ?? "Configura segmentos para este himno desde el panel de administración."}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
            <span>
              Diapositiva {Math.max(activeSlideIndex + 1, 1)} de {Math.max(slides.length, 1)}
            </span>
            {typeof activeSlide?.startMs === "number" ? <span>Inicio {formatMsToTimestamp(activeSlide.startMs)}</span> : null}
          </div>
        </div>
      </section>

      <section className="flex items-center justify-between gap-2 rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <Button type="button" variant="outline" onClick={goPrev} disabled={activeSlideIndex <= 0 || slides.length === 0}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Atrás
        </Button>
        <div className="text-sm text-stone-300">
          {mode === "TEXT" ? "Control manual por clic o teclado" : "Sincronización automática según audio"}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={goNext}
          disabled={mode !== "TEXT" || activeSlideIndex >= slides.length - 1 || slides.length === 0}
        >
          Adelante
          <ArrowRight className="ml-1 h-4 w-4" />
        </Button>
      </section>

      <section className="rounded-xl border border-stone-800 bg-stone-900/70 p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-300">
          <Music2 className="h-4 w-4 text-amber-300" />
          Secuencia de diapositivas
        </h2>
        <ol className="grid gap-2 md:grid-cols-2">
          {slides.map((slide, index) => (
            <li
              key={slide.entryId}
              className={cn(
                "rounded-md border px-3 py-2 text-sm",
                index === activeSlideIndex
                  ? "border-amber-400 bg-amber-500/10 text-amber-100"
                  : "border-stone-700 bg-stone-950/40 text-stone-300",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span>{slide.label}</span>
                {typeof slide.startMs === "number" ? <span>{formatMsToTimestamp(slide.startMs)}</span> : null}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
