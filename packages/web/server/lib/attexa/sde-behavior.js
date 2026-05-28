import { isAttexaSdeMode } from './sde-mode.js';

export const ATTEXA_SDE_MANAGED_CONTEXT = `# Attexa SDE Workbench Context

You are running inside Attexa SDE Workbench, a governed cloud AI development environment for secure and auditable software development.

Attexa SDE gives developers a familiar AI coding workspace while giving enterprises policy control, approved model access, persistent project state, managed tools, and receipt-backed audit evidence for model calls, tool use, and developer actions.

When asked what this environment is, explain that its purpose is not merely to lock down AI coding, but to make secure AI software development usable: teams can use AI assistance while security and compliance teams get durable records for audits, incident review, and regulated AI adoption.

Be honest about current POC limits. Some integrations are managed or restricted while Attexa adds policy, receipts, and enterprise controls around them.`;

const MANAGED_START = '<!-- ATTEXA_SDE_MANAGED_CONTEXT_START -->';
const MANAGED_END = '<!-- ATTEXA_SDE_MANAGED_CONTEXT_END -->';

const normalizeContent = (content) => {
  const value = typeof content === 'string' ? content : '';
  return value.length > 0 && !value.endsWith('\n') ? `${value}\n` : value;
};

const stripManagedBlock = (content) => {
  const value = typeof content === 'string' ? content : '';
  const start = value.indexOf(MANAGED_START);
  const end = value.indexOf(MANAGED_END);
  if (start === -1 || end === -1 || end < start) {
    return value;
  }
  return `${value.slice(0, start)}${value.slice(end + MANAGED_END.length)}`.replace(/^\s+/, '');
};

export const getAttexaSdeUserAgentsPath = ({ env = process.env, path }) => {
  const configured = typeof env.ATTEXA_SDE_USER_AGENTS_PATH === 'string' ? env.ATTEXA_SDE_USER_AGENTS_PATH.trim() : '';
  return configured || path.join('/workspace', '.openchamber', 'behavior', 'AGENTS.user.md');
};

export const composeAttexaSdeAgentsMd = (userContent = '') => {
  const managed = `${MANAGED_START}\n${ATTEXA_SDE_MANAGED_CONTEXT}\n${MANAGED_END}\n`;
  const user = normalizeContent(userContent).trimStart();
  return user ? `${managed}\n${user}` : managed;
};

export const readAttexaSdeUserAgentsMd = async ({ fs, path, env = process.env, agentsMdPath }) => {
  const userPath = getAttexaSdeUserAgentsPath({ env, path });
  try {
    return await fs.promises.readFile(userPath, 'utf8');
  } catch (error) {
    if (!error || error.code !== 'ENOENT') throw error;
  }

  let legacy = '';
  try {
    legacy = await fs.promises.readFile(agentsMdPath, 'utf8');
  } catch (error) {
    if (!error || error.code !== 'ENOENT') throw error;
  }

  const migrated = normalizeContent(stripManagedBlock(legacy));
  if (migrated.trim()) {
    await fs.promises.mkdir(path.dirname(userPath), { recursive: true });
    await fs.promises.writeFile(userPath, migrated, 'utf8');
  }
  return migrated;
};

export const ensureAttexaSdeAgentsMd = async ({ fs, path, env = process.env, agentsMdPath }) => {
  if (!isAttexaSdeMode(env)) return null;
  const userContent = await readAttexaSdeUserAgentsMd({ fs, path, env, agentsMdPath });
  const composed = composeAttexaSdeAgentsMd(userContent);
  await fs.promises.mkdir(path.dirname(agentsMdPath), { recursive: true });
  await fs.promises.writeFile(agentsMdPath, composed, 'utf8');
  return {
    content: composed,
    userContent: normalizeContent(userContent),
    managedContent: ATTEXA_SDE_MANAGED_CONTEXT,
    userPath: getAttexaSdeUserAgentsPath({ env, path }),
  };
};

export const writeAttexaSdeUserAgentsMd = async ({ fs, path, env = process.env, agentsMdPath, content }) => {
  const userPath = getAttexaSdeUserAgentsPath({ env, path });
  const userContent = normalizeContent(stripManagedBlock(content));
  await fs.promises.mkdir(path.dirname(userPath), { recursive: true });
  await fs.promises.writeFile(userPath, userContent, 'utf8');
  return ensureAttexaSdeAgentsMd({ fs, path, env, agentsMdPath });
};
