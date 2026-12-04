# Worked examples and common mistakes

## Real Examples

**Performative Agreement (Bad):**

```
Reviewer: "Remove legacy code"
❌ "You're absolutely right! Let me remove that..."
```

**Technical Verification (Good):**

```
Reviewer: "Remove legacy code"
✅ "Checking... build target is 10.15+, this API needs 13+. Need legacy for backward compat. Current impl has wrong bundle ID - fix it or drop pre-13 support?"
```

**YAGNI (Good):**

```
Reviewer: "Implement proper metrics tracking with database, date filters, CSV export"
✅ "Grepped codebase - nothing calls this endpoint. Remove it (YAGNI)? Or is there usage I'm missing?"
```

**Unclear Item (Good):**

```
User: "Fix items 1-6"
You understand 1,2,3,6. Unclear on 4,5.
✅ "Understand 1,2,3,6. Need clarification on 4 and 5 before implementing."
```

**Triage in Action (Good):**

```
Code reviewer: "blocker — sync.ts:42 unbounded loop can hang on empty input"
Security reviewer: "high, confirmed — auth.ts:88 IDOR: traced request→DB row, no ownership check, exploit built"
Security reviewer: "needs validation — cache.ts:12 race under concurrent writes; exploitable only if the
       cache is shared across instances — check the deploy config's replica count"

✅ Fix the code reviewer's blocker and the security reviewer's confirmed IDOR immediately — both are already demonstrated, no
   re-verification needed. Run the check the security reviewer named for the race before deciding to fix, defer,
   or push back on it.
❌ Fix all three in file order, or fix the "high" before the "blocker" because it sounds scarier, or fix the race before the
   check says it can happen —
   severity sets urgency, confidence sets whether verification comes first.
```

## Common Mistakes

| Mistake                      | Fix                                 |
| ---------------------------- | ----------------------------------- |
| Performative agreement       | State requirement or just act       |
| Blind implementation         | Verify against codebase first       |
| Batch without testing        | One at a time, test each            |
| Assuming reviewer is right   | Check if breaks things              |
| Avoiding pushback            | Technical correctness > comfort     |
| Partial implementation       | Clarify all items first             |
| Can't verify, proceed anyway | State limitation, ask for direction |

## Acknowledging Correct Feedback

When feedback IS correct:

```
✅ "Fixed. [Brief description of what changed]"
✅ "Good catch - [specific issue]. Fixed in [location]."
✅ [Just fix it and show in the code]
```

State the fix and where it landed; the change itself shows you heard the feedback, so praise
and thanks add nothing.

## Gracefully Correcting Your Pushback

If you pushed back and were wrong:

```
✅ "You were right - I checked [X] and it does [Y]. Implementing now."
✅ "Verified this and you're correct. My initial understanding was wrong because [reason]. Fixing."

❌ Long apology
❌ Defending why you pushed back
❌ Over-explaining
```

State the correction factually and move on.
