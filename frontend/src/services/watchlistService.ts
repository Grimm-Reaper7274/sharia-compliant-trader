import { mockWatchlist } from "@/mock/mockData";
import { readStorageValue, writeStorageValue } from "@/lib/storage";
import type { WatchlistItem } from "@/types/app";

const STORAGE_KEY = "sct-watchlist";

export function loadWatchlist() {
  return readStorageValue<WatchlistItem[]>(STORAGE_KEY) ?? mockWatchlist;
}

export function saveWatchlist(items: WatchlistItem[]) {
  writeStorageValue(STORAGE_KEY, items);
}

export function upsertWatchlistItem(item: WatchlistItem) {
  const current = loadWatchlist();
  const next = current.some((entry) => entry.id === item.id || entry.symbol === item.symbol)
    ? current.map((entry) => (entry.symbol === item.symbol ? item : entry))
    : [item, ...current];

  saveWatchlist(next);
  return next;
}

export function removeWatchlistItem(id: string) {
  const next = loadWatchlist().filter((item) => item.id !== id);
  saveWatchlist(next);
  return next;
}
