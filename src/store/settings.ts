import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Lang, Role } from '@/domain/types'

interface SettingsState {
  lang: Lang
  role: Role
  /** Guided demo: null when it is not running. */
  tourStep: number | null
  toasts: { id: number; text: string; tone: 'ok' | 'info' }[]
  setLang: (lang: Lang) => void
  setRole: (role: Role) => void
  setTourStep: (step: number | null) => void
  toast: (text: string, tone?: 'ok' | 'info') => void
  dismissToast: (id: number) => void
}

let toastId = 0

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      lang: 'ar',
      role: 'beneficiary',
      tourStep: null,
      toasts: [],
      setLang: (lang) => set({ lang }),
      setRole: (role) => set({ role }),
      setTourStep: (tourStep) => set({ tourStep }),
      toast: (text, tone = 'ok') => {
        const id = ++toastId
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }))
        window.setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200)
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'wijha.demo.settings',
      partialize: (s) => ({ lang: s.lang, role: s.role, tourStep: s.tourStep }),
      // Stored settings are untrusted: fall back to defaults on anything odd.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SettingsState>
        return {
          ...current,
          lang: p.lang === 'en' ? 'en' : 'ar',
          role: p.role === 'counselor' || p.role === 'admin' ? p.role : 'beneficiary',
          tourStep: typeof p.tourStep === 'number' && p.tourStep >= 0 && p.tourStep < 11 ? p.tourStep : null,
        }
      },
    },
  ),
)
