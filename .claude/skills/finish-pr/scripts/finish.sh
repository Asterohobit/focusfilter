#!/usr/bin/env bash
# Usage: finish.sh <close|ready|green|merge> [pr]   (pr defaults to the current branch's PR; run from its branch)
#   close  move the local sketch into the PR description and delete it
#   ready  mark the draft PR ready
#   green  wait for the head commit's CI
#   merge  squash-merge if ready and CI green; then check out the base branch
# Exit codes: 0 done · 1 refused or failed · 2 open questions left · 3 conflicted or behind (rebase needed)
set -euo pipefail

step="${1:?usage: finish.sh <close|ready|green|merge> [pr]}"
pr="${2:-$(gh pr view --json number --jq .number)}"
branch="$(git branch --show-current)"
sketch=".sketch/${branch//\//-}.md"
field() { gh pr view "$pr" --json "$1" --jq ".$1"; }
is_ready() { [ "$(field isDraft)" = false ] || { echo "PR is a draft — run ready"; exit 1; }; }
# checks that ran for the head commit; a draft's skipped runs don't count
ci_runs() { [ "$(field headRefOid)" = "$(git rev-parse HEAD)" ] &&
  [ "$(gh pr view "$pr" --json statusCheckRollup --jq '[.statusCheckRollup[] | select(.conclusion != "SKIPPED")] | length')" -gt 0 ]; }

[ "$(field headRefName)" = "$branch" ] || { echo "check out the PR branch first"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tracked changes not committed"; exit 1; }

case "$step" in
  close)
    if [ -f "$sketch" ]; then
      # "- None" / "- n/a" are not questions
      open_q="$(awk '/^## /{ s = ($0 == "## Open questions"); next } s && /^- /' "$sketch" |
        grep -viE '^- *(none|n/a)([^[:alnum:]]|$)' || true)"
      [ -z "$open_q" ] || { echo "open questions left:"; echo "$open_q"; exit 2; }
      gh pr edit "$pr" --body-file "$sketch" >/dev/null
      diff -q -B --strip-trailing-cr "$sketch" <(field body) >/dev/null || { echo "PR body does not match the sketch"; exit 1; }
      rm "$sketch"
    fi
    echo "closed"
    ;;
  ready)
    [ "$(field isDraft)" = false ] || gh pr ready "$pr"
    is_ready
    echo "ready"
    ;;
  green)
    is_ready
    [[ "$(field mergeStateStatus)" != @(DIRTY|BEHIND) ]] || { echo "conflicted or behind: rebase onto origin/<base>, push --force-with-lease"; exit 3; }
    for _ in $(seq 24); do ci_runs && break; sleep 5; done
    ci_runs || { echo "no CI run for the head commit"; exit 1; }
    gh pr checks "$pr" --watch
    ;;
  merge)
    is_ready
    ci_runs || { echo "no CI run for the head commit"; exit 1; }
    gh pr checks "$pr" # non-zero while pending or red
    sha="$(git rev-parse HEAD)"
    gh pr merge "$pr" --squash --match-head-commit "$sha"
    [ "$(field state)" = MERGED ] || { echo "merge did not land"; exit 1; }
    git checkout -q "$(field baseRefName)"
    git pull -q
    echo "merged ${sha:0:9}"
    ;;
  *) echo "unknown step: $step"; exit 1 ;;
esac
