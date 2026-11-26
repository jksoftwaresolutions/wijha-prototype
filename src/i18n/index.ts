import { useMemo } from 'react'
import type { Lang, Text } from '@/domain/types'
import { useSettings } from '@/store/settings'
import { ar } from './ar'
import { en } from './en'

export type Dict = typeof ar
const DICTS: Record<Lang, Dict> = { ar, en }

export const dirOf = (lang: Lang): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr')

/** Resolve seeded bilingual text or pass user-typed text through. */
export const tx = (text: Text | undefined, lang: Lang): string =>
  text === undefined ? '' : typeof text === 'string' ? text : text[lang]

// Western digits in both languages keep figures, charts and dates aligned.
const LOCALE: Record<Lang, string> = { ar: 'ar-SA-u-nu-latn-ca-gregory', en: 'en-GB' }

const LRM = String.fromCharCode(0x200e)

export interface Formatters {
  number: (n: number) => string
  percent: (n: number) => string
  date: (iso: string | Date) => string
  dateShort: (iso: string | Date) => string
  time: (iso: string | Date) => string
  weekday: (iso: string | Date) => string
  /** "today", "in 3 days", "5 days ago". */
  relative: (iso: string | Date, now?: Date) => string
}

function makeFormatters(lang: Lang): Formatters {
  const locale = LOCALE[lang]
  const d = (v: string | Date) => (typeof v === 'string' ? new Date(v) : v)
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  return {
    number: (n) => new Intl.NumberFormat(locale).format(n),
    // A left-to-right mark keeps the sign after the digits inside Arabic text.
    percent: (n) => `${LRM}${new Intl.NumberFormat(locale).format(n)}%`,
    date: (v) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(d(v)),
    dateShort: (v) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(d(v)),
    time: (v) => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(d(v)),
    weekday: (v) => new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(d(v)),
    relative: (v, now = new Date()) => {
      const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
      const days = Math.round((start(d(v)) - start(now)) / 86_400_000)
      if (Math.abs(days) >= 60) return rtf.format(Math.round(days / 30), 'month')
      if (Math.abs(days) >= 14) return rtf.format(Math.round(days / 7), 'week')
      return rtf.format(days, 'day')
    },
  }
}

export function useI18n() {
  const lang = useSettings((s) => s.lang)
  return useMemo(
    () => ({
      lang,
      dir: dirOf(lang),
      t: DICTS[lang],
      tx: (text: Text | undefined) => tx(text, lang),
      fmt: makeFormatters(lang),
    }),
    [lang],
  )
}
