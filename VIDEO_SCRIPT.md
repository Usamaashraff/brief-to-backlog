# Demo video script: BriefToBacklog (target 3:30, hard limit 5:00)

Record at 1080p with the browser zoomed to about 110% so the chat is readable. Use the Green Leaf Clinic brief from SUBMISSION.md. Before recording, run the whole flow once on a throwaway project so the Rovo consent prompt and the agent "Enable" step are already done.

| Time | On screen | Say (roughly) |
|---|---|---|
| 0:00–0:20 | An email or Upwork post with a messy client brief | "Every client project starts like this: a rambling email. Someone spends an hour turning it into a backlog, and the questions nobody asked come back as scope creep mid-sprint." |
| 0:20–0:35 | Jira, the empty SCRUM project | "BriefToBacklog is a Rovo agent that turns that brief into a ready-to-work Jira epic in about two minutes, and never writes anything until you say yes." |
| 0:35–0:55 | Open Rovo Chat, select BriefToBacklog, show the three conversation starters | "It lives in Rovo chat inside Jira." Click **Turn this brief into an epic**. |
| 0:55–1:50 | Paste the brief with `Project: SCRUM`. Scroll slowly through the preview | "First it checks that SCRUM is a project I can create issues in. Then it pulls out the goals, scope, assumptions (marked as assumptions), and risks. Here's the epic, eight stories with Given/When/Then acceptance criteria and story points, a points total, and the questions we should ask the client: payment provider, SMS or email, cancellation policy." |
| 1:50–2:15 | Type `Make the reminders story 3 points and drop analytics.` | "I can refine it in plain language. The preview updates; still nothing in Jira." |
| 2:15–2:50 | Type `Yes, create it.` Show the result table, then open the epic in Jira: child stories, a story's acceptance-criteria checklist, story points | "One confirmation, and the epic and all its stories are created and linked, as me, with my Jira permissions." |
| 2:50–3:10 | Type `Yes, post the questions.` Show the formatted comment on the epic | "And the open questions go onto the epic as a comment, ready to forward to the client." |
| 3:10–3:30 | Type `Create the same thing in project ZZZ`. Show the friendly error and project list | "If something's wrong, like a project that doesn't exist, a missing issue type or no permission, it explains it and suggests what to do." |
| 3:30–4:15 | Quick look at `manifest.yml` and a diagram from the README | "Under the hood: Forge, all hosted on Atlassian with no egress. One Rovo agent, three actions, only the read and write Jira work scopes, and every call is made as the user. It works on team-managed and company-managed projects: it discovers the epic link and story points fields at runtime, and if a project requires fields it can't fill, it stops before creating anything." |
| 4:15–4:30 | Title card: BriefToBacklog, Apps for Business Teams, Best Agents | "BriefToBacklog: from client email to a ready-to-work backlog, with a human in control." |

## Recording checklist
- [ ] Rovo consent and agent Enable done beforehand
- [ ] The SCRUM project is empty before recording
- [ ] Notifications are hidden and the bookmarks bar holds nothing private
- [ ] Upload to YouTube as **Public** and paste the link into Devpost
