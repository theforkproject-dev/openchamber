export const isAttexaSdeMode = (env = process.env) => {
  const value = env.ATTEXA_SDE_MODE ?? env.STRATA_SDE_MODE;
  if (value === true || value === 1) return true;
  if (typeof value !== 'string') return false;
  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes' || normalized === 'on';
};

export const sdeDisabledPayload = (feature) => ({
  error: `${feature} is disabled in Attexa SDE mode`,
  code: 'ATTEXA_SDE_FEATURE_DISABLED',
  feature,
});

export const sendSdeDisabled = (res, feature) => res.status(403).json(sdeDisabledPayload(feature));

const isMutationMethod = (method) => !['GET', 'HEAD', 'OPTIONS'].includes(String(method || '').toUpperCase());

const matchesAnyPrefix = (pathname, prefixes) => prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

export const createAttexaSdeRouteGuard = (env = process.env) => (req, res, next) => {
  if (!isAttexaSdeMode(env)) return next();

  const pathname = req.path || req.url || '';
  const method = String(req.method || '').toUpperCase();

  const disabledPrefixes = [
    '/api/terminal',
    '/api/github',
    '/api/tts',
    '/api/stt',
    '/api/voice',
    '/api/openchamber/tunnel',
  ];

  if (matchesAnyPrefix(pathname, disabledPrefixes)) return sendSdeDisabled(res, pathname);

  if (pathname === '/api/openchamber/update-check' || pathname === '/api/openchamber/update-install') {
    return sendSdeDisabled(res, 'openchamber-updates');
  }

  if (pathname === '/api/openchamber/models-metadata') return sendSdeDisabled(res, 'external-model-metadata');

  if (pathname === '/api/provider' || pathname === '/api/provider/auth' || pathname.startsWith('/api/provider/') || pathname.startsWith('/api/auth/')) {
    return sendSdeDisabled(res, 'provider-management');
  }

  if (pathname === '/api/config/plugins/registry') return sendSdeDisabled(res, 'external-plugin-registry');

  if (pathname.startsWith('/api/config/skills/catalog') || pathname === '/api/config/skills/scan' || pathname === '/api/config/skills/install') {
    return sendSdeDisabled(res, 'external-skills-catalog');
  }

  if (pathname === '/api/opencode/upgrade' || pathname === '/api/opencode/upgrade-status') {
    return sendSdeDisabled(res, 'opencode-upgrade');
  }

  const blockedFsRoutes = new Set([
    '/api/fs/mkdir',
    '/api/fs/clone',
    '/api/fs/write',
    '/api/fs/delete',
    '/api/fs/rename',
    '/api/fs/reveal',
    '/api/fs/exec',
  ]);
  if (blockedFsRoutes.has(pathname) || pathname.startsWith('/api/fs/exec/')) {
    return sendSdeDisabled(res, 'filesystem-mutation');
  }

  if (pathname.startsWith('/api/git/') && isMutationMethod(method)) return sendSdeDisabled(res, 'git-mutation');

  const configMutationPrefixes = [
    '/api/config/agents',
    '/api/config/commands',
    '/api/config/mcp',
    '/api/config/plugins',
    '/api/config/snippets',
  ];
  if (matchesAnyPrefix(pathname, configMutationPrefixes) && isMutationMethod(method)) {
    return sendSdeDisabled(res, 'configuration-mutation');
  }

  return next();
};
