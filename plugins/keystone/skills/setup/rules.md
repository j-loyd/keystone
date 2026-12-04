# Agent rules

House constraints and review routing for this repo. `/clearance`, `/spec`, `/preflight`, and the
`code-reviewer` agent read this file. Keep each line something an agent would get wrong without it.

## House rules

- <constraint>: <why, in one clause>

## Review routing

Which repo skill or doc a reviewer applies, in full, when a change touches a path.

| Touched path | Apply |
| ------------ | ----- |
| `<glob>`     | `<repo skill or doc>` |

## Read-only replay (optional)

How a reviewer may replay a new or changed guard (a validation, gate, alert, or job condition) on
real history: a read-only identity or command that cannot write, what it may read, and a budget
(rows or seconds). The reviewer uses it only as committed on the base branch, runs queries rather
than the change's code, and reports counts and non-personal ids, not rows. Leave this section out if there is none; the
reviewer then reports replays as not proven.
