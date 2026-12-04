---
name: wrap
description: End a work session by saving what would otherwise be lost — one question, a candidate list, and the user picks what to keep (repo lessons, decisions, corrections, drops, open items). Use when the user is calling it a day, at a natural stopping point after a fix or feature lands, or to note what is worth remembering.
argument-hint: "[optional: a specific lesson or focus]"
---

# Wrap — what from this session is worth keeping?

`/handoff` is for stopping mid-task. `/wrap` is for when the session's work is done. If
**$ARGUMENTS** names a lesson or focus, start there.

## 1. Ask one question, then write the candidates down before asking the user anything

"What from this session would be lost when it ends or compacts, and is worth keeping?" Skip
anything a file, commit, ticket, or memory already holds, and anything that only mattered to
this chat. Write the candidate list to a scratch file first, so a compaction mid-question
loses nothing. Delete it once the picks are saved.

```bash
R="${CLAUDE_PLUGIN_ROOT}"; [ -f "$R/hooks/learnings.js" ] || R="${PLUGIN_ROOT}"
LF="$(node "$R/hooks/learnings.js" --path)"   # this repo's lessons file; empty outside a git repo
S="${LF%.md}.wrap-scratch.md"; [ -n "$LF" ] || S="${TMPDIR:-/tmp}/keystone-wrap-scratch.md"
META="${KEYSTONE_LEARNINGS_DIR:-$HOME/.claude/keystone/learnings}/_keystone-meta.md"
mkdir -p "$(dirname "$S")" "$(dirname "$META")"
EOT="KS_$(od -An -N8 -tx1 /dev/urandom | tr -d ' \n')"   # heredoc terminator no saved text can contain
echo "R=$R"; echo "LF=$LF"; echo "S=$S"; echo "META=$META"; echo "EOT=$EOT"
```

Use the printed values from here on; shell variables don't carry over to the next command.
`LF` is `keystone/lessons.md` inside the repo's git dir (usually `.git/`), which git never
commits; `META` lives under `~/.claude`. Either can sit outside an active `/guard` freeze, which
denies Edit/Write there, so write through Bash instead (freeze fences Edit/Write, not Bash). Every heredoc uses the printed
`EOT` as its quoted terminator, so no line of saved text can end it and run as shell. Scratch
notes: `cat >> "<S>" <<'<EOT>'`. Save a picked entry only with `--append`, one entry per call
(`--meta` for the `META` inbox). It reads stdin, writes only to the computed `LF` or `META`
file, and refuses anything that isn't one entry in the shape below (heading first, a
`**Triggers:**` line, at most 2,000 chars):

```bash
node "<R>/hooks/learnings.js" --append <<'<EOT>'
## <YYYY-MM-DD> — [<type>] <short title>
...
<EOT>
```

Rewriting an existing entry under a freeze needs the freeze lifted (`/guard off`); say so
instead of working around it.

## 2. Kinds of candidate, and where each one goes

- **Unfinished work.** Don't record task state here. Tell the user there's unfinished work
  and to run `/handoff`.
- **Decisions and their reasons** go to the spec, an ADR (`docs/adr/`), or the project notes.
  When the user overruled an agent on how an initiative should go, propose the rule for the
  outcome doc's `## Overrules` (`docs/outcomes/`) too, so every later spec and review applies it.
- **Hard-won facts**, things you learned by testing or investigating, go to the `LF` file,
  which every worktree of the repo shares and git never commits (outside a git repo there is
  none; use memory). The
  SessionStart hook re-surfaces entries only in this shape:

  ```markdown
  ## <YYYY-MM-DD> — [<Decision|Lesson|Pattern|Surprise>] <short title>
  <the fact, imperative where it's a rule; 1–3 lines>
  **Evidence:** <the command, file, error, or commit that showed it>
  **Triggers:** <1–3 of: auth · migrations · money · llm-prompt · api · db · caching · testing · build-deploy · config · security · perf · ui · deps · process, plus optional path globs>
  ```

  Facts that apply across projects go to memory instead. Facts about **keystone itself** go to the `META` file, in the same entry shape
  (`--append --meta`): a skill that should have fired, guidance that was wrong, a gate that was
  just noise. Write those generalized, with no client, repo, or project names, because that inbox feeds a public repo.
- **Corrections** to a stale note: quote the old text, give the new text, and say what proved
  it (a command or file, with the date). Mark it `unchecked` if nothing in this session backs
  it.
- **Drops**: notes that are now wrong or obsolete. Propose deleting them, not just rewording.
  When a lesson was replaced but part of it still holds (or its history matters), propose
  superseding it instead: append ` — SUPERSEDED <YYYY-MM-DD>` to its heading and add a
  `**Superseded:** <what replaced it, and what still holds>` line. The SessionStart hook then
  lists it by title only and never injects it in full.
- **Unanswered questions** that came up this session and were never resolved.
- **External pointers**: URLs, ticket IDs, PRs.
- **Rules**: propose one only if the agent would decide differently without being told. If a
  type, test, lint rule, hook, or permission could catch the mistake, propose that check
  instead of prose; a check is paid for once, and a written rule is re-judged on every diff.
  Propose rules as CLAUDE.md/AGENTS.md edits, or as a global `~/.claude/INSTINCTS.md` entry
  with an evidence-backed confidence and a retirement condition ("retire once lint rule X
  exists"). Never write a rule without asking. If the mistake is already on record (a lesson,
  instinct, or rule that was broken again), it's a repeat and prose has already failed:
  suggest `/correct` for that class instead of another written rule.

Every candidate names the real thing that taught it. If you can't point to what happened, it's
a guess, so drop it.

## 3. Verify any claim about state

Check every "done / pushed / merged" with git first (`git status`, `git log @{u}..`), and
record it with an identifier and date: "pushed a1b2c3, checked 2026-11-07", never a bare "done".

## 4. The user picks

Show one multi-select list of the candidates, each with its destination. Save only what the
user picks, and update an existing note rather than adding a duplicate. Never save secrets:
write `<REDACTED>` in place of any token, key, password, or credentialed URL, in the scratch
file too. Then delete the scratch file (the guard asks first, since it sits under `~/.claude`)
and say what was saved where.

If nothing qualifies, say so in one line and stop.
