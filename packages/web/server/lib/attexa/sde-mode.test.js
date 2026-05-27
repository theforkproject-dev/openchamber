import { describe, expect, mock, test } from 'bun:test';

import { createAttexaSdeRouteGuard, isAttexaSdeMode } from './sde-mode.js';

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function runGuard({ env = { ATTEXA_SDE_MODE: '1' }, path, method = 'GET' }) {
  const guard = createAttexaSdeRouteGuard(env);
  const req = { path, url: path, method };
  const res = createResponse();
  const next = mock(() => undefined);

  guard(req, res, next);

  return { res, next };
}

describe('Attexa SDE mode', () => {
  test('detects enabled values', () => {
    expect(isAttexaSdeMode({ ATTEXA_SDE_MODE: '1' })).toBe(true);
    expect(isAttexaSdeMode({ ATTEXA_SDE_MODE: 'true' })).toBe(true);
    expect(isAttexaSdeMode({ ATTEXA_SDE_MODE: 'yes' })).toBe(true);
    expect(isAttexaSdeMode({ STRATA_SDE_MODE: 'on' })).toBe(true);
  });

  test('does not block routes when SDE mode is disabled', () => {
    const { res, next } = runGuard({ env: {}, path: '/api/terminal/create', method: 'POST' });

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);
    expect(res.body).toBeNull();
  });

  test('blocks high-risk route families in SDE mode', () => {
    const blockedRoutes = [
      { path: '/api/terminal/create', method: 'POST' },
      { path: '/api/github/auth/status', method: 'GET' },
      { path: '/api/tts/status', method: 'GET' },
      { path: '/api/stt/transcribe', method: 'POST' },
      { path: '/api/voice/session', method: 'POST' },
      { path: '/api/openchamber/tunnel/status', method: 'GET' },
      { path: '/api/openchamber/update-check', method: 'GET' },
      { path: '/api/openchamber/models-metadata', method: 'GET' },
      { path: '/api/provider', method: 'GET' },
      { path: '/api/provider/auth', method: 'GET' },
      { path: '/api/provider/amazon-bedrock/oauth/authorize', method: 'POST' },
      { path: '/api/auth/amazon-bedrock', method: 'PUT' },
      { path: '/api/config/plugins/registry', method: 'GET' },
      { path: '/api/config/skills/catalog', method: 'GET' },
      { path: '/api/config/skills/scan', method: 'POST' },
      { path: '/api/opencode/upgrade', method: 'POST' },
      { path: '/api/fs/exec', method: 'POST' },
      { path: '/api/fs/write', method: 'POST' },
      { path: '/api/git/commit', method: 'POST' },
      { path: '/api/config/agents/test', method: 'PUT' },
      { path: '/api/config/mcp/server', method: 'DELETE' },
    ];

    for (const route of blockedRoutes) {
      const { res, next } = runGuard(route);

      expect(next, `${route.method} ${route.path}`).not.toHaveBeenCalled();
      expect(res.statusCode, `${route.method} ${route.path}`).toBe(403);
      expect(res.body, `${route.method} ${route.path}`).toMatchObject({
        code: 'ATTEXA_SDE_FEATURE_DISABLED',
      });
    }
  });

  test('allows read-only workspace routes in SDE mode', () => {
    const allowedRoutes = [
      { path: '/api/fs/list', method: 'GET' },
      { path: '/api/fs/read', method: 'GET' },
      { path: '/api/git/status', method: 'GET' },
      { path: '/api/config/settings', method: 'GET' },
    ];

    for (const route of allowedRoutes) {
      const { res, next } = runGuard(route);

      expect(next, `${route.method} ${route.path}`).toHaveBeenCalledTimes(1);
      expect(res.statusCode, `${route.method} ${route.path}`).toBe(200);
      expect(res.body, `${route.method} ${route.path}`).toBeNull();
    }
  });
});
