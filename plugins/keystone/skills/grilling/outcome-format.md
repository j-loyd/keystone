# Outcome doc format

One per initiative, at `docs/outcomes/<initiative>.md`. Keep it to one screen: specs,
implementers and reviewers read it, so every line should change a decision. When the user
overrules an agent on how the initiative should go, the rule lands here (`/wrap` proposes it).

```markdown
# <Initiative>

## Goal
The end state and the deadline, in one or two sentences.

## Anti-goals
What failure looks like even if we "finish": the tempting wrong moves.

## What "better" means
The target structure or behavior, concretely. Not "the same thing, rebuilt".

## Decision tests
4 to 6 yes/no questions an agent can apply to any spec or diff. "Yes" serves the outcome.
Each is answerable from the artifact plus a lookup, not from taste.

## Done and kill
Done: what has to be true, and who signs it off. Kill: what would make us stop, and who decides.

## Overrules
<date>: <the rule the user set, one line>.
```

Illustrative decision tests, varied on purpose; write your own:

- Replacing a system: "Does anything read the old system at runtime?" (must be no)
- A shared platform: "Could a second team use this tomorrow without changes?"
- A performance push: "Is the gain measured on production-shaped data?"
- A public API: "Does a client that changes nothing keep working?"

Illustrative anti-goals: rebuilding the old thing one for one; parity with the old system as the
acceptance bar; a per-customer flag where one model would do.
