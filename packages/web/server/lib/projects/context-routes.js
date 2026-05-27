const asNonEmptyString = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const parseProjectID = (req) => asNonEmptyString(req?.params?.projectId);

export const registerProjectContextRoutes = (app, dependencies) => {
  const {
    readSettingsFromDiskMigrated,
    sanitizeProjects,
    projectConfigRuntime,
  } = dependencies;

  const findProjectByID = async (projectID) => {
    const settings = await readSettingsFromDiskMigrated();
    const projects = sanitizeProjects(settings?.projects || []);
    return projects.find((project) => project.id === projectID) || null;
  };

  app.get('/api/projects/:projectId/context', async (req, res) => {
    const projectID = parseProjectID(req);
    if (!projectID) {
      return res.status(400).json({ error: 'projectId is required' });
    }

    try {
      const project = await findProjectByID(projectID);
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const context = await projectConfigRuntime.getProjectContext(projectID);
      return res.json(context);
    } catch (error) {
      console.error('[ProjectContext] failed to load context:', error);
      return res.status(500).json({ error: 'Failed to load project context' });
    }
  });

  app.put('/api/projects/:projectId/context', async (req, res) => {
    const projectID = parseProjectID(req);
    if (!projectID) {
      return res.status(400).json({ error: 'projectId is required' });
    }

    try {
      const project = await findProjectByID(projectID);
      if (!project) {
        return res.status(404).json({ error: 'Project not found' });
      }

      const context = await projectConfigRuntime.updateProjectContext(projectID, req.body || {});
      return res.json(context);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save project context';
      const statusCode = message.toLowerCase().includes('invalid') || message.toLowerCase().includes('required') ? 400 : 500;
      if (statusCode === 500) {
        console.error('[ProjectContext] failed to save context:', error);
      }
      return res.status(statusCode).json({ error: message });
    }
  });
};
