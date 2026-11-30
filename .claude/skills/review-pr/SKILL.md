---
name: review-pr
description: Review a branch or PR against its plan and post ONE PR comment (updated in place on re-runs) - planned vs. done first, then scope and risk, architecture fit, duplicates, questions. Fixes every in-scope finding itself and marks the PR ready once nothing is open. Asks only on real decisions. Runs automatically at the end of /implement-sketch; run it any time on your own or someone else's PR. Trigger with 'review this PR', 'review the branch', '/review-pr [<PR>|<branch>] [--only]'.
---

# /review-pr — one review, one comment

**Goal:** the human merges knowing what was planned, what was built, and what is risky — from
one comment next to the diff.

**Done when:** the PR carries exactly one comment headed `## Review: <branch>` reflecting the
current head, every in-scope finding is fixed (or a question for the human; findings raised by
the re-review are listed), no CRITICAL is left unacknowledged, and the PR is marked ready unless
questions or a CRITICAL are open.

**Hard rules**

- Reviews the **code against its plan** (sketch or PR description). It does not re-open the
  plan's design.
- **One comment, updated in place.** Find it by the marker `<!-- review-pr -->`; re-runs
  edit it (`gh api -X PATCH repos/{owner}/{repo}/issues/comments/<id>`), never add a second.
  Read it back after writing. No PR yet → print the review instead.
- **CRITICAL** is a finding that risks data loss or a security breach; it blocks the merge until
  it is fixed and re-checked, or acknowledged by the human in writing.
- **Never dismiss a finding yourself** — that would be self-review. A suspected false positive
  goes to the human.
- `--only` = review and post, **no fixes, no commits**. Use it on someone else's PR.

**Input:** `$ARGUMENTS` — a PR number, a branch, or nothing (current branch). Base: the PR's
base, else `main`.

## Steps

1. **Plan, diff, size.** Plan = `.sketch/<branch>.md` if present, else the PR description.
   `git diff <base>...HEAD --name-status`, `--stat` and `--shortstat`. Changed lines
   (insertions + deletions) set the **agent budget** for steps 3–5: ≤300 → 1, ≤1000 → 2, else 3.

2. **Planned vs. done** — the comment's first section. Set acceptance criteria, Approach and
   Tasks against the diff: ✅ planned and built (criterion → where it is met) · ❌ planned, missing ·
   ➕ built, not planned. Unplanned changes are findings, so are criteria that
   break the template's Acceptance criteria rule and data accesses off the sketch's source-of-truth map.

3. **Checks.**

- Architecture fit
- Duplicates and dead code
- Comment standard
- Ponytail standards
  - YAGNI - Does this need to exist?
  - Reuse - Is it already in this codebase?
  - Standard library - Does a standard library do it?
  - Platform - Does the platform have it?
  - Dependencies - does an installed dependency solve it?
  - One liner - Can it be one line?
  - Minimal - Is it the minimum that works?

4. **Experts.** — Test from the angles of different experts

- security
- data
- observability
- ux

5. **Fix every in-scope finding** (skip with `--only`).

- A coding subagent makes each fix, briefed with the finding, its file:line, the fix and the check to
  run; you write no production code.
- **CRITICAL with a clear fix and no design change** Ask the human only when the fix changes behaviour or architecture, when you believe it's a false
  positive, or when it's still CRITICAL after an attempted fix. → attempt at most one fix.
- **Every other finding inside the PR's own change** — High, Medium, Low, style, nits →
  fix it: one fix round, one re-review; the re-review's in-scope findings get one bounded second
  round, no third "what remains is listed".
- Run `npm run check` after the fixes; it must be green before pushing.
- **Outside the PR** (existing code, other areas) → list as a follow-up for the ticket's.
- **Contradicting findings** and **product/UX judgement** → a question for the human.
  Push the fixes.

6. **Post or update the comment:**

   ```markdown
   ## Review: <branch>

   ### 1. Planned vs. done

   ### 2. Structure

   ### 3. Architecture fit

   ### 4. Duplicates and dead code

   ### 5. Findings (by severity; fixed ones with their sha)

   ### 6. Questions for the author

   <!-- review-pr -->
   ```

7. **Mark ready** (skip with `--only`) — no open question and no unresolved CRITICAL →
   `gh pr ready <pr>`, read back with `gh pr view <pr> --json isDraft`. Otherwise leave the PR a
   draft and say why in the comment.
