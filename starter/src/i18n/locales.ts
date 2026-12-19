import { en } from "./messages/en.ts"
import { ja } from "./messages/ja.ts"
import type { Messages } from "./messages/en.ts"

export type LocaleDefinition = {
  /** Name shown to people choosing a language. */
  label: string
  /** UI strings. Must have the same keys as messages/en.ts. */
  messages: Messages
  /**
   * Currencies that may use this locale's compact units (K/M, 万/億).
   * "all" for languages whose compact units suit any currency.
   */
  compactCurrencies: "all" | readonly string[]
}

/**
 * Supported display languages.
 * To add one: add messages/<code>.ts and one entry here.
 * The key is a BCP 47 tag; it is used for <html lang> and Intl formatting.
 */
export const locales = {
  en: { label: "English", messages: en, compactCurrencies: "all" },
  ja: { label: "日本語", messages: ja, compactCurrencies: ["JPY"] },
} as const satisfies Record<string, LocaleDefinition>

export type LocaleCode = keyof typeof locales
