---
name: implement-sketch
description: Orchestrate the implementation of the current branch's sketch. The orchestrator decides from the work, starting at the sketch's Size and Agents estimate, how many coding subagents to use, meets the acceptance criteria task group by task group, then runs /review-pr. The orchestrator keeps the sketch and writes no production code itself. Use when the user says "implement this", "build the sketch", says "implement", "fix it" or "build it" after a brainstorm or investigation (runs /sketch first when no sketch exists), or runs '/implement-sketch'.
---

# /implement-sketch — the orchestrator

**Goal:** turn the branch sketch into a PR whose acceptance criteria are green and reviewed.

**Done when:** every acceptance criterion is met and ticked, every task is ticked,
`/review-pr` has posted its comment, "What changed" and "How to test" are written, the branch is
pushed without conflicts with its base, and the human has the brief. The PR's readiness is left
to `/review-pr`.

**Rules**

- **You orchestrate; subagents write the code.** You own the sketch, the task split, the
  briefs, the checks and the reports; you write no production code.
- **Don't stop mid-build.** A forced decision goes into the sketch's Decisions, reported at
  the end. Only architecture, product behaviour or a disputed CRITICAL go to the human mid-build.
- **The PR body mirrors the sketch:** after every push that changed it, `gh pr edit <pr>
--body-file .sketch/<file>`, read back. Never commit `.sketch/`.
- **Titles:** commits and the PR title are a capitalized imperative description, no prefix
  (`Add options to hide comments`). GitHub appends ` (#<pr>)` on squash-merge.
- **Check command:** `npm run check` (format, ESLint, web-ext lint — what CI runs).
- **Ponytail standards**
  - YAGNI - Does this need to exist?
  - Reuse - Is it already in this codebase?
  - Standard library - Does a standard library do it?
  - Platform - Does the platform have it?
  - Dependencies - does an installed dependency solve it?
  - One liner - Can it be one line?
  - Minimal - Is it the minimum that works?
- Code comments should be concise and describe the current state only if the code is not self-explanatory, not track changes or motivate implementation details.

## Steps

1. **Load.** Read `.sketch/<branch>.md`. No sketch → `/sketch` first. Reassess `git status`,
   `git log origin/main..HEAD` and the ticked tasks; never redo work on origin.
2. **Build.** The sketch's **Size** and **Agents** are an estimate; size the work yourself against
   the code and note a deviation in Decisions. Orchestrate work in independent groups that run as
   parallel coding subagents, dependent ones in sequence. Brief: exact files or greps, the
   acceptance criteria to meet, the group's check commands.
   **Model:** Sonnet for well-specified work (sweeps, wiring, components from a contract); Opus for investigation (debugging, API design, ambiguity).
3. **Review.** `/review-pr` one comment, every in-scope finding fixed (then only the affected checks); relay only its questions.
4. **Finish the build.**
   - **Literal re-check** of every criterion, word by word, against the final behaviour.
     If there is a gap, jump back to step 2.
   - **Tick every criterion** you verified against the final behaviour. Write **What changed** from
     the diff and **How to test**: numbered Open/Do/Expect/Edge steps, copy-paste runnable and
     self-contained.
   - `npm run check` green, then commit, push, sync the PR body. No PR yet → open it as a draft
     (`gh pr create --draft --base <base> --assignee @me --body-file .sketch/<file>`).
   - **Mergeable check — last, after the push.** `git fetch origin`; base behind → rebase, push,
     re-check. Then `gh pr view --json mergeable,mergeStateStatus` (`UNKNOWN` → re-check):
     `CONFLICTING` → fix, push, re-check. Not clean after two rounds → say so in the brief.
5. **Brief — last.** Send it (≤7 lines) and stop:

```
Test: <title> · PR <link>
Do: <steps, one line each>
Expect: <result>
Edge: <one thing worth poking>
Human todo: <one thing the human must do, e.g. set API keys, env vars>
Merge: <mergeable @ sha>
Reply: /finish-pr when it works · or the issues found
```

Issues found → the same loop (brief → subagent → check), re-push, re-brief.
