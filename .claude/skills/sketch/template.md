# Sketch templates

Plain Markdown, **no frontmatter**: a sketch is the PR description from the
first push (kept in sync) and has to read well on GitHub.

## Ticket sketch — `.sketch/<branch>.md`

```markdown
# <title>

Branch: <branch> · Owner: <handle> · Issue: #<KEY> · Size: <S|M|L> · Agents: <n>

<!-- /sketch, at start. Title, branch, owner, issue (omitted when keyless). Size and Agents are an estimate: how big the work is and how many agents /implement-sketch will orchestrate. The orchestrator may deviate and notes it in Decisions. -->

## Goal

<!-- /sketch, at start. 1–3 sentences: what, for whom. -->

## Context

<!-- /sketch, at start, from a conversation. Evidence found (log paths, call ids, file:line), absolute paths to inputs that stay in the main workspace (read-only), options considered and the one chosen. Anything the human did not decide is an open question. -->

## Acceptance criteria

<!-- /sketch writes them. Checkboxes, each verifiable, derived from constraints a human stated, never invented. Each is ticked once met. Phrased as what the user observes; an async tool/handler result tells success, timeout and rejected apart; LLM features carry latency/token budgets; done includes the production provisioning path (IaC for roles, grants, secrets); a new store of customer data states retention and erasure. -->

- [ ]

## Approach

<!-- /sketch, at start. The how: 3–6 bullets (approach, touched modules, risks) plus the grep hits of registries/exhaustive switches the change must extend, and the source-of-truth map (/sketch step 5). Delete/migrate tickets add the Audit table. A change mid-way goes into Decisions and Approach is updated. -->

## Contracts

<!-- Only for seams and large tickets. /sketch, at start. Signatures verbatim (types, enum values, endpoints, schema), each marked provides or consumes; a consumed contract not yet published is marked proposal. -->

## Rollout

<!-- Only for scripts, migrations, backfills and flags. /sketch, optional. Run steps, who runs them where and when, rollback. Deploy order / PR split for migrations: a contract/drop ships as a second PR after the code switch is deployed — blue/green runs `migrate deploy` while the old colour still serves. -->

## Decisions

<!-- During the work. Dated, one line with its reason. -->

## Tasks

<!-- /sketch writes them; /implement-sketch ticks them. Checkboxes. -->

- [ ]

## What changed

<!-- End of /implement-sketch, from the diff. The overview a reviewer skims. -->

## How to test

<!-- End of /implement-sketch. Numbered steps the human can follow from the PR page: where to open, what to do, what to expect, one edge case. Self-contained: no references to scratch files or scripts outside the repo; an API seam gets one example body per route (or a link to its Zod schema file). -->

## Follow-ups

<!-- During the work. Work for later, one bullet each. -->

## Open questions

<!-- Any time. Only real questions; empty before /finish-pr — a known limit becomes a Decision, later work a Follow-up. -->
```

**Variants**

| Ticket                              | Sections                                                                                                                                                                          |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Small task (S)                      | Goal · Acceptance criteria · Tasks                                                                                                                                                |
| Normal ticket (M)                   | all sections except Contracts and Rollout                                                                                                                                         |
| Large ticket or seam (L)            | all sections, with **Contracts**                                                                                                                                                  |
| Migration, backfill, script or flag | add **Rollout**                                                                                                                                                                   |
| Delete or migrate                   | Approach carries the **Audit** table: entity → where referenced → action → why                                                                                                    |
| Bug                                 | add **Root cause** after Goal: reproduction · cause · why the fix is a refactor at the cause, not a patch on the symptom. Written before any code changes; **Context** follows it |
