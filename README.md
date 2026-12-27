# keystone

> The central piece my Claude Code setup depends on — one repo-agnostic kit that travels
> to every project.

keystone is a single installable Claude Code plugin that bundles **one winner per
capability** across four layers:

- **Build pipeline** — `/spec` → tickets → `/implement`, with a "do we need this at all?" check
  (`/clearance`), outcome docs every step is judged against, and an over-engineering gut check;
  worktrees, verification, review.
- **Domain language** — a GLOSSARY.md glossary + ADRs, grilling, deep-module design vocabulary.
- **Explicit workflows** — challenge, qa, cso, investigate, preflight, wrap.
- **Harness & judgment** — tiered model routing, security review, and the
  instinct/memory/security-hook harness.

What Claude Code now ships itself, keystone no longer duplicates: bare `/review`, `/simplify`,
`/code-review`, and `/security-review` are **Claude Code built-ins**. keystone's own reviewer
is the `code-reviewer` agent, which `/preflight` dispatches as its review gate and whose findings it then judges.

Design is intentionally **out of scope** — the `impeccable` suite stays a separate plugin.

## What's inside

```
plugins/keystone/
├── skills/      36 skills: 20 model-invocable (verification + agent/loop design + domain language + security +
│                challenge/audit + git + wrap/pickup) and 16 user-only (keystone, spec, clearance, to-tickets, implement, setup, preflight,
│                qa, cso, investigate, debt, handoff, guard, onboard-codebase, brief, correct — no context cost until you run them)
├── agents/      the crew: implementer · code-reviewer · security-reviewer
├── hooks/       instincts.js · guard.js (+ guard-state.js, patch-paths.js) · scan.js · notify.js · learnings.js + hooks.json
└── templates/   handoffs/README.md (the continuity index seed)
templates/       INSTINCTS.md · MEMORY.md · GLOSSARY.md · adr/
```

### Slash commands

Every workflow is a skill (there is no `commands/` directory since 1.0). The user-only ones load
nothing into context until you type them; the model can't start them on its own.

| Group       | Skills                                                                                                                                          |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Start       | `/keystone` — not sure which command? It reads every skill's description and recommends one, with what usually comes next. `/keystone list` shows them all |
| Build       | `/spec` (idea → spec → tickets) · `/clearance` (do we need to build this? retire, reuse, extend, platform, merge, or build the minimum, with evidence) · `/to-tickets` · `/implement` (tickets → integration branch) · `/setup` (tracker + domain docs, once per repo) · `/challenge` (fresh-eyes assumption red-team) |
| Review & QA | `/qa` · `/cso` · `/investigate` · `/debt` (deferred-shortcut ledger) · `/audit` (whole-repo over-engineering scan) · `/onboard-codebase` |
| Ship        | `/preflight` (never auto-commits; dispatches adversarial `code-reviewer` agents, two in parallel for high-risk changes, then judges their findings itself; pins the result to the exact staged tree and re-reviews every fix). Named so it doesn't collide with Claude Code's built-in `/ship`, which commits, pushes, and opens a PR |
| Communicate | `/brief` — turn a spec, PR, or the session's work into a one-page plain-English brief for a business reader, leading with what you need from them (approve, choose, or FYI) |
| Continuity  | `/handoff` (resume note, mid-task) · `/pickup` (resume) — the blessed `/handoff` → `/clear` → `/pickup` flow                                   |
| Wrap-up     | `/wrap` — end of a session: one question, a candidate list, you pick what to save (repo lessons, decisions, corrections, drops). The model may offer it at natural stopping points. · `/correct` — turn a mistake agents keep repeating into a check that makes it impossible (structure → types → lint → test, prose last), proven to fail on a real past instance |
| Safety      | `/guard` — see below                                                                                                                            |

`/guard` modes (one skill; it replaces the separate freeze, careful, and unfreeze commands from 0.x):

| Run | Effect |
| --- | --- |
| `/guard` or `/guard on [dir]` | fence Edit/Write to `dir` (default: current directory) **and** confirm destructive shell commands |
| `/guard freeze [dir]` | fence edits only |
| `/guard careful [on\|off]` | destructive-command confirmation only |
| `/guard off` | lift both (always asks first) |
| `/guard status` | show the current state |

### How to build a feature: `/spec`

`/spec <idea>` is the one entry point. It pauses for your OK between steps:

1. **Understand** — if the idea is fuzzy, a grilling interview (answers are written into the spec
   as they arrive, so a compaction loses nothing). On a project already underway it first reads
   the docs and history, then opens with contradicting decisions and never-decided areas. It also
   finds the initiative's outcome doc (`docs/outcomes/`), or offers to write one through grilling.
   - **Look past the obvious version** — shows what the ask settles for, the full version if effort
     weren't the limit, what it would need, and how you'd prove it worked. You pick; small fixes skip it.
   - **Do we need to build it?** — before any solution, a fresh subagent walks the `/clearance`
     ladder: retire, reuse, extend, a platform built-in, merge with other work, or build the
     minimum, each verdict backed by evidence. Retire or merge ends the spec there.
2. **Write the spec** — starting from the rung it took. It answers the outcome doc's decision
   tests and has a **Cheapest path** section: per capability, the existing module, the package or
   service (legitimacy- and live-repo-checked), or the minimum build with its appetite and
   no-gos. Plus the security questions that apply.
3. **Over-engineering gut check** — six one-line answers; whatever fails gets cut. Bigger specs
   get offered `/challenge`.
4. **Tickets** — tracer-bullet slices with blocking edges, as local files under
   `.scratch/<feature>/issues/` by default (GitHub, GitLab, or Linear via `/setup`).
5. **`/implement`** — an integration branch, one implementer subagent per unblocked ticket in its
   own worktree, merge as each lands, a final `code-reviewer` pass and a re-review of its fixes. It never pushes or merges to
   main unasked. Without subagents it works the tickets one at a time; re-running it resumes from
   the frontier.

### Workflow defaults baked in

- **No surprise commits** — `/preflight` prepares everything and stops for an explicit go-ahead;
  `/implement` commits only to ticket and integration branches and never pushes or merges to
  main unasked.
- **Cost tiers** — the implementer runs on the mid tier (`model: sonnet`), the code and security
  reviewers on the high tier (`model: opus`), and `/implement` escalates a BLOCKED ticket once to
  the top tier (`fable`) before handing it to you. These are Claude Code's floating aliases, which
  track the current model in each tier; keystone never pins a model ID or a price. If your account
  lacks a tier, Claude Code falls back to the newest model you can use in that family, or to the
  parent's model (on Microsoft Foundry it errors instead). To force one model for every subagent, set `CLAUDE_CODE_SUBAGENT_MODEL` plus
  `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1`. The ladder, and how to resolve current IDs and prices for
  your own agent systems, live in `designing-agent-systems`. Codex setup is under
  [Model tiers on Codex](#model-tiers-on-codex).
- **Agent & loop design (first-class)** — `designing-agent-systems` (the design rubric +
  note before any agent code), and `long-running-agents` (iteration contract, stuck
  detection, budget enforcement on top of the harness's `/goal` / `/loop` / `/schedule`) —
  harness-neutral and model-agnostic.
- **Chrome MCP** — `/qa` drives the Claude in Chrome MCP tools, no browse daemon.
- **Security (first-class)** — three skills: `app-security` (OWASP 2025, source→sink
  methodology), `api-security` (full OWASP API Top 10:2023 — REST/GraphQL/webhooks), and
  `llm-security` (OWASP LLM Top 10:2025); the `security-reviewer` agent (traces +
  adversarially verifies, confirmed / needs validation), the `/cso` audit, and the always-on
  `scan.js` injection tripwire + `guard.js` secret/dangerous-sink blocks. The `code-reviewer`
  agent is **diff-aware** — git-history regression detection, blast-radius caller counts, and
  risk-scaled depth.
- **Instincts** — `INSTINCTS.md` rules fire at SessionStart via `guard.js`'s sibling
  `instincts.js`; `guard.js` enforces secret-file/dangerous-command blocks plus the
  opt-in freeze/careful boundary.
- **Deliberate continuity** — the blessed flow is **`/handoff` → `/clear` → `/pickup`**
  (deliberate, _not_ compaction-driven). `/handoff` writes a four-field resume note to
  `docs/handoffs/<date>.md` and appends a row to `docs/handoffs/README.md`, the repo continuity
  index; `/pickup` reads that index _first_ (recency + liveness aware) to resume the newest
  **open** handoff, and lists open tickets with their frontier. It is all plain files, so it works on Claude Code and Codex CLI alike —
  the SessionStart hook only adds a Claude-Code-only nudge after `/clear` (graceful degradation
  elsewhere). `docs/handoffs/README.md` is _this repo's_ task-state; `MEMORY.md` is your
  personal cross-project index.
- **Per-repo memory** — _surfacing_ is automatic (SessionStart `learnings.js` prints a 📓
  banner with this repo's newest lessons in full and every older one by title, with the file
  path so the agent can open any that bear on the task; entries marked `SUPERSEDED` are listed
  by title only. With none banked yet it prints a one-line nudge to `/wrap`). _Capture_ goes
  through `/wrap`, and you pick what is saved. Stored per repo but never committed:
  `.git/keystone/lessons.md` (inside the git dir, which git never commits, so client repos
  stay clean), shared by every worktree. A clone can't put a file there, so a cloned repo can't
  plant lessons. `KEYSTONE_LEARNINGS_DIR` keeps the old out-of-repo layout.
- **Durable codebase map** — `onboard-codebase` (brownfield) writes a committed
  `docs/codebase/` map (stack, architecture, structure, conventions, integrations, testing,
  concerns) via parallel mappers (optionally backed by a code-graph index), so a repo's shape
  is captured once instead of re-derived every session.
- **Named rigor techniques** — verification has a test-quality audit + wired/stub ladder (a
  green suite that proves nothing won't pass); `/investigate` states what it expects to see
  before each check and escalates to an architecture question after three failed fixes; `/spec`
  runs a need check, a package-legitimacy check, and an over-engineering gut check; `challenge` applies a
  pre-mortem, an assumption ledger, and a survivability score.
- **A crew of three agents** — `/implement` dispatches the `implementer` (the only one who
  edits code, failing test first) per ticket, then the `code-reviewer` (two in parallel for
  high-risk changes) reviews the whole integration branch, with the `security-reviewer` added for
  sensitive surfaces, and the fixes get one re-review. Reviewers report, never edit; the
  orchestrator judges their findings.

## Install

```bash
# from GitHub
/plugin marketplace add j-loyd/keystone
/plugin install keystone
```

### ⚠️ Avoid double-loading

keystone carries its own skills and harness hooks. After installing, to avoid duplicate
skills and double-firing hooks:

1. **Uninstall any standalone plugin whose skills keystone now carries** — in particular
   `mattpocock-skills` and `superpowers` — so the same skill isn't loaded twice. Anthropic's
   `security-guidance` plugin is not a duplicate: it adds edit-time warnings and a review when the
   session stops, alongside keystone's on-demand security skills. Keep it if you want both.
2. **Remove the hook entries from `~/.claude/settings.json`** that point at
   `~/.claude/hooks/{instincts,guard,scan,notify}.js` — keystone's `hooks.json` now
   provides them via `${CLAUDE_PLUGIN_ROOT}`. Leaving both wired makes the hooks fire twice.
3. keystone deliberately excludes design/UI — if you want that layer, pair it with a
   design-focused plugin (e.g. `impeccable`).

`INSTINCTS.md` still lives at `~/.claude/INSTINCTS.md` (per-machine); the copy in
`templates/` is just a seed for new machines.

## Companion plugins

### Cloudflare security-audit (optional, in keystone's marketplace)

keystone's marketplace lists Cloudflare's [`security-audit`](https://github.com/cloudflare/security-audit-skill)
skill (MIT) as a second, separate entry, pinned to a fixed commit. It is never installed or
enabled with keystone:

```bash
/plugin install security-audit@keystone
```

It brings a source-first **full-audit mode**: a coverage ledger, independent verification of
every finding, and schema-validated `findings.json` / `REPORT.md` artifacts. `/cso` offers to hand
off to it when it's installed, and adds what it leaves out: STRIDE, OWASP labels, rotate-first
secret handling, and the scanner sweep. keystone's rules override its supply-chain doctrine,
so third-party skills, plugins, and MCP servers stay in scope as a trust boundary. While a
`/guard` freeze is on, its default output directory (`~/security-audit-skill/`) is fenced off,
so lift the freeze for the run or pick a git-ignored directory inside the repo.

### Trail of Bits

keystone owns the **judgment layer** — stack-tuned + LLM security knowledge
(`app-security`, `api-security`, `llm-security`, `variant-analysis`) and the integration
glue (`/cso`, `security-reviewer`, `scan.js`). It deliberately does **not** ship thin
wrappers around external scanners. For the **tool-heavy / deep-research layer**, install
Trail of Bits' maintained skills (CC-BY-SA-4.0 — installed alongside, not vendored, so
keystone stays MIT):

```bash
/plugin marketplace add trailofbits/skills
/plugin install static-analysis              # run Semgrep/scanners + triage
/plugin install semgrep-rule-creator         # author custom Semgrep rules
/plugin install supply-chain-risk-auditor    # dependency / provenance audit
/plugin install differential-review          # deep diff-aware security review + adversarial-modeler
/plugin install agentic-actions-auditor      # external lens on agent action safety
```

How they fit together:

- `/cso` and `app-security` call into ToB's `static-analysis` + `supply-chain-risk-auditor`
  for the automated sweep; keystone does the stack-specific manual depth.
- `variant-analysis` (keystone) → hand off to ToB's `semgrep-rule-creator` to make a finding permanent.
- ToB's `differential-review` is the deep security diff pass; keystone's `code-reviewer` agent
  already carries the same _methodology_ for everyday reviews.
- ToB's `agentic-actions-auditor` complements keystone's `llm-security` agent-action audit.

Why the split: security rewards currency, and Trail of Bits maintains these against new
CVEs/techniques — better than keystone maintaining thin copies. keystone keeps what's
uniquely yours (your stack + LLM patterns + integration). The other ~30 ToB skills are
off-domain (smart contracts, C/C++, firmware, crypto) — skip them.

## Model tiers on Codex

The `model:` lines in keystone's agent files are Claude Code settings; Codex ignores them. On
Codex, define the crew as your own custom agents (TOML files in `~/.codex/agents/`), so each role
gets its own model. Fill in the models you use; keystone doesn't name them:

```toml
# ~/.codex/agents/implementer.toml
name = "implementer"
description = "Implements one ticket: failing test first, existing patterns, minimal diff."
developer_instructions = """<paste the body of keystone's agents/implementer.md>"""
model = "<your mid-tier model>"
model_reasoning_effort = "medium"
```

```toml
# ~/.codex/agents/code-reviewer.toml
name = "code-reviewer"
description = "Adversarially reviews a diff and returns evidence-backed findings with a recommended PASS/CONCERNS/FAIL verdict."
developer_instructions = """<paste the body of keystone's agents/code-reviewer.md>"""
model = "<your high-tier model>"
model_reasoning_effort = "high"
```

Or set one default for every subagent under `[agents]` in `~/.codex/config.toml`
(`default_subagent_model`, `default_subagent_reasoning_effort`). On Codex, escalating a blocked
ticket is up to you: re-run it with your top model.

## Updating

```bash
/plugin                                   # update keystone from the plugin manager, or:
claude plugin update keystone@keystone
```

**Then restart open sessions.** Harnesses resolve the plugin root at session start; an update
that swaps the installed version directory leaves already-open sessions pointing at a deleted
path. The bundled hooks degrade to a visible one-line notice (instead of failing) when that
happens — the fix is always to start a fresh session. Coming from 0.x, read the 1.0.0 migration
notes in [`CHANGELOG.md`](CHANGELOG.md).

**On Codex, re-approve the hooks after every release.** Codex upgrades git marketplaces on its
own at startup, so a new keystone release lands without you running anything. Codex also
fingerprints the whole plugin bundle, so any changed file revokes approval for every keystone hook.
Until you re-approve, each hook run fails its trust check and shows as "Hook failed", and the tool
call goes ahead anyway. The guard does not block anything in that state. To fix it, start a fresh
`codex` session and approve at the "Hooks need review" prompt, or run `/hooks`. If the upgrade
happened during that startup, the prompt may only appear on the next launch. `codex exec` has no
review step, so approve in the TUI first. Other Codex limits: a guard `ask` does not block, and
only `deny` does. `Notification` hooks don't run. The formatter and the injection scan don't fire
on `apply_patch` edits.

**The glossary is now `GLOSSARY.md`** (formerly `CONTEXT.md`). In a repo that still has
`CONTEXT.md`, keystone treats it as the glossary and offers the rename:
`git mv CONTEXT.md GLOSSARY.md` (and `CONTEXT-MAP.md` → `GLOSSARY-MAP.md`).

Maintaining keystone itself: edit skills in place and bump the version as a unit (see
`CLAUDE.md`). The skills are curated, so change them directly rather than re-syncing upstream.

## Credits

keystone stands on the shoulders of several MIT-licensed open-source projects — most notably
**[superpowers](https://github.com/obra/superpowers)** (Jesse Vincent), **[Matt Pocock's
skills](https://github.com/mattpocock/skills)**, **[gstack](https://github.com/garrytan/gstack)**
(Garry Tan), **[ECC](https://github.com/affaan-m/ECC)** (Affaan Mustafa), and
**[agent-skills](https://github.com/addyosmani/agent-skills)** (Addy Osmani), and
**[pstack](https://github.com/cursor/plugins/tree/main/pstack)** (Lauren Tan) — plus methodology
inspiration from Trail of Bits and others. Per-component provenance and the upstream license
notices are in [`ATTRIBUTION.md`](ATTRIBUTION.md).

## License

MIT (see [`LICENSE`](LICENSE)). Portions are copied or adapted from other MIT-licensed
projects, which retain their original copyright — see [`ATTRIBUTION.md`](ATTRIBUTION.md).
