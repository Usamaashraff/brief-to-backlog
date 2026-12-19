import api, { route } from '@forge/api';
import { fail, jiraErrorText } from './errors';

/**
 * Calls Jira as the user talking to the agent (asUser), so Jira's own
 * permissions decide what they can see and create.
 * Returns { status, ok, body } and never throws on HTTP errors.
 */
export const jira = async (path, { method = 'GET', body } = {}) => {
  const res = await api.asUser().requestJira(path, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const raw = await res.text();
  let parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = raw;
  }
  return { status: res.status, ok: res.ok, body: parsed };
};

export const PROJECT_KEY_RE = /^[A-Z][A-Z0-9_]{1,9}$/;
export const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]{1,9}-\d+$/;

let siteUrlCache;
/** Base URL of the Jira site, used to build browse links. */
export const getSiteUrl = async () => {
  if (siteUrlCache) return siteUrlCache;
  const { ok, body } = await jira(route`/rest/api/3/serverInfo`);
  if (ok && body?.baseUrl) siteUrlCache = body.baseUrl.replace(/\/$/, '');
  return siteUrlCache ?? '';
};
export const browseUrl = (siteUrl, key) => (siteUrl ? `${siteUrl}/browse/${key}` : null);

export const projectStyle = (project) =>
  project.style === 'next-gen' || project.simplified ? 'team-managed' : 'company-managed';

/** Loads a project with its issue types, mapping failures to agent-friendly errors. */
export const getProject = async (projectKey) => {
  const { status, ok, body } = await jira(route`/rest/api/3/project/${projectKey}?expand=issueTypes`);
  if (ok) return body;
  if (status === 404) {
    fail(
      'PROJECT_NOT_FOUND',
      `No Jira project with key "${projectKey}" exists, or you don't have permission to see it.`,
      'Call list-projects to show the user the project keys they can create issues in.'
    );
  }
  if (status === 401 || status === 403) {
    fail('NO_PERMISSION', `You don't have permission to view project ${projectKey}.`, 'Ask a Jira admin for Browse Projects permission, or choose another project.');
  }
  fail('JIRA_ERROR', `Jira returned ${status} when loading project ${projectKey}: ${jiraErrorText(body)}`);
};

/** Throws NO_CREATE_PERMISSION unless the user can create issues in the project. */
export const assertCanCreate = async (projectKey) => {
  const { ok, body } = await jira(route`/rest/api/3/mypermissions?projectKey=${projectKey}&permissions=CREATE_ISSUES`);
  if (ok && body?.permissions?.CREATE_ISSUES?.havePermission === false) {
    fail(
      'NO_CREATE_PERMISSION',
      `You can see project ${projectKey} but don't have the Create Issues permission in it.`,
      'Ask a Jira admin for Create Issues permission, or call list-projects to pick a project you can create issues in.'
    );
  }
};

const byName = (types, names) =>
  types.find((t) => names.includes(String(t.name).toLowerCase()));

/**
 * Picks the epic type (hierarchy level 1) and the story type (level 0, "Story"
 * preferred, then "Task", then any standard type) from a project's issue types.
 */
export const pickIssueTypes = (project) => {
  const types = (project.issueTypes ?? []).filter((t) => !t.subtask);
  const level1 = types.filter((t) => t.hierarchyLevel === 1);
  const level0 = types.filter((t) => t.hierarchyLevel === 0);
  const epicType = byName(level1, ['epic']) ?? level1[0];
  const storyType = byName(level0, ['story', 'user story']) ?? byName(level0, ['task']) ?? level0[0];
  return { epicType, storyType };
};

/** Field create-metadata for one issue type in a project, keyed by fieldId. */
export const getCreateFields = async (projectKey, issueTypeId) => {
  const fields = {};
  let startAt = 0;
  for (let page = 0; page < 10; page++) {
    const { ok, status, body } = await jira(
      route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes/${issueTypeId}?startAt=${startAt}&maxResults=100`
    );
    if (!ok) {
      if (status === 401 || status === 403) {
        fail('NO_CREATE_PERMISSION', `You don't have permission to create issues in ${projectKey}.`, 'Ask a Jira admin for Create Issues permission.');
      }
      fail('JIRA_ERROR', `Couldn't read create fields for ${projectKey} (HTTP ${status}): ${jiraErrorText(body)}`);
    }
    const batch = body.fields ?? body.results ?? [];
    for (const f of batch) fields[f.fieldId ?? f.key] = f;
    startAt += batch.length;
    if (!batch.length || startAt >= (body.total ?? 0)) break;
  }
  return fields;
};

const customType = (f) => f?.schema?.custom ?? '';

export const findStoryPointsField = (fields) =>
  Object.values(fields).find(
    (f) =>
      customType(f) === 'com.pyxis.greenhopper.jira:jsw-story-points' ||
      ['story point estimate', 'story points'].includes(String(f.name).toLowerCase())
  );

export const findEpicLinkField = (fields) =>
  Object.values(fields).find(
    (f) => customType(f) === 'com.pyxis.greenhopper.jira:gh-epic-link' || String(f.name).toLowerCase() === 'epic link'
  );

export const findEpicNameField = (fields) =>
  Object.values(fields).find(
    (f) => customType(f) === 'com.pyxis.greenhopper.jira:gh-epic-label' || String(f.name).toLowerCase() === 'epic name'
  );

/** Required fields without a default that we don't know how to fill. */
export const unfillableRequired = (fields, filled) =>
  Object.values(fields)
    .filter((f) => f.required && !f.hasDefaultValue && !filled.has(f.fieldId ?? f.key))
    .map((f) => f.name);
