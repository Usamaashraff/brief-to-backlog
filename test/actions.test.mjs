import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setJira, calls } from './forge-api-mock.mjs';
import { listProjects, createEpicWithStories, postClientQuestions } from '../src/index.js';

const SITE = 'https://example.atlassian.net';
const EPIC = { id: '10000', name: 'Epic', hierarchyLevel: 1, subtask: false };
const STORY = { id: '10001', name: 'Story', hierarchyLevel: 0, subtask: false };
const TASK = { id: '10002', name: 'Task', hierarchyLevel: 0, subtask: false };
const SUB = { id: '10003', name: 'Subtask', hierarchyLevel: -1, subtask: true };

const f = (fieldId, name, extra = {}) => ({ fieldId, name, required: false, schema: {}, ...extra });
const BASE_FIELDS = [f('summary', 'Summary', { required: true }), f('issuetype', 'Issue Type', { required: true }), f('project', 'Project', { required: true }), f('description', 'Description')];

const stories = JSON.stringify([
  { summary: 'As a patient, I can book online', description: 'Booking flow', acceptanceCriteria: ['Given a slot, when I book, then I get an email', 'No double bookings'], storyPoints: 5 },
  { summary: 'Set up hosting and CI', description: '', acceptanceCriteria: '- Deploys on merge\n- Preview per PR', storyPoints: '3' },
]);

/** Builds a fake Jira that answers the endpoints the app uses. */
const fakeJira = ({ project, storyFields, epicFields = BASE_FIELDS, canCreate = true, bulk } = {}) => {
  let next = 1;
  return (method, path, body) => {
    if (path.startsWith('/rest/api/3/serverInfo')) return [200, { baseUrl: SITE }];
    if (path.startsWith('/rest/api/3/mypermissions')) return [200, { permissions: { CREATE_ISSUES: { havePermission: canCreate } } }];
    if (path.startsWith('/rest/api/3/project/search')) return [200, { isLast: true, values: [project] }];
    if (path.startsWith('/rest/api/3/project/')) return project ? [200, project] : [404, { errorMessages: ['No project'] }];
    if (path.startsWith('/rest/api/3/issue/createmeta/')) {
      const fields = path.includes(`/issuetypes/${EPIC.id}`) ? epicFields : storyFields;
      return [200, { startAt: 0, maxResults: 100, total: fields.length, fields }];
    }
    if (method === 'POST' && path === '/rest/api/3/issue') return [201, { id: '1', key: `${project.key}-${next++}` }];
    if (method === 'POST' && path === '/rest/api/3/issue/bulk') {
      if (bulk) return bulk(body, () => `${project.key}-${next++}`);
      return [201, { issues: body.issueUpdates.map(() => ({ key: `${project.key}-${next++}` })), errors: [] }];
    }
    return [500, { errorMessages: [`unexpected ${method} ${path}`] }];
  };
};

const teamProject = { key: 'WEB', name: 'Website', style: 'next-gen', simplified: true, issueTypes: [EPIC, STORY, SUB] };
const companyProject = { key: 'OPS', name: 'Ops', style: 'classic', simplified: false, issueTypes: [EPIC, TASK, SUB] };

test('team-managed: epic + stories linked with parent, story points set', async () => {
  setJira(fakeJira({ project: teamProject, storyFields: [...BASE_FIELDS, f('parent', 'Parent'), f('customfield_10016', 'Story point estimate', { schema: { custom: 'com.pyxis.greenhopper.jira:jsw-story-points' } })] }));
  const r = await createEpicWithStories({ projectKey: 'web', epicSummary: 'Online booking', epicDescription: '## Goals\n- More bookings', stories });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.project.style, 'team-managed');
  assert.equal(r.epic.key, 'WEB-1');
  assert.equal(r.epic.url, `${SITE}/browse/WEB-1`);
  assert.deepEqual(r.stories.map((s) => s.key), ['WEB-2', 'WEB-3']);
  assert.equal(r.totalStoryPoints, 8);
  const bulk = calls.find((c) => c.path === '/rest/api/3/issue/bulk').body.issueUpdates;
  assert.deepEqual(bulk[0].fields.parent, { key: 'WEB-1' });
  assert.equal(bulk[1].fields.customfield_10016, 3);
  const epicDesc = calls.find((c) => c.path === '/rest/api/3/issue').body.fields.description;
  assert.equal(epicDesc.content[0].type, 'heading');
  assert.equal(epicDesc.content[1].type, 'bulletList');
  const storyDesc = bulk[1].fields.description.content;
  assert.ok(storyDesc.some((n) => n.type === 'taskList' && n.content.length === 2));
});

test('company-managed: Epic Link + Epic Name, Task fallback, estimate in description', async () => {
  setJira(fakeJira({
    project: companyProject,
    epicFields: [...BASE_FIELDS, f('customfield_10011', 'Epic Name', { required: true, schema: { custom: 'com.pyxis.greenhopper.jira:gh-epic-label' } })],
    storyFields: [...BASE_FIELDS, f('customfield_10014', 'Epic Link', { schema: { custom: 'com.pyxis.greenhopper.jira:gh-epic-link' } })],
  }));
  const r = await createEpicWithStories({ projectKey: 'OPS', epicSummary: 'Migrate', epicDescription: 'Plain text', stories });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.project.style, 'company-managed');
  const epic = calls.find((c) => c.path === '/rest/api/3/issue').body.fields;
  assert.equal(epic.customfield_10011, 'Migrate');
  const bulk = calls.find((c) => c.path === '/rest/api/3/issue/bulk').body.issueUpdates;
  assert.equal(bulk[0].fields.customfield_10014, 'OPS-1');
  assert.equal(bulk[0].fields.parent, undefined);
  assert.equal(bulk[0].fields.issuetype.id, TASK.id);
  assert.ok(JSON.stringify(bulk[0].fields.description).includes('5 story points'));
  assert.equal(r.notes.length, 2);
});

test('company-managed: parent rejected -> retried with Epic Link', async () => {
  let attempt = 0;
  setJira(fakeJira({
    project: companyProject,
    storyFields: [...BASE_FIELDS, f('parent', 'Parent'), f('customfield_10014', 'Epic Link', { schema: { custom: 'com.pyxis.greenhopper.jira:gh-epic-link' } })],
    bulk: (body, nextKey) => {
      attempt++;
      if (attempt === 1) return [400, { issues: [], errors: body.issueUpdates.map((_, i) => ({ failedElementNumber: i, status: 400, elementErrors: { errors: { parent: 'Parent cannot be an epic here' } } })) }];
      assert.ok(body.issueUpdates.every((u) => u.fields.customfield_10014 === 'OPS-1' && !u.fields.parent));
      return [201, { issues: body.issueUpdates.map(() => ({ key: nextKey() })), errors: [] }];
    },
  }));
  const r = await createEpicWithStories({ projectKey: 'OPS', epicSummary: 'Migrate', epicDescription: '', stories });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.stories.length, 2);
  assert.equal(attempt, 2);
});

test('partial failure is reported without hiding the epic', async () => {
  setJira(fakeJira({
    project: teamProject,
    storyFields: [...BASE_FIELDS, f('parent', 'Parent')],
    bulk: (body, nextKey) => [201, { issues: [{ key: nextKey() }], errors: [{ failedElementNumber: 1, status: 400, elementErrors: { errors: { summary: 'Summary too long' } } }] }],
  }));
  const r = await createEpicWithStories({ projectKey: 'WEB', epicSummary: 'X', epicDescription: '', stories });
  assert.equal(r.ok, false);
  assert.equal(r.partial, true);
  assert.equal(r.epic.key, 'WEB-1');
  assert.equal(r.error.code, 'SOME_STORIES_FAILED');
  assert.match(r.failed[0].reason, /Summary too long/);
});

test('clear errors: bad key, unknown project, no permission, missing story type, bad JSON', async () => {
  setJira(fakeJira({ project: teamProject, storyFields: BASE_FIELDS }));
  assert.equal((await createEpicWithStories({ projectKey: 'web site', epicSummary: 'X', stories })).error.code, 'INVALID_PROJECT_KEY');

  setJira(fakeJira({ project: null }));
  assert.equal((await createEpicWithStories({ projectKey: 'NOPE', epicSummary: 'X', stories })).error.code, 'PROJECT_NOT_FOUND');

  setJira(fakeJira({ project: teamProject, storyFields: BASE_FIELDS, canCreate: false }));
  assert.equal((await createEpicWithStories({ projectKey: 'WEB', epicSummary: 'X', stories })).error.code, 'NO_CREATE_PERMISSION');

  setJira(fakeJira({ project: { ...teamProject, issueTypes: [EPIC, SUB] }, storyFields: BASE_FIELDS }));
  assert.equal((await createEpicWithStories({ projectKey: 'WEB', epicSummary: 'X', stories })).error.code, 'MISSING_STORY_TYPE');

  setJira(fakeJira({ project: { ...teamProject, issueTypes: [STORY] }, storyFields: BASE_FIELDS }));
  assert.equal((await createEpicWithStories({ projectKey: 'WEB', epicSummary: 'X', stories })).error.code, 'MISSING_EPIC_TYPE');

  setJira(fakeJira({ project: teamProject, storyFields: BASE_FIELDS }));
  assert.equal((await createEpicWithStories({ projectKey: 'WEB', epicSummary: 'X', stories: '[{summary: oops}]' })).error.code, 'INVALID_STORIES_JSON');
  assert.equal(calls.length, 0, 'invalid input must not call Jira');

  setJira(fakeJira({ project: teamProject, storyFields: [...BASE_FIELDS, f('customfield_99', 'Client', { required: true })] }));
  const req = await createEpicWithStories({ projectKey: 'WEB', epicSummary: 'X', stories });
  assert.equal(req.error.code, 'REQUIRED_FIELDS_UNSUPPORTED');
  assert.ok(!calls.some((c) => c.method === 'POST'), 'nothing created when a required field is unfillable');
});

test('stories wrapped in ```json fences are accepted', async () => {
  setJira(fakeJira({ project: teamProject, storyFields: [...BASE_FIELDS, f('parent', 'Parent')] }));
  const r = await createEpicWithStories({ projectKey: 'WEB', epicSummary: 'X', epicDescription: '', stories: '```json\n' + stories + '\n```' });
  assert.equal(r.ok, true, JSON.stringify(r));
});

test('postClientQuestions posts an ADF ordered list; accepts JSON or lines', async () => {
  const handler = (method, path) => {
    if (path.startsWith('/rest/api/3/serverInfo')) return [200, { baseUrl: SITE }];
    if (method === 'GET' && path.startsWith('/rest/api/3/issue/WEB-1')) return [200, { fields: { issuetype: EPIC, summary: 'X' } }];
    if (method === 'GET') return [404, { errorMessages: ['Issue does not exist'] }];
    if (method === 'POST' && path === '/rest/api/3/issue/WEB-1/comment') return [201, { id: '555' }];
    return [500, {}];
  };
  setJira(handler);
  const r = await postClientQuestions({ epicKey: 'web-1', questions: '["Who hosts it?","Is there a brand guide?"]' });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.url, `${SITE}/browse/WEB-1?focusedCommentId=555`);
  const body = calls.find((c) => c.method === 'POST').body.body;
  const list = body.content.find((n) => n.type === 'orderedList');
  assert.equal(list.content.length, 2);

  setJira(handler);
  assert.equal((await postClientQuestions({ epicKey: 'WEB-1', questions: '1. First?\n2. Second?' })).questionCount, 2);

  setJira(handler);
  assert.equal((await postClientQuestions({ epicKey: 'WEB-9', questions: '["Q?"]' })).error.code, 'ISSUE_NOT_FOUND');
});

test('listProjects returns style and readiness', async () => {
  setJira(fakeJira({ project: companyProject }));
  const r = await listProjects({});
  assert.equal(r.ok, true);
  assert.deepEqual(r.projects[0], { key: 'OPS', name: 'Ops', style: 'company-managed', epicIssueType: 'Epic', storyIssueType: 'Task', readyForBriefToBacklog: true });
  assert.ok(calls[0].path.includes('action=create'));
});
