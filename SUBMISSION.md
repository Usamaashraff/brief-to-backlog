# Codegeist 2026 submission: BriefToBacklog

Paste-ready text for the Devpost form. Fill in the `<…>` placeholders before submitting.

- **Category:** Apps for Business Teams
- **Bonus prize:** Best Agents, Rovo/Assignable agents (uses the `rovo:agent` module, plus three `action` modules)
- **App ID:** `ari:cloud:ecosystem::app/42c7eba7-f245-46ea-9830-8d63f8ef36ca`
- **Installation link:** https://developer.atlassian.com/console/install/42c7eba7-f245-46ea-9830-8d63f8ef36ca?signature=AYABeEO117cnUc8W67gcVOU4dl0AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBCiWV%2BxYaMJq%2BfDsKSBAGbAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDJwMzeG8ssUc7uxwaQIBEIA7HS7p3Dfc%2FFYi%2F5AxerHnEmTJD15h0YxhyeheF4iLZL0FUMVeTqSQdLFeIjRot%2BKvqw0RrQM4wtuw75kAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHOklCKaj%2FfnqhnnYDHUihDAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQM1ReVfS3BGymHtzpSAgEQgDuuCebp2gSsZkJQjoETuqcaiAsR9CUwDgg1dJy1Uht8wECfuu%2BXlf%2BTQnglClnRVrgMPJfrVYgLGLU4QQAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAc9gEOj7vLBQmdZR9YXnSQcAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzv4rbFxROkNjLNjV0CARCAO0NRHaWBB%2FsCRL70dWe0FOXkRCBVykmzB7w6li%2FRAlG8JG6NpqpM%2BqnsH9KVNAYSN%2B4XsnoA%2BatyUX1xAgAAAAAMAAAQAAAAAAAAAAAAAAAAALjrPtEtn5%2FHzM4cQ5Fja%2Fj%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIJ9dSflyQUThnzZ0zNTmNIU9nbb9dUNkiwCkfzSVgWS5KsT78s7jPYrWIegpFnOTk17DckQUL66QwsF6%2BQZdRPV7o%3D&product=jira
- **Demo video:** https://youtu.be/LqBvpJ2o7PA
- **Code:** https://github.com/Usamaashraff/brief-to-backlog
- **Privacy policy:** https://gist.github.com/Usamaashraff/c0ed5b09a26af058e2de6474f25c931b

---

## Tagline

Paste a messy client brief into Rovo and get a ready-to-work Jira epic: estimated stories, acceptance criteria and the questions to send the client back.

## Inspiration

Agencies, freelancers and in-house delivery leads all start a project the same way. A client sends a rambling email, an Upwork post or a call transcript. Someone spends an hour or two turning it into a backlog. Scope, assumptions and gaps get lost along the way. Then the missing questions show up mid-sprint as scope creep. We wanted that first hour to take two minutes, while keeping a human firmly in control.

## What it does

BriefToBacklog is a Rovo agent for Jira.

1. **Paste a brief and name a project.** The agent checks the project key against the projects you can actually create issues in.
2. **It analyses the brief.** It pulls out goals, what's in and out of scope, assumptions (clearly marked as assumptions), risks, and everything vague or missing.
3. **It previews before writing anything.**
   - Epic title.
   - 5–10 user stories, each with testable Given/When/Then acceptance criteria and Fibonacci story points.
   - A points total.
   - A list of specific questions for the client.

   You can refine the preview in plain language, for example "make reminders 3 points, drop analytics".
4. **It creates everything after an explicit yes.**
   - The epic and its child stories, already linked.
   - Acceptance criteria as checklists in each story's description.
   - Estimates in the project's story points field.
5. **It closes the loop with the client.** On request, it posts the open questions as one formatted comment on the epic, ready to forward.

It also answers "What should I ask the client?" for a brief on its own, without creating anything.

## How we built it

- **Forge, all hosted on Atlassian.** There are no external services, no egress and no stored data.
- **One `rovo:agent` with three `action` modules:**
  - `list-projects` (GET): validates the project key and reports each project's style and whether it has Epic and Story types.
  - `create-epic-with-stories` (CREATE): creates the epic, then all stories in one bulk call.
  - `post-client-questions` (CREATE): posts an ADF comment on the epic.
- **Every Jira call uses `api.asUser()`.** Jira's own permissions always apply, and the app can never create something the user couldn't create by hand.
- **Least privilege:** only `read:jira-work` and `write:jira-work`.
- **Handles both Jira project styles:**
  - Before creating anything, it reads the create-screen metadata for each issue type.
  - Stories are linked with `parent`. If a company-managed project rejects that, the story is retried with the legacy Epic Link field.
  - It fills Epic Name when a project requires it.
  - It finds whichever story points field is on the create screen: "Story point estimate" or "Story Points".
  - It falls back to Task when a project has no Story type.
- **It never half-builds a backlog.** If a project requires custom fields the app can't fill, it stops before creating anything and says which fields they are.
- **Structured errors for the agent.** Every action returns a code, a message and a hint, such as `PROJECT_NOT_FOUND`, `NO_CREATE_PERMISSION`, `MISSING_STORY_TYPE` or `SOME_STORIES_FAILED`. The agent can explain the problem and suggest the next step instead of failing silently.
- **Tested.** A `node:test` suite with a mocked Forge API covers team-managed and company-managed projects, parent-link fallback, partial failures, every error code, and LLM quirks such as JSON wrapped in code fences.

## Challenges we ran into

- **Rovo action inputs are scalars only.** Stories and questions travel as JSON strings, so the parsing had to be strict but forgiving: it validates, tolerates code fences, and accepts one question per line.
- **Jira's epic linking differs between project styles.** Discovering fields at runtime and retrying with the other strategy kept that out of the user's way.
- **Keeping the LLM from writing too early.** The agent prompt requires a preview and an explicit confirmation, and the create action's description repeats the rule.

## Accomplishments we're proud of

- A real end-to-end flow from an unstructured email to a linked, estimated, testable Jira epic in about two minutes.
- Works on both team-managed and company-managed projects without any setup.
- Clear errors, plus a guarantee that nothing gets half-created.

## What we learned

- **Design the agent around the confirmation, not the output.** The most important part of the prompt is what the agent must *not* do: never write to Jira before a preview and an explicit yes. Rovo adds its own review card before every CREATE action, and the two layers together make the agent feel safe to use on a real backlog.
- **Action descriptions are part of the prompt.** Rovo picks actions from their descriptions, which are capped at 255 characters, so every word has to say when to call the action, and when not to.
- **Return errors the model can reason about.** Structured `{code, message, hint}` results let the agent tell the user "ZZZ doesn't exist, here are the projects you can use" instead of failing silently.
- **Jira is many Jiras.** Team-managed and company-managed projects link epics differently and use different story points fields, so the app reads create-screen metadata at runtime instead of hard-coding field IDs.
- **ADF is worth it.** Building comments and descriptions in Atlassian Document Format gives native panels, numbered lists and checklists that look like a person wrote them.
- **Forge demo sites make testing easy.** `forge site provision` gave us a free Jira site with Rovo, which is how we tested the full flow end to end.

## What's next

- Link to a Confluence page: create a project brief page next to the epic.
- Scope-change tracking: compare the epic against its original baseline and draft a change request when stories are added later.
- A reusable `rovo:skill`, so other agents can call "brief to backlog" as a tool.
- Publish to the Atlassian Marketplace.

## How it meets the technology requirement

BriefToBacklog is a Forge app with a manifest that declares one `rovo:agent` module, three `action` modules and three `function` modules on the `nodejs24.x` runtime. It works with Jira through the Jira Cloud REST API v3 from Forge functions, and with Rovo through the agent and actions. It runs entirely on Atlassian infrastructure: no egress and no external services.

---

## Testing instructions for judges

**Requirements:** a Jira Cloud site with **Rovo activated**. Forge demo sites from `forge site provision` include Rovo.

1. **Install:** open the installation link above, choose your site and select **Jira**, then approve the `read:jira-work` and `write:jira-work` scopes.
2. **Create a test project:** in Jira, create a project with key **WEB**. Any template works. Team-managed Scrum is the quickest.
3. **Enable the agent:** in Jira, click **Chat** (Rovo) in the top bar. Open the agent selector, go to **Browse Agents**, search **BriefToBacklog**, click **Enable**, then select it.
4. **Generate a preview:** click the **Turn this brief into an epic** starter and paste:

   > Hi! We're Green Leaf Clinic, 3 physios in Leeds. Our site is an old WordPress thing and patients keep calling to book, which eats our mornings. We'd like something modern where patients can book and pay a deposit online, get reminders, and we can see the day's schedule on a tablet. Should work with our Google Calendars. Budget around £8k, ideally live before the spring rush in March. Oh and it should be fast and look nice. — Priya
   >
   > Project: WEB

   Expect goals, scope, assumptions, risks, 5–10 estimated stories with acceptance criteria and client questions. Nothing is created yet.
5. **Refine it:** type `Make the reminders story 3 points and drop analytics.` The preview should update.
6. **Create it:** type `Yes, create it.` You should get links to the epic and stories. Open the epic to see the linked child stories, acceptance-criteria checklists and points.
7. **Post the questions:** type `Yes, post the questions.` A numbered comment should appear on the epic.
8. **Error handling:** type `Create the same thing in project ZZZ`. The agent should explain that the project doesn't exist and list valid projects.
9. **Questions only:** in a new chat, click **What should I ask the client?** and paste any brief.

On first use, Rovo may ask you to let the app access Jira for your account. Click **Allow**.
