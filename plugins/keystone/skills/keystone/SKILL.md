---
name: keystone
description: Pick the right keystone command for what you're doing — reads every keystone skill's own description, then recommends one (two at most) with the exact command to type and what usually comes next. Use when the user runs /keystone, with or without a situation, or asks for the full list.
argument-hint: "[optional: what you're trying to do, or \"list\"]"
disable-model-invocation: true
---

# Keystone — which command do I want?

Situation: **$ARGUMENTS**. If it's empty, read the situation from the session: what the user is
working on, what git shows as open, and what just happened.

1. **Read the map from source, not memory.** Read the `description:` and `argument-hint:` of
   every skill in this plugin (the sibling folders of this one, `../*/SKILL.md`). The
   descriptions own what each skill does; this file keeps no copy. Every skill can be typed as
   `/<name>` (`/keystone:<name>` if another plugin has the same name); one with
   `disable-model-invocation: true` is user-only, one whose description says "Ask first" is offered
   when it fits but needs the user's yes, and the others also start on their own when relevant. The agents are dispatched by skills; don't recommend one directly.
2. **Recommend one, two at most.** For each, give the exact command with its argument filled in
   from the situation, one line on why it fits better than its nearest neighbour, and what
   usually comes next. Ask one question only when two skills fit equally and the answer picks
   between them.
3. **If nothing fits, say so.** Name what does: a Claude Code built-in (`/review`,
   `/code-review`, `/simplify`) or just asking for it. Don't stretch a skill to fit.
4. **Stop.** You can't start a user-only skill: tell the user what to type. Any other you can run
   if they say go.

Given "list", show every skill with its one-line purpose, user-only ones first, then ask-first, and stop.

## The usual paths

The order the descriptions don't carry (illustrative, not a script):

- **A new feature:** `/setup` once per repo, then `/spec` (it runs the `/clearance` check
  itself and ends in tickets), `/implement`, `/preflight`. `/clearance` alone answers only
  "do we need this?".
- **A doc to build from:** `/challenge` before `/spec` or `/implement` trusts it.
- **Something broke:** just ask for the root cause and a fix with a regression test, then `/preflight`.
- **Stopping mid-task:** `/handoff`, then `/clear`, then `/pickup` in the fresh session.
- **Done for now:** `/wrap`. A mistake agents keep repeating goes to `/correct`; if it was
  only ever corrected in chat, `/wrap` it first so `/correct` can find it.
- **Repo health:** `/audit` (over-engineering and deferred shortcuts), `/app-security` (security; ask for a full audit to get one).
