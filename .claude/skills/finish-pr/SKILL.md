---
name: finish-pr
description: Land an approved PR - move the sketch into the PR description, mark the PR ready, get CI green, squash-merge, update the GitHub issue if there is one (merged · what-changed comment, close issue), check out the latest main. Running it is the human's explicit merge approval. Use when the user says "finish it", "merge it", "ship it", or runs '/finish-pr [<PR>]'.
---

# /finish-pr — from approved to merged

**Goal:** an approved change lands on `main` with its decisions preserved and an existing issue updated — with no manual clean-up left.

**Done when:** the PR is squash-merged, its description holds the sketch, a linked issue is
updated and closed, and `main` is checked out.

**Hard rules**

- **Running `/finish-pr` is the merge approval.** Run by the human for a PR into `main` — never
  on an agent's own initiative.
- Stop on an **unacknowledged CRITICAL**. Code changed since the last `/review-pr` → run it again.
- Never merge with open questions, a draft PR, or red or pending CI. Always squash.
- Deterministic steps run through [`scripts/finish.sh`](scripts/finish.sh), from the PR's branch;
  codes: the script's header. Chain steps with `&&` — a non-zero exit stops the next one.

**Input:** `$ARGUMENTS` — a PR number (default: the current branch's PR).

## Steps

1. **Close the sketch** — `finish.sh close [<pr>]`. It refuses while tracked files have uncommitted changes (untracked files are ignored)
   and while "Open questions" has entries (exit 2; `- None` / `- n/a` don't count): resolve them
   with the human, then rerun. It writes the sketch into the PR description and deletes the
   local `.sketch/<branch>.md`.

2. **Ready** — `finish.sh ready [<pr>]`; a no-op when the PR is already ready.

3. **Green** — `finish.sh green [<pr>]`: waits for the head commit's CI (draft runs and skipped
   jobs don't count). Exit 3 or a non-zero exit:
   - 3 (conflicted or behind) → rebase onto `origin/<base>`, push with `--force-with-lease`, call again.
   - Red → read the failure (`gh run view --log-failed`), fix, push, call again; then
     `/review-pr` again before merging. Two failed rounds on the same check → stop and report.
   - No CI run for the head → push an empty commit (`git commit --allow-empty -m "ci"`) or
     re-run the workflow, call again.

4. **Merge** — `finish.sh merge [<pr>]`: re-checks ready and green CI, squash-merges
   the pushed commit, verifies `MERGED`, checks out the base branch and pulls.

5. **Report** — if the sketch header names an issue (`Issue: #<KEY>`): `gh issue comment <KEY>` with
   "PR #<pr> merged · <the sketch's What changed>" and `gh issue close <KEY>` unless already
   closed; read back with `gh issue view <KEY>`. Then in ≤4 lines: PR merged, issue state, anything
   left for the human.
