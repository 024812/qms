import type { AppSession } from '@/auth';
import {
  forbiddenErrorResult,
  unauthorizedErrorResult,
  type ActionResult,
} from '@/lib/api/action-result';
import { notFound } from 'next/navigation';

export class ModuleAccessError extends Error {
  readonly code = 'MODULE_ACCESS_DENIED';

  constructor(public readonly moduleId: string) {
    super(`Access to module "${moduleId}" is denied`);
    this.name = 'ModuleAccessError';
  }
}

export type SessionAuthResult =
  { ok: true; session: AppSession } | { ok: false; result: ActionResult<never> };

export function hasModuleAccess(session: AppSession | null | undefined, moduleId: string): boolean {
  if (!session?.user) return false;
  return session.user.role === 'admin' || session.user.activeModules.includes(moduleId);
}

export function authorizeModuleSession(
  session: AppSession | null | undefined,
  moduleId: string,
  forbiddenMessage?: string
): SessionAuthResult {
  if (!session?.user?.id) {
    return { ok: false, result: unauthorizedErrorResult('Unauthorized') };
  }
  if (!hasModuleAccess(session, moduleId)) {
    return {
      ok: false,
      result: forbiddenErrorResult(forbiddenMessage ?? `Access to module "${moduleId}" is denied`),
    };
  }
  return { ok: true, session };
}

export function authorizeAdminSession(
  session: AppSession | null | undefined,
  forbiddenMessage = 'Requires admin privileges'
): SessionAuthResult {
  if (!session?.user?.id) {
    return { ok: false, result: unauthorizedErrorResult('Unauthorized') };
  }
  if (session.user.role !== 'admin') {
    return { ok: false, result: forbiddenErrorResult(forbiddenMessage) };
  }
  return { ok: true, session };
}

export function requireModuleAccess(
  session: AppSession | null | undefined,
  moduleId: string
): AppSession {
  if (!hasModuleAccess(session, moduleId)) throw new ModuleAccessError(moduleId);
  return session as AppSession;
}

export function requirePageModuleAccess(
  session: AppSession | null | undefined,
  moduleId: string
): AppSession {
  if (!hasModuleAccess(session, moduleId)) notFound();
  return session as AppSession;
}
