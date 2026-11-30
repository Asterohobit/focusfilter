---
name: sketch
description: Start or resume work - create a new branch and write the local branch sketch with goal, context, acceptance criteria, approach and tasks. Use when the user says "sketch X", "pick up X", "work on X", or runs '/sketch [--issue <KEY|new>] [--gate] [--pr <suffix>]'.
---

# /sketch — the branch sketch

**Goal:** one small, living plan per branch that survives sessions and coding agents,
and that the next step (`/implement-sketch`) can build from without asking.

**Done when:** the branch exists and `.sketch/<branch>.md` is written.

**Hard rules**

- The sketch is local only: `.sketch/` is gitignored, never commit it. Once a PR exists, its
  description mirrors the sketch; `/finish-pr` writes the final version into it.
- `/sketch` writes no production code. It plans; implementation may later update the sketch.
- Acceptance criteria come from constraints a human stated — never invented. Mark anything you inferred as an open
  question instead.

**Input:** `$ARGUMENTS`

- `<KEY>` is a GitHub issue number and optional: most sketches have none and are keyless.
- `--pr <suffix>` — a further PR for a ticket that already has one: a new branch and sketch;
  the previous PR's description is read as context.

Template and section rules: [`template.md`](template.md).

## Steps

1. **Resume or start.** Sketch file name: `.sketch/$(git branch --show-current | tr / -).md`.
   If the branch exists, or is on origin, re-attach and **resume**: read the sketch, `git log origin/<base>..HEAD`, and
   report where it stands (`<base>` is the PR's base: `gh pr view --json baseRefName`, `main` without a PR). Never start a second sketch for the same branch.

2. **Fetch context** (anything the user mentioned, the conversation is the context):
   summary, description, issue, attachments.

3. **Branch** — always from a freshly fetched origin, in the current checkout.
   The base is `main`, or for big features `integration/<slug>`.
   `<name>` is the issue's short slug, or one you make up (2–4 words, kebab-case) when there is no
   issue. `<prefix>` is `fix` for a bug, else `feat`.
   `git fetch origin <base> && git switch --no-track -c <prefix>/<name> origin/<base>`
   Uncommitted edits come along; if git refuses because they conflict with the base, stop and
   tell the human. Report any edits that came along.

4. **Write the sketch** from [`template.md`](template.md): estimate the header's **Size**
   (S/M/L) and **Agents** (how many agents `/implement-sketch` will orchestrate), then choose the variant.
   For a **bug**, reproduce it first and write **Root cause** before anything else; a bug
   without a log or a link to the failing call gets that as its first open question.

5. **Gate 1 — only when it's on** (`--gate`, or Size L: a large ticket or a seam that other
   tickets build on). Show Goal, Acceptance criteria and Approach in ≤10 lines and ask for
   "confirm / change X". Otherwise say in one line that Gate 1 is skipped: the human reads the
   plan at review, in `/review-pr`'s "Planned vs. done".

6. **Report** in ≤6 lines: branch, sketch path, Gate 1 status, open questions, edits that came
   along. Next step: `/implement-sketch` (it opens the draft PR on its first push).

## Attach an issue

`/sketch --issue <KEY|new>` on an existing keyless branch:

- `new` — create the GitHub issue from the sketch: Goal → summary; Goal, Root cause, Context and
  Acceptance criteria → description. `<KEY>` — link that existing issue.
- Take the issue as in step 2 (assign to whoever runs this skill).
- Put `Issue: #<KEY>` in the sketch header; if a PR exists, re-sync its body from the sketch.
- Read every write back. The branch name stays: renaming it would break an open PR.
