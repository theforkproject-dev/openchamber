import { afterEach, describe, expect, test } from 'bun:test';
import fs from 'fs';
import os from 'os';
import path from 'path';

import {
  ATTEXA_SDE_MANAGED_CONTEXT,
  composeAttexaSdeAgentsMd,
  ensureAttexaSdeAgentsMd,
  writeAttexaSdeUserAgentsMd,
} from './sde-behavior.js';

const tempRoots = [];

async function createFixture() {
  const root = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'attexa-sde-behavior-'));
  tempRoots.push(root);
  return {
    root,
    agentsMdPath: path.join(root, 'config', 'opencode', 'AGENTS.md'),
    userPath: path.join(root, 'workspace', '.openchamber', 'behavior', 'AGENTS.user.md'),
  };
}

afterEach(async () => {
  await Promise.all(tempRoots.splice(0).map((root) => fs.promises.rm(root, { recursive: true, force: true })));
});

describe('Attexa SDE behavior composition', () => {
  test('composes managed context before user instructions', () => {
    const content = composeAttexaSdeAgentsMd('Prefer concise answers.\n');

    expect(content).toContain(ATTEXA_SDE_MANAGED_CONTEXT);
    expect(content.indexOf(ATTEXA_SDE_MANAGED_CONTEXT)).toBeLessThan(content.indexOf('Prefer concise answers.'));
  });

  test('migrates an existing AGENTS.md into the user-owned file before composing', async () => {
    const { agentsMdPath, userPath } = await createFixture();
    await fs.promises.mkdir(path.dirname(agentsMdPath), { recursive: true });
    await fs.promises.writeFile(agentsMdPath, 'Existing custom behavior.\n', 'utf8');

    const result = await ensureAttexaSdeAgentsMd({
      fs,
      path,
      agentsMdPath,
      env: { ATTEXA_SDE_MODE: '1', ATTEXA_SDE_USER_AGENTS_PATH: userPath },
    });

    expect(await fs.promises.readFile(userPath, 'utf8')).toBe('Existing custom behavior.\n');
    expect(result.userContent).toBe('Existing custom behavior.\n');
    expect(await fs.promises.readFile(agentsMdPath, 'utf8')).toContain(ATTEXA_SDE_MANAGED_CONTEXT);
    expect(await fs.promises.readFile(agentsMdPath, 'utf8')).toContain('Existing custom behavior.');
  });

  test('updates only user-owned behavior when writing through SDE route helper', async () => {
    const { agentsMdPath, userPath } = await createFixture();

    await writeAttexaSdeUserAgentsMd({
      fs,
      path,
      agentsMdPath,
      content: 'New custom behavior.\n',
      env: { ATTEXA_SDE_MODE: '1', ATTEXA_SDE_USER_AGENTS_PATH: userPath },
    });

    expect(await fs.promises.readFile(userPath, 'utf8')).toBe('New custom behavior.\n');
    const composed = await fs.promises.readFile(agentsMdPath, 'utf8');
    expect(composed).toContain(ATTEXA_SDE_MANAGED_CONTEXT);
    expect(composed).toContain('New custom behavior.');
  });
});
