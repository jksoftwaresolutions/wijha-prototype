/**
 * Storage boundary. The app talks to a `DemoRepository`; today it is backed
 * by localStorage, later by HTTP calls to a real API. Nothing above this file
 * knows where the data lives.
 */

import type { DemoDatabase } from '@/domain/types'
import { SCHEMA_VERSION, createSeedDatabase } from './seed'

export interface DemoRepository {
  /** Returns the stored database, or null when there is none or it is unusable. */
  load(): DemoDatabase | null
  save(db: DemoDatabase): void
  clear(): void
}

const STORAGE_KEY = 'wijha.demo.db'

const REQUIRED_COLLECTIONS: (keyof DemoDatabase)[] = [
  'users',
  'beneficiaryProfiles',
  'counselorProfiles',
  'assessments',
  'assessmentVersions',
  'attempts',
  'recommendations',
  'notes',
  'goals',
  'sessions',
  'careers',
  'specializations',
  'trainingPrograms',
  'resources',
  'opportunities',
]

/** Stored data is untrusted input: check its shape before the app renders it. */
function isUsable(value: unknown): value is DemoDatabase {
  if (typeof value !== 'object' || value === null) return false
  const db = value as Record<string, unknown>
  if (db.schemaVersion !== SCHEMA_VERSION) return false
  return REQUIRED_COLLECTIONS.every((key) => Array.isArray(db[key]))
}

export class LocalStorageRepository implements DemoRepository {
  constructor(private readonly key: string = STORAGE_KEY) {}

  load(): DemoDatabase | null {
    try {
      const raw = window.localStorage.getItem(this.key)
      if (!raw) return null
      const parsed: unknown = JSON.parse(raw)
      return isUsable(parsed) ? parsed : null
    } catch {
      return null
    }
  }

  save(db: DemoDatabase): void {
    try {
      window.localStorage.setItem(this.key, JSON.stringify(db))
    } catch {
      // Private mode or a full quota: the demo keeps working in memory.
    }
  }

  clear(): void {
    try {
      window.localStorage.removeItem(this.key)
    } catch {
      // Nothing to clear.
    }
  }
}

/** In-memory repository for tests and server-side rendering. */
export class MemoryRepository implements DemoRepository {
  private db: DemoDatabase | null = null
  load(): DemoDatabase | null {
    return this.db
  }
  save(db: DemoDatabase): void {
    this.db = db
  }
  clear(): void {
    this.db = null
  }
}

export function loadOrSeed(repository: DemoRepository): DemoDatabase {
  const stored = repository.load()
  if (stored) return stored
  const seeded = createSeedDatabase()
  repository.save(seeded)
  return seeded
}
