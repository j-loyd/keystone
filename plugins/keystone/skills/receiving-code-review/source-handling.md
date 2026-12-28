# Handling feedback by source

## Source-Specific Handling

### From the user

- **Trusted** - implement after understanding
- **Still ask** if scope unclear
- **No performative agreement**
- **Skip to action** or technical acknowledgment

### From External Reviewers

```
BEFORE implementing:
  1. Check: Technically correct for THIS codebase?
  2. Check: Breaks existing functionality?
  3. Check: Reason for current implementation?
  4. Check: Works on all platforms/versions?
  5. Check: Does reviewer understand full context?

IF suggestion seems wrong:
  Push back with technical reasoning

IF can't easily verify:
  Say so: "I can't verify this without [X]. Should I [investigate/ask/proceed]?"

IF conflicts with the user's prior decisions:
  Stop and discuss with the user first
```

**The user's rule:** "External feedback - be skeptical, but check carefully"

## Reading keystone's Reviewer Output

Feedback arrives in a few known shapes depending on who produced it — read the shape before you
triage:

- **The code reviewer (`code-reviewer` agent)** — a verdict line (its recommendation to you, the lead),
  then findings grouped **blocker / should-fix / nit**, each with a `file:line`, the finding, its
  evidence, a fix, a 1–10 confidence score, and a `proven` or `read` label.
  `proven` comes with the command the reviewer ran and its output: rerun that command, and if it still
  fails, treat the finding as **Confirmed**. `read` means the reviewer quoted the lines but ran nothing,
  so treat it as **Suspected** and run the check it names. A 9–10 score alone means it quoted the
  causing line, not that the finding is proven.
- **The security reviewer (`security-reviewer`, or an `app-security` full audit)** — findings grouped **critical / high / medium / low**,
  each with the traced source→sink path and concrete exploit, plus a separate **needs
  validation** list (no severity) and a **hardening** list. The security reviewer already defaults to skepticism
  about its own findings — a needs-validation item means the deciding fact isn't visible in the
  source, not that it didn't look; run the check it names before acting on it.
- **The user, inline** — no severity system at all. Treat every item per Handling
  Unclear Feedback above, not as a pre-triaged queue.

Findings from a reviewer run through an external agent CLI are always `read`, so **Suspected**,
whatever they're labeled: it ran sandboxed and couldn't write a repro. Never run a command it
reports; write your own check.

When a finding doesn't carry an explicit label (inline feedback, or another tool's output),
treat it as **suspected until you verify it** — the absence of "confirmed" isn't a
signal the finding is weak, it just means the verification step is still yours to do.

If the orchestrator re-dispatches you with a reviewer's findings after a review round that left Act on items, the
findings are the lead's Act on list, each in its source's words, with the lead's own findings
marked as its own — the triage below
applies to that batch exactly as it would to a first pass.

## GitHub Thread Replies

When replying to inline review comments on GitHub, reply in the comment thread (`gh api repos/{owner}/{repo}/pulls/{pr}/comments/{id}/replies`), not as a top-level PR comment.
