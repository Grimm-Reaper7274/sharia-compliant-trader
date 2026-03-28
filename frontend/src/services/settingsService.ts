import { defaultSettings } from "@/mock/mockData";
import { readStorageValue, writeStorageValue } from "@/lib/storage";
import type { UserSettings } from "@/types/app";

const STORAGE_KEY = "sct-settings";

export function loadSettings() {
  return readStorageValue<UserSettings>(STORAGE_KEY) ?? defaultSettings;
}

export function saveSettings(settings: UserSettings) {
  writeStorageValue(STORAGE_KEY, settings);
}
