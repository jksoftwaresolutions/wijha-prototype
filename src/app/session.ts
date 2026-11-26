import type { ID, Role } from '@/domain/types'
import { DEMO_ADMIN_ID, DEMO_BENEFICIARY_ID, DEMO_COUNSELOR_ID } from '@/data/seed'

/**
 * Demo "sign-in": each role maps to one seeded person. There are no
 * passwords and no real accounts; a production build replaces this with the
 * authenticated session.
 */
export const DEMO_USER: Record<Role, ID> = {
  beneficiary: DEMO_BENEFICIARY_ID,
  counselor: DEMO_COUNSELOR_ID,
  admin: DEMO_ADMIN_ID,
}

export const ROLE_HOME: Record<Role, string> = {
  beneficiary: '/app/beneficiary',
  counselor: '/app/counselor',
  admin: '/app/admin',
}

export const ROLES: Role[] = ['beneficiary', 'counselor', 'admin']

export function roleFromPath(pathname: string): Role | null {
  if (pathname.startsWith('/app/beneficiary')) return 'beneficiary'
  if (pathname.startsWith('/app/counselor')) return 'counselor'
  if (pathname.startsWith('/app/admin')) return 'admin'
  return null
}
