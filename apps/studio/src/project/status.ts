import type { TFunction } from "i18next"
import { hasKey } from "@/i18n"

const statusKeys = {
  "Saving…": "projectStatus.saving",
  "Saved locally": "projectStatus.savedLocally",
  "Could not save locally": "projectStatus.couldNotSaveLocally",
  "Could not save preferences": "projectStatus.couldNotSavePreferences",
  "Loading local data…": "projectStatus.loadingLocalData",
  "Local storage": "projectStatus.localStorage",
  "Could not load local data": "projectStatus.couldNotLoadLocalData",
  "Invalid project": "projectStatus.invalidProject",
  "Could not save favorites": "projectStatus.couldNotSaveFavorites",
} as const

export function localizeProjectStatus(t: TFunction, status: string) {
  return hasKey(statusKeys, status) ? t(statusKeys[status]) : status
}
