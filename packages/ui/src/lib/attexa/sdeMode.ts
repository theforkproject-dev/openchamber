const truthyValues = new Set(['1', 'true', 'yes', 'on']);

export const ATTEXA_SDE_PROVIDER_ID = 'amazon-bedrock';
export const ATTEXA_SDE_MODEL_ID = 'anthropic.claude-opus-4-7';

function isTruthy(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (typeof value !== 'string') return false;
  return truthyValues.has(value.trim().toLowerCase());
}

export function isAttexaSdeUiMode(): boolean {
  if (isTruthy(import.meta.env.VITE_ATTEXA_SDE_MODE) || isTruthy(import.meta.env.VITE_STRATA_SDE_MODE)) {
    return true;
  }

  if (typeof window === 'undefined') {
    return false;
  }

  const runtimeFlag = (window as typeof window & { __ATTEXA_SDE_MODE__?: unknown; __STRATA_SDE_MODE__?: unknown }).__ATTEXA_SDE_MODE__;
  const legacyRuntimeFlag = (window as typeof window & { __ATTEXA_SDE_MODE__?: unknown; __STRATA_SDE_MODE__?: unknown }).__STRATA_SDE_MODE__;
  if (isTruthy(runtimeFlag) || isTruthy(legacyRuntimeFlag)) {
    return true;
  }

  const hostname = window.location.hostname.toLowerCase();
  return hostname.endsWith('.sde-poc.attexa.ai') || hostname.endsWith('.sde.attexa.ai');
}

export function isAttexaSdeApprovedModel(providerId: string | null | undefined, modelId: string | null | undefined): boolean {
  return providerId === ATTEXA_SDE_PROVIDER_ID && modelId === ATTEXA_SDE_MODEL_ID;
}
