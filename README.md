# BriefToBacklog

**A Rovo agent that turns a messy client brief into a ready-to-work Jira epic.**

Paste an email, an Upwork job post or meeting notes into Rovo chat and name a Jira project. BriefToBacklog pulls out the goals, scope, assumptions, risks and unclear points. It previews an epic with 5–10 estimated stories and acceptance criteria. Once you confirm, it creates everything in Jira and can post the open questions for the client as a comment on the epic.

Built for Atlassian Codegeist 2026 on Forge.

---

## Features

- **Brief analysis:** goals, in scope and out of scope, assumptions, risks and unclear points.
- **Preview before anything is written:** epic title, 5–10 user stories, Fibonacci story points, acceptance criteria and a points total. Nothing is created until you say yes.
- **One-step creation:** the epic and its stories are created together, with stories linked to the epic.
- **Works in both project styles:**
  - Team-managed projects use the `parent` field.
  - Company-managed projects use `parent`, or fall back to the legacy Epic Link field. The Epic Name field is filled automatically when it's required.
  - Story points go into "Story point estimate" or "Story Points", whichever is on the create screen. If neither is, the estimate goes into the description.
  - If the project has no Story type, it uses Task instead.
- **Client questions:** posted as one formatted ADF comment on the epic, ready to forward.
- **Clear errors:** every action returns a structured `error.code`, `message` and `hint`. The agent tells you what went wrong and what to do next.
- **Least privilege:** only `read:jira-work` and `write:jira-work`, and every call runs as the user, so Jira's own permissions always apply.

## Architecture

```
 Rovo chat ──► rovo:agent "BriefToBacklog"  (prompt: resources/agent/prompts/agent-prompt.txt)
                    │  analyses the brief and shows a preview (LLM only, no writes)
                    │
                    ├─ action list-projects            (GET)    ─► listProjectsFn
                    ├─ action create-epic-with-stories (CREATE) ─► createEpicFn
                    └─ action post-client-questions    (CREATE) ─► postQuestionsFn
                                                                    │
                                          src/index.js handlers ◄───┘
                                          src/jira.js   asUser() REST client and field discovery
                                          src/adf.js    Atlassian Document Format builders
                                          src/errors.js structured { ok:false, error } results
                                                                    │
                                                         Jira Cloud REST API v3
```

### Jira calls

| Action | REST calls (all `api.asUser()`) | Scope |
|---|---|---|
| list-projects | `GET /rest/api/3/project/search?action=create&expand=issueTypes` | read:jira-work |
| create-epic-with-stories | `GET /project/{key}`, `GET /mypermissions?permissions=CREATE_ISSUES`, `GET /issue/createmeta/{key}/issuetypes/{id}`, `POST /issue` (epic), `POST /issue/bulk` (stories), `GET /serverInfo` (for links) | read:jira-work, write:jira-work |
| post-client-questions | `GET /issue/{key}`, `POST /issue/{key}/comment` | read:jira-work, write:jira-work |

### How stories are linked to the epic

1. Read the story type's create metadata.
2. If `parent` is on the create screen, or there's no Epic Link field, set `parent: { key: EPIC }`. Team-managed projects always use this path.
3. Otherwise set the Epic Link custom field.
4. If Jira rejects the parent link or the story points field for any story, retry that story once with the other strategy.

Before creating anything, the app checks for required fields it can't fill. If it finds any, it stops, so you never end up with a half-made backlog.

### Error codes returned to the agent

| Code | Meaning |
|---|---|
| `INVALID_PROJECT_KEY` | Input isn't shaped like a project key |
| `PROJECT_NOT_FOUND` | Project doesn't exist, or the user can't see it |
| `NO_PERMISSION` / `NO_CREATE_PERMISSION` | The user lacks Browse, Create Issues or Add Comments permission |
| `MISSING_EPIC_TYPE` / `MISSING_STORY_TYPE` | The project has no epic-level or standard issue type |
| `REQUIRED_FIELDS_UNSUPPORTED` | The project requires custom fields the app can't fill. Nothing is created |
| `INVALID_STORIES_JSON` / `INVALID_QUESTIONS_JSON` / `TOO_MANY_STORIES` | Bad action input |
| `EPIC_CREATE_FAILED` | Jira rejected the epic. Nothing is created |
| `SOME_STORIES_FAILED` / `STORIES_FAILED` | The epic exists, but some or all stories failed (`partial: true`) |
| `ISSUE_NOT_FOUND`, `COMMENT_FAILED`, `JIRA_ERROR`, `UNEXPECTED_ERROR` | Other failures |

Rovo action inputs can only be `string`, `integer`, `number` or `boolean`. So `stories` and `questions` are passed as JSON array strings and checked on the server. JSON wrapped in ```` ``` ```` fences is accepted too.

## Install

You need:

- Node.js 22.23.4+, 24.22.1+ or 26.12.1+. Forge CLI 16 refuses older versions.
- An Atlassian developer site with Jira and Rovo enabled. A free one is at <https://go.atlassian.com/cloud-dev>.
- An API token from <https://id.atlassian.com/manage/api-tokens>.

```powershell
npm install
npx forge login            # paste your email and API token
npx forge register         # writes this app's id into manifest.yml
npx forge lint
npx forge deploy
npx forge install --product jira --site <your-site>.atlassian.net
```

After `forge install`, open **Rovo chat** on your site, choose **Agents**, then **BriefToBacklog**. The first action run asks you to allow the app to access Jira for your account.

To change the code: `npx forge deploy` again. For live logs, run `npx forge tunnel` or `npx forge logs`.

Run the unit tests. They mock Jira, so you don't need a site:

```powershell
npm test
```

## Demo script (about 3 minutes)

**Setup:** create a team-managed Scrum project with key **SCRUM** (a new Jira site, including a Forge demo site, creates one for you), and optionally a company-managed project with key **OPS**.

1. Open Rovo chat, pick **BriefToBacklog**, and click the **Turn this brief into an epic** starter.
2. Paste:

   > Hi! We're Green Leaf Clinic, 3 physios in Leeds. Our site is an old WordPress thing and patients keep calling to book, which eats our mornings. We'd like something modern where patients can book and pay a deposit online, get reminders, and we can see the day's schedule on a tablet. Should work with our Google Calendars. Budget around £8k, ideally live before the spring rush in March. Oh and it should be fast and look nice. — Priya
   >
   > Project: SCRUM

3. The agent checks SCRUM with **list-projects**, then shows the goals, scope, assumptions and risks. It previews an epic with about 8 stories (booking flow, deposit payments, email/SMS reminders, Google Calendar sync, staff schedule view, content migration, hosting/CI, analytics), each with points and acceptance criteria. It also lists open questions, such as which payment provider, SMS vs email, cancellation policy and who migrates content.
4. Say: *"Make the reminders story 3 points and drop analytics."* The agent updates the preview.
5. Say: *"Yes, create it."* The agent calls **create-epic-with-stories** and replies with a table of linked issue keys and the points total.
6. Say: *"Yes, post the questions."* The agent calls **post-client-questions**. Open the epic to show the formatted comment.
7. **Error handling:** try *"Create the same thing in project ZZZ"*. The agent explains the project doesn't exist and lists the projects you can use.
8. Optional: repeat in **OPS** to show company-managed linking and the Task fallback.

## Project layout

```
manifest.yml                         rovo:agent, 3 actions, 3 functions, scopes
resources/agent/prompts/agent-prompt.txt   agent instructions
resources/agent/icon.svg             agent avatar
src/index.js                         action handlers
src/jira.js                          asUser REST client, issue type and field discovery
src/adf.js                           ADF builders and a plain-text-to-ADF converter
src/errors.js                        structured error results
test/                                node:test suite with a mocked @forge/api
```
