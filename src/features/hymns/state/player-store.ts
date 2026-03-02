import { ThemeMode } from "@prisma/client";
import { create } from "zustand";

import type { PlaybackMode } from "@/features/hymns/types";

interface PlayerUiState {
  mode: PlaybackMode;
  theme: ThemeMode;
  activeSlideIndex: number;
  setMode: (mode: PlaybackMode) => void;
  setTheme: (theme: ThemeMode) => void;
  setActiveSlideIndex: (index: number) => void;
  reset: () => void;
}

export const usePlayerStore = create<PlayerUiState>((set) => ({
  mode: "TEXT",
  theme: ThemeMode.CLEAN,
  activeSlideIndex: 0,
  setMode: (mode) => set({ mode, activeSlideIndex: 0 }),
  setTheme: (theme) => set({ theme }),
  setActiveSlideIndex: (activeSlideIndex) => set({ activeSlideIndex }),
  reset: () => set({ mode: "TEXT", theme: ThemeMode.CLEAN, activeSlideIndex: 0 }),
}));
