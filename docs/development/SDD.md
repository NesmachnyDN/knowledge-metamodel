# Spec-driven delivery

Authority: SPEC (CAP/AC) → architecture and accepted ADR → dependency-ordered ROADMAP → bounded issue/PR execution contract → implementation and tests → independent review → authorized merge.

## Workflow

1. Fetch develop, inspect exact base, worktree, competing changes, relevant issues/PRs and dependencies.
2. In the issue or draft PR record the requirement IDs, exact base, scope, non-goals, reuse/license assessment, risks, tests and measurable exit. Do not duplicate execution state in a separate ledger.
3. Branch from develop: feature/_, fix/_, docs/* or chore/*. Implement one cohesive user-visible increment. Commit only intended changes; make quick is mandatory locally.
4. Push and open a draft PR. Run make accept; report actual results, failures, inapplicable and unrun checks. Use synthetic fixtures in public CI. DOCS_ONLY needs focused documentation validation and the required CI; do not claim runtime acceptance.
5. A distinct non-authoring reviewer examines the complete exact candidate HEAD against current base, governing specifications, code and tests. Record exact base/head, findings with file/line, APPROVE or REQUEST CHANGES. Independent human or independent agent session is eligible; author remediation requires re-review. A same-account agent review is recorded in the PR and is not a native GitHub approving review.
6. Verify required CI, current remote base/head, no blockers and resolved review conversations. Mark ready and merge only within applicable authorization, including the bounded standing authority below. Prefer squash for feature PRs. Never bypass protection.
7. Verify merged develop SHA and successful push CI. Record Product Alignment Review in the existing issue/PR: delivered value, remaining gap, reuse, scope/complexity drift, next eligible task and measurable exit. Verdict ALIGNED / CORRECT / HOLD.
8. main is stable release history. Release only by separately authorized develop → main PR; prefer merge commit. If ancestry needs reconciliation, integrate main into a chore branch and merge that PR into develop using a merge commit; never force push. No direct main fixes.

## CAD v2.3 standing T2 authority

The [owner-approved CAD v2.3](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7555187918) authorizes the Engineering Manager (T2) to publish bounded draft PRs and merge eligible PRs to `develop` without separate per-PR approval. Tie each change to approved scope and applicable requirements/ADRs; provisional proposals may be drafted but must not be merged when a required normative or architectural decision remains outstanding. This delegation does not authorize changes to approved requirements, normative KMM semantics, accepted architecture, quality gate policy, security/privacy boundaries, or expenditure. Use approved zero-incremental-cost resources only, with no paid fallback. Out-of-scope work and any `main` or release action require separate authorization.

For each eligible merge, record CAD v2.3 as the authorization basis, the exact base and HEAD, the independent non-authoring full-diff APPROVE with durable reviewer/session evidence, and local and hosted check evidence. Require unchanged `make setup`, `make quick`, `make accept` and current hosted CI at that HEAD, no open blocking finding, and a single dispatcher and author owner. Revalidate exact refs before using normal branch protection and required checks; stale approvals never apply to a changed candidate. Preserve the public/synthetic input and verified noreply rules in [AGENTS.md](../../AGENTS.md).

Record the merge commit and post-merge CI, complete Product Alignment Review, and start the next eligible slice without waiting for a reporting cycle. If post-merge CI fails, stop dependent progression and remediate by a normally reviewed PR; continue unrelated eligible work. The owner may revoke the standing delegation at any time.

## Profiles

ITERATION: focused tests, quality checks, exact-head review and CI. PHASE_CLOSE: also milestone integration, resource/operational acceptance and recovery evidence. DOCS_ONLY: proportionate checks without fabricated runtime tests. ISSUE_ONLY: scope/duplicate/privacy check, no repository edits.

Gate changes require explicit authorization, a separate PR, negative and non-regression tests, independent review and required CI. Stop on unresolved scope, rights, architecture or safety blockers; continue independent eligible work. Choose the simplest sufficient method rather than building governance infrastructure.
