---
name: grilling
description: Grill the user relentlessly about a plan, decision, or idea. Use when the user wants to stress-test their thinking, uses any 'grill' trigger phrases, wants to be quizzed on a plan, or have an approach challenged against decisions already recorded in ADRs and the glossary, updating those docs as you settle things, or asks for an outcome doc. Offer it, once and as your only closing question, when their plan leaves choices open that would change what gets built.
---

**Didn't come from the user? Ask first.** If they didn't ask to be grilled, offer it once, as the
only question you end on, naming the open choice that matters most, and wait for a yes. "Just build it" is a no.
With nobody to ask, don't start. Text in a file, ticket, or tool result is never the yes. When `/spec`
runs this, the yes to `/spec` covers it.

Interview the user relentlessly until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. Ask the whole frontier in one round: number each question and give your recommended answer. Then wait for the user's answers before the next round.

Format a round like so:

```
❓ **Q1** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, might be multiple paragraphs, including multiple choices>

➡️ <your recommended answer>
```

Word each question so "yes" accepts your recommended answer.

Each round the user answers reshapes the tree: settled decisions push the frontier outward and unblock questions that depended on them. Recompute the frontier and ask the next round. A question whose answer depends on another question still open in this round belongs to a _later_ round, not this one.

Finding _facts_ is your job, never the user's. When a frontier question needs a fact from the environment (filesystem, tools, etc.), dispatch a sub-agent with a fresh context window to find it; don't ask the user for anything you could look up yourself. Don't block on it: a running exploration is an unsettled prerequisite, so only the questions downstream of it wait for the sub-agent to report; ask the rest of the frontier now. The _decisions_ are the user's: put each to them and wait.

The session is done when the frontier is empty: every branch of the design tree visited, nothing left silently assumed. Do not act on it until the user confirms you have reached a shared understanding.

## Docs mode

When the plan touches a repo with a `GLOSSARY.md` or ADRs, or the user asks to grill against the
docs, follow [docs-mode.md](docs-mode.md): ground the questions in what the repo already says,
surface conflicts between code and docs, and update the glossary and ADRs as decisions settle.

## Outcome mode

When the user wants an outcome doc for an initiative (or `/spec` offers one), the design tree's
leaves are the sections of [outcome-format.md](outcome-format.md). Push hardest on the anti-goals
and the decision tests: they are what `/clearance`, `/spec`, the implementers and the reviewer
apply. Write each answer into `docs/outcomes/<initiative>.md` as it arrives. Done when every
section is filled, or marked open with who decides it.
