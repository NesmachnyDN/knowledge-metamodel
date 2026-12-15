# Spec-driven delivery

Authority: SPEC (CAP/AC) → architecture and accepted ADR → dependency-ordered ROADMAP → bounded issue/PR execution contract → implementation and tests → independent review → authorized merge.

## Workflow

1. Fetch develop, inspect exact base, worktree, competing changes, relevant issues/PRs and dependencies.
2. In the issue or draft PR record the requirement IDs, exact base, scope, non-goals, reuse/license assessment, risks, tests and measurable exit. Do not duplicate execution state in a separate ledger.
3. Branch from develop: feature/_, fix/_, docs/* or chore/*. Implement one cohesive user-visible increment. Commit only intended changes; make quick is mandatory locally.
4. Push and open a draft PR. Run make accept; report actual results, failures, inapplicable and unrun checks. Use synthetic fixtures in public CI. DOCS_ONLY needs focused documentation validation and the required CI; do not claim runtime acceptance.
5. A distinct non-authoring reviewer examines the complete exact candidate HEAD against current base, governing specifications, code and tests. Record exact base/head, findings with file/line, APPROVE or REQUEST CHANGES. Independent human or independent agent session is eligible; author remediation requires re-review. A same-account agent review is recorded in the PR and is not a native GitHub approving review.
6. Verify required CI, current remote base/head, no blockers and resolved review conversations. Mark ready and merge only within applicable authorization, including the bounded standing authority below. Prefer squash for feature PRs. Never bypass protection.
7. Verify merged develop SHA and successful push CI. Record Product Alignment Review in the existing issue/PR: delivered value, remaining gap, reuse, scope/complexity drift, next eligible task and measurable exit. Verdict ALIGNED / CORRECT / HOLD. Perform Workspace Closure before reusing or retiring the workspace.
8. main is stable release history. Release only by separately authorized develop → main PR; prefer merge commit. If ancestry needs reconciliation, integrate main into a chore branch and merge that PR into develop using a merge commit; never force push. No direct main fixes.

## CAD v4.0 standing T2 authority

The shared [owner-approved CAD v4.0 — Manual Orchestration](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7722660905) consolidates the standing develop authority originally granted by CAD v2.3 and authorizes the Engineering Manager (T2) to publish bounded draft PRs and merge eligible PRs to `develop` without separate per-PR approval. Tie each change to approved scope and applicable requirements/ADRs; provisional proposals may be drafted; the delegated architect records and approves bounded decisions before implementation under the owner delegation below. This delegation does not authorize changing approved product goals or normative invariants by implication, quality gate or security/privacy policy waivers, or expenditure. Use approved zero-incremental-cost resources only, with no paid fallback. Out-of-scope work and any `main` or release action require separate authorization.

For each eligible merge, record CAD v4.0 as the authorization basis, the exact base and HEAD, the independent non-authoring full-diff APPROVE with durable reviewer/session evidence, and local and hosted check evidence. Require unchanged `make setup`, `make quick`, `make accept` and current hosted CI at that HEAD, no open blocking finding, and a single dispatcher and author owner. Revalidate exact refs before using normal branch protection and required checks; stale approvals never apply to a changed candidate. Preserve the public/synthetic input and verified noreply rules in [AGENTS.md](../../AGENTS.md).

Record the merge commit and post-merge CI, complete Product Alignment Review, and start the next eligible slice without waiting for a reporting cycle. If post-merge CI fails, stop dependent progression and remediate by a normally reviewed PR; continue unrelated eligible work. The owner may revoke the standing delegation at any time.

The main OKP ChatGPT session is the sole dispatcher and implementation author
for both products, using the permanent ZenBook checkouts through Remote Desktop
Commander and normal GitHub tools. Other models are independent read-only
reviewers only: included Codex, verified free cloud GigaChat, installed local
model, then a separate independent ChatGPT chat when preceding routes are
unavailable or inadequate. No model author delegation, paid fallback,
automatic dispatcher, blind retries or self-approval. Explicit review-only
requests remain review-only. KMM retains its separate architecture, normative
ownership, ROADMAP and acceptance. The canonical owner decision linked above
is the shared policy; do not maintain a second normative CAD copy in KMM.

## Delegated architectural decisions — continuous progression

The [owner delegation](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7642064972) extends the standing authority consolidated in CAD v4.0 for both products. The designated lead architect/EM independently decides and approves bounded architectural, technology, model/package contract, normative elaboration, resource-design and priority choices within the established product goals and accepted invariants, including earlier owner-reserved choices held solely for decision authority. Record alternatives, rationale, selected scope, applicable constraints and acceptance criteria in the existing issue/ADR/PR before implementation. Do not pause for a separate signature.

Architectural disposition is not self-review, proof of a physical preflight, or a waiver of requirements, rights, safety, resource limits or independent technical/design acceptance. Preserve public/synthetic-only inputs, Vault protection, verified provenance, zero incremental cost, unchanged Quality Gates, independent exact-HEAD full-diff review, normal branch protection, post-merge CI and Workspace Closure. Material changes to accepted invariants are not implied by the delegation. Separate main/release authority remains unchanged. If a candidate cannot satisfy a real constraint, select a safe alternative or immediately continue independent eligible work. Do not create a new dispatcher or promise background execution.

## Workspace lifecycle

[Owner-approved joint OKP/KMM rule](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7640954202). Keep a permanent source checkout for each repository; prefer sequential feature branches in that checkout over creating one folder per task. Before starting, verify current remote refs, existing worktrees, staged/unstaged/untracked/ignored files, active owners and processes, and available disk. Reuse an existing clean workspace and locked dependency caches. Use an additional author worktree only for an explicitly justified parallel or interrupted task, with owner, base/HEAD, workspace location category, lifecycle state and closure trigger in the existing issue/PR. Never overwrite another writer's work. Independent review remains a distinct non-authoring session, normally one disposable exact-HEAD checkout at a time outside the permanent work directory.

Separate source from durable private data and reproducible caches. Git contains intended public code, documentation and synthetic fixtures only. Preserve original Vault data, accepted knowledge, extraction and partial-processing results, evidence, indexes, manifests, provenance, source revision/profile/version/options, workflow state, backups and necessary qualification receipts in their authorized storage. Do not copy private data into public Git, assume an ignored file is disposable, merge indexes, or change production storage ownership during cleanup. Reuse existing storage and evidence locations rather than creating duplicate stores. Keep private artifact inventories local.

**Workspace Closure is part of Definition of Done.** After merge, post-merge CI and Product Alignment Review, classify workspace contents as KEEP (active/authoritative), SAVE (unique code/data/evidence), CLEANUP CANDIDATE (proven integrated or reproducible), or UNKNOWN (hold). Before removal, verify the registered path and exact HEAD, staged/unstaged/untracked/ignored and nested artifacts, local-only commits/refs and stashes, current remote integration, live owners/processes/locks and recoverability. For squash merges verify the exact accepted candidate and merged tree or equivalent reviewed diff, not ancestry alone. Save unique code with authorized private backup or reviewed public commit as appropriate; retain exact local refs when needed. Preserve necessary evidence with checksums before retiring scratch. Recheck preconditions and use normal Git worktree removal for verified closed trees; dry-run orphan registration pruning before applying it. No forced worktree removal, blanket Git clean, age-based deletion, or deletion of active or unknown data. Explicitly disposable public/synthetic scratch may be retired once preservation and ownership checks pass. Legacy cleanup requires a per-directory disposition under the owner's authorization.

Record retained locations, reason, closure outcome and measured disk impact in the existing task history or local maintenance receipt; never publish private paths or contents. Do not create a separate tracking service or new automated quality gate. Default target: two permanent author checkouts across OKP/KMM and one disposable reviewer checkout at a time, with documented exceptions. If cleanup is blocked, retain and classify the affected path without blocking unrelated delivery.

## Profiles

ITERATION: focused tests, quality checks, exact-head review and CI. PHASE_CLOSE: also milestone integration, resource/operational acceptance and recovery evidence. DOCS_ONLY: proportionate checks without fabricated runtime tests. ISSUE_ONLY: scope/duplicate/privacy check, no repository edits.

Gate changes require explicit authorization, a separate PR, negative and non-regression tests, independent review and required CI. Resolve bounded architectural decisions under the delegation; hold only affected work on actual unresolved scope, rights, verification or safety constraints and continue independent eligible work. Choose the simplest sufficient method rather than building governance infrastructure.
