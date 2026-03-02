"use client";

import { get, set } from "idb-keyval";

interface AudioCacheEntry {
  url: string;
  lastAccess: number;
}

const INDEX_KEY = "hymn-audio-cache-index";
const MAX_ENTRIES = 20;

async function readIndex() {
  const existing = await get<AudioCacheEntry[] | undefined>(INDEX_KEY);
  return existing ?? [];
}

async function writeIndex(entries: AudioCacheEntry[]) {
  await set(INDEX_KEY, entries);
}

export async function trackAudioAccess(url: string) {
  const entries = await readIndex();
  const filtered = entries.filter((entry) => entry.url !== url);
  filtered.push({ url, lastAccess: Date.now() });

  filtered.sort((a, b) => b.lastAccess - a.lastAccess);

  const keep = filtered.slice(0, MAX_ENTRIES);
  await writeIndex(keep);

  const dropped = filtered.slice(MAX_ENTRIES);
  if (!("caches" in window)) {
    return;
  }

  const cache = await caches.open("hymn-audio-v1");
  await Promise.all(dropped.map((entry) => cache.delete(entry.url)));
}

export async function warmAudioCache(url: string) {
  if (typeof window === "undefined" || !("caches" in window)) {
    return;
  }

  const cache = await caches.open("hymn-audio-v1");
  const existing = await cache.match(url);

  if (!existing) {
    const response = await fetch(url, { cache: "force-cache" });
    if (response.ok || response.type === "opaque") {
      await cache.put(url, response.clone());
    }
  }

  await trackAudioAccess(url);
}
