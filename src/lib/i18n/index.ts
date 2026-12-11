import { bn } from "./dictionaries/bn";
import { en, type Dictionary } from "./dictionaries/en";

export type Locale = "en" | "bn";

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_STORAGE_KEY = "school-management-locale";
export const LOCALE_COOKIE_NAME = "sm-locale";

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  bn,
};

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "bn";
}

export type { Dictionary };
