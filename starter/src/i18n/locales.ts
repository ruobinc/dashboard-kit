import { en } from "./messages/en"
import { ja } from "./messages/ja"
import type { Messages } from "./messages/en"

/** Extra web fonts a locale needs on top of Geist. See src/app/fonts.ts. */
export type LocaleFont = "noto-sans-jp"

export type LocaleDefinition = {
  /** Name shown to people choosing a language. */
  label: string
  /** UI strings. Must have the same keys as messages/en.ts. */
  messages: Messages
  /** Extra font to load for this locale, or null for Geist only. */
  font: LocaleFont | null
}

/**
 * Supported display languages.
 * To add one: add messages/<code>.ts and one entry here.
 * The key is a BCP 47 tag; it is used for <html lang> and Intl formatting.
 */
export const locales = {
  en: { label: "English", messages: en, font: null },
  ja: { label: "日本語", messages: ja, font: "noto-sans-jp" },
} as const satisfies Record<string, LocaleDefinition>

export type LocaleCode = keyof typeof locales
