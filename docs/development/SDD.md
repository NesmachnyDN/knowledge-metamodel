# Spec-driven delivery

Authority: SPEC (CAP/AC) → architecture and accepted ADR → dependency-ordered ROADMAP → bounded issue/PR execution contract → implementation and tests → independent review → authorized merge.

## Minimal sufficient change

[Owner decision, 2026-12-29](https://github.com/NesmachnyDN/knowledge-metamodel/issues/50) applies prospectively to new dispatches.

- **Simplicity First:** select the least complex design sufficient for accepted functional and nonfunctional requirements, safe maintenance and independent qualification. Reuse existing owners, libraries and standards. Justify additional layers, services, abstractions or representations by concrete requirements or measured evidence; do not refactor solely to reduce line count or agent cost.
- **No Unrequested Features:** trace each changed behavior to an accepted requirement, task or necessary existing invariant. Explicitly record non-goals, reuse or rejected alternatives, measurable acceptance, relevant negative tests and recovery/rollback. Record optional improvements as backlog candidates rather than implementing them. Required security, integrity and quality checks are not optional features. Clarify actual ambiguity through the supervising architect rather than guessing.
- **AI Cost Awareness:** use scoped role-specific immutable context packets with access to relevant source/contracts; never omit decisive evidence or independent full-diff review. Optimize lead time and observed usage per accepted result, not tokens alone. Do not select an unqualified cheaper route or weaken gates.
- Use existing issues/PRs for requirement → change → check → accepted outcome trace; the author implements only the bounded contract, the independent reviewer verifies the full diff against it and flags scope or complexity drift under existing dimensions.
- Existing approved low-risk scope may proceed autonomously. Escalate material changes to approved requirements, architecture, normative semantics, storage/public compatibility or risk boundaries to the owner; no new human gate for ordinary authorized changes. Existing Vault, spending, release and quality controls remain unchanged.

## Workflow

1. Fetch develop, inspect exact base, worktree, competing changes, relevant issues/PRs and dependencies.
2. In the issue or draft PR record the requirement IDs, exact base, scope, non-goals, reuse/license assessment, risks, tests and measurable exit. Do not duplicate execution state in a separate ledger.
3. Branch from develop: `feature/*`, `fix/*`, `docs/*` or `chore/*`. Implement one cohesive user-visible increment. Commit only intended changes; make quick is mandatory locally.
4. Push and open a draft PR. Require hosted make accept; report actual results, failures, inapplicable and unrun checks. Use synthetic fixtures in public CI. DOCS_ONLY needs focused documentation validation and the required CI; do not claim runtime acceptance.
5. A distinct non-authoring reviewer examines the complete exact candidate HEAD against current base, governing specifications, code and tests. Record exact base/head, findings with file/line and all eight [mandatory manual review dimensions](CODE_QUALITY_STANDARDS.md#mandatory-manual-review) with evidence and justified N/A. Record APPROVE or REQUEST CHANGES; missing required evidence or unresolved blocking findings require REQUEST CHANGES. Independent human or independent agent session is eligible; author remediation requires re-review. A same-account agent review is recorded in the PR and is not a native GitHub approving review.
6. Verify required CI, current remote base/head, no blockers and resolved review conversations. Mark ready and merge only within applicable authorization, including the bounded standing authority below. Prefer squash for feature PRs. Never bypass protection.
7. Verify merged develop SHA and successful push CI. Record Product Alignment Review in the existing issue/PR: delivered value, remaining gap, reuse, scope/complexity drift, next eligible task and measurable exit. Verdict ALIGNED / CORRECT / HOLD. Perform Workspace Closure before reusing or retiring the workspace.
8. main is stable release history. Release only by separately authorized develop → main PR; prefer merge commit. If ancestry needs reconciliation, integrate main into a chore branch and merge that PR into develop using a merge commit; never force push. No direct main fixes.

## CAD v4.3 standing autonomous authority

The [shared owner decision](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-8061068617) authorizes Windmill orchestration and automatic protected feature-to-develop merge for approved tasks after mandatory gates, independent exact-base/HEAD APPROVE and scope validation. GitHub Actions is authoritative CI. Preserve local quick checks, do not duplicate full CI without demonstrated need. Architecture, requirements, KMM changes, gate waivers, dangerous Vault operations and main release remain owner-reserved. Record bounded dispatch, model, scope and evidence. No author self-approval.

Independent review remains mandatory: a distinct non-authoring, read-only
session reviews the complete exact-base/HEAD diff against applicable contracts
and all eight [mandatory review dimensions](CODE_QUALITY_STANDARDS.md#mandatory-manual-review).
The author remediates findings and obtains fresh independent review. A
same-account agent review is not a native GitHub approving review. The
historical [CAD v4.0](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/4a0d562871b75e657bde5811a4190d00f63ebd11/docs/development/CAD.md)
and [owner decision](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7722660905)
remain historical references; v4.1 supersedes only v4.0 sole-author and
review-only model routing. Other applicable shared controls remain in force.
KMM retains independent architecture, normative ownership, versioning,
roadmap and acceptance. Do not maintain a second normative CAD copy in KMM.

For step 6, use the reviewed full HEAD SHA as the GitHub merge request's
atomic expected-head condition (merge API `sha` or
`gh pr merge --match-head-commit`). Refuse a mismatch; never fall back to
an unconditional merge. Revalidate BASE and all gates; obtain a fresh
independent receipt for a changed candidate. A prior refs check alone
is insufficient. Record exact base/HEAD, independent reviewer/session evidence,
local and hosted checks, authorization basis and merge commit in the existing
issue/PR. Use normal branch protection, no bypass.

Apply the shared CAD bounded decisions and delivery and non-negotiable
boundaries alongside this repository's [SPEC](../product/SPEC.md), ADRs,
[ROADMAP](../product/ROADMAP.md), [quality standards](CODE_QUALITY_STANDARDS.md),
workspace lifecycle and [AGENTS.md](../../AGENTS.md).

## Proportionate engineering and evidence reuse

Optimize cost per accepted result, not review volume. Before model dispatch,
deterministically validate permitted scope, exact remote HEAD/base and ancestry,
required evidence identity and availability, and local/hosted check results.
Prepare evidence while CI runs; do not ask a reviewer to evaluate an incomplete
candidate. Do not retrigger CI for unchanged code or repeat accepted checks
without a changed input; required Ready and post-merge CI remain mandatory.
Use immutable context blobs, bounded task/context packets, and the least costly
sufficient admitted model. No paid fallback without explicit approval.

Independent read-only full-diff review and all eight dimensions remain mandatory
for every new HEAD/base or changed contract, authority or scope. Reuse an exact
accepted receipt only when all bound inputs and evidence remain current. For an
evidence-only REQUEST CHANGES with scope PASS, all dimensions PASS/N/A and no
code findings, a distinct reviewer may reassess only the missing or changed
evidence against the unchanged exact HEAD/base, contract, authority, scope and
prior complete review. Record both receipts; no automatic approval, no narrowing
when any code or contract concern remains. A changed candidate requires fresh
full-diff review. Evidence refresh and infrastructure CI retry are not author
repair rounds.

Allow at most two automated author repair rounds per task across workflow
restarts and candidate HEAD changes. On exhaustion, hold the affected task,
perform root-cause analysis and require a new explicit bounded dispatch/authority
before resetting the budget. Do not block unrelated approved product work.
Preserve local quick, hosted required CI, scope and Vault safeguards, expected-
HEAD protected merge, post-merge CI and Product Alignment. Measure actual
attempts, latency and usage per accepted result; do not claim unmeasured savings.

Under the [2026-12-29 owner continuity decision](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-8173782547), keep the KMM and OKP product queues independently eligible; a blocker in one repository must not idle the other. Target 10–20 minutes for a small PR from opening to protected develop merge; at 20 minutes record actual stage, wait/rework, cause and next action without bypassing any gate. Prepare exact evidence and affected-test checks before review; evidence-only requests resume from changed evidence, not author inference. Measure accepted usable results and post-merge/operational acceptance separately. Retain all exact independent review, CI, resource, and Vault controls; no new parallel author in a repository or paid fallback.

Under the [2026-12-30 owner decision](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-8215885167), reserve one exclusive KMM author slot independently of OKP pilot status, including OKP CI, review, recovery or acceptance. Reconcile active or actionable KMM work first, then select the highest-priority ready bounded KMM product or IAC prerequisite; if none is ready, select an existing approved independent discovery task (for example #23, #31, #34 or #37) only within its actual prerequisites and scope. Research uses public/synthetic examples and cannot change normative semantics, released artifacts or OKP pins, or establish phase/IAC acceptance. A true dependency, missing authority or capacity holds only the affected scope; other eligible KMM work may proceed after safe ownership reconciliation. Keep one author, independent exact review, required CI and post-CI, protected delivery, resource and privacy controls unchanged. Do not divert KMM capacity to OKP.

For every covered research issue, prospectively including #5, #23, #31, #34, #36, #37, #53–#62 and future discovery, [ENG-RESEARCH-VALUE-01 (#63)](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63) requires a product disposition before closure: concrete consumer scenario and current gap, evidence and comparison with existing capability, ADOPT/ADAPT/REUSE/REJECT/DEFER with rationale, measurable user-facing outcome and acceptance, normative impact, compatibility/pins and IAC dependencies. For positive actionable findings extend or create linked bounded KMM and/or OKP implementation issues (requirements, scope/non-goals, tests, dependencies and measurable acceptance); avoid duplicate scope or owners. Consumer-only improvements need no KMM change. Material normative or architectural change requiring owner approval stays proposed/HOLD; only approved ready implementation may be dispatched. REJECT/DEFER requires evidence and a revisit trigger when applicable. Research closure does not equal implementation acceptance; track delivery through existing issues, Product Alignment and applicable consumer acceptance. Existing priority, review, CI and privacy controls remain unchanged.

For every substantive discovery, including valuable retrospective results, independently assess professional knowledge value under the [owner knowledge-contribution decision](https://github.com/NesmachnyDN/knowledge-metamodel/issues/63#issuecomment-8216783035), even when product adoption is rejected. Prepare a deduplicated batch of standalone Markdown knowledge and source cards, comparisons and lawfully retainable original attachments with source URL, date/version, provenance, uncertainty, rights and relative references. Do not copy private repository content or secrets to public GitHub. Only the separately authorized knowledge intake workflow may hand off the batch to the verified existing intake folder; verify path, format, atomic handoff and receipt contract before writing. No direct canonical KB writes, new importer or intake infrastructure changes. Record batch identity, receipt and ingestion outcome or explicit blocker/retry owner; submitted is not published. Justify no reusable knowledge. No KMM runtime dependency; engineering DEV/TEST/PREPROD work must not access the working PROD Vault.

Shared CAD remains authoritative for engineering control; KMM retains independent normative ownership and acceptance.

## Four landscapes and KMM consumer validation

Apply the [shared four-landscape and proportionate-promotion policy](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/develop/docs/development/CAD.md#four-landscapes-and-proportionate-promotion) and [joint owner decision](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-8141760549). KMM remains separately normative and versioned: DEV and TEST use its existing public/synthetic model, package, conformance and consumer-contract fixtures; representative integration may pin the exact candidate/package in existing OKP TEST/PREPROD as relevant. Do not create a separate private KMM knowledge Vault, database/index or persistent Obsidian profile. PROD release/consumer admission remains explicitly owner-authorized. Select relevant evidence by risk rather than passing all environments sequentially; DOCS_ONLY requires no runtime deployment. Independent exact-HEAD review, required CI, post-merge CI, applicable model/consumer/host acceptance, privacy and workspace closure remain unchanged.

## Commit identity

Before creating any commit in this public repository, verify repository-local Git configuration and use the authenticated GitHub author's noreply email (normally `ID+LOGIN@users.noreply.github.com`). Set it with `git config --local user.email` when needed, using the account's verified GitHub noreply address; never invent an identity. Verify the effective author and committer identities (including environment overrides) with `git var GIT_AUTHOR_IDENT` and `git var GIT_COMMITTER_IDENT` without printing private addresses. Recheck before each commit; if the address cannot be verified or is overridden by a private address, stop until corrected. Keep GitHub email privacy protection enabled; do not change global Git settings, publish private email addresses, or rewrite published history to satisfy this rule. This is a local preparation procedure, not a new automated quality gate.

## Workspace lifecycle

[Owner-approved joint OKP/KMM rule](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7640954202). Keep a permanent source checkout for each repository; prefer sequential feature branches in that checkout over creating one folder per task. Before starting, verify current remote refs, existing worktrees, staged/unstaged/untracked/ignored files, active owners and processes, and available disk. Reuse an existing clean workspace and locked dependency caches. Use an additional author worktree only for an explicitly justified parallel or interrupted task, with owner, base/HEAD, workspace location category, lifecycle state and closure trigger in the existing issue/PR. Never overwrite another writer's work. Independent review remains a distinct non-authoring session, normally one disposable exact-HEAD checkout at a time outside the permanent work directory.

Separate source from durable private data and reproducible caches. Git contains intended public code, documentation and synthetic fixtures only. Preserve original Vault data, accepted knowledge, extraction and partial-processing results, evidence, indexes, manifests, provenance, source revision/profile/version/options, workflow state, backups and necessary qualification receipts in their authorized storage. Do not copy private data into public Git, assume an ignored file is disposable, merge indexes, or change production storage ownership during cleanup. Reuse existing storage and evidence locations rather than creating duplicate stores. Keep private artifact inventories local.

**Workspace Closure is part of Definition of Done.** After merge, post-merge CI and Product Alignment Review, classify workspace contents as KEEP (active/authoritative), SAVE (unique code/data/evidence), CLEANUP CANDIDATE (proven integrated or reproducible), or UNKNOWN (hold). Before removal, verify the registered path and exact HEAD, staged/unstaged/untracked/ignored and nested artifacts, local-only commits/refs and stashes, current remote integration, live owners/processes/locks and recoverability. For squash merges verify the exact accepted candidate and merged tree or equivalent reviewed diff, not ancestry alone. Save unique code with authorized private backup or reviewed public commit as appropriate; retain exact local refs when needed. Preserve necessary evidence with checksums before retiring scratch. Recheck preconditions and use normal Git worktree removal for verified closed trees; dry-run orphan registration pruning before applying it. No forced worktree removal, blanket Git clean, age-based deletion, or deletion of active or unknown data. Explicitly disposable public/synthetic scratch may be retired once preservation and ownership checks pass. Legacy cleanup requires a per-directory disposition under the owner's authorization.

Record retained locations, reason, closure outcome and measured disk impact in the existing task history or local maintenance receipt; never publish private paths or contents. Do not create a separate tracking service or new automated quality gate. Default target: two permanent author checkouts across OKP/KMM and one disposable reviewer checkout at a time, with documented exceptions. If cleanup is blocked, retain and classify the affected path without blocking unrelated delivery.

## Profiles

ITERATION: focused tests, quality checks, exact-head review and CI. PHASE_CLOSE: also milestone integration, resource/operational acceptance and recovery evidence. DOCS_ONLY: proportionate checks without fabricated runtime tests. ISSUE_ONLY: scope/duplicate/privacy check, no repository edits.

Gate changes require explicit authorization, a separate PR, negative and non-regression tests, independent review and required CI. Resolve bounded architectural decisions under the delegation; hold only affected work on actual unresolved scope, rights, verification or safety constraints and continue independent eligible work. Choose the simplest sufficient method rather than building governance infrastructure.
