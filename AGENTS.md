# Engineering contract

- Read the [documentation index](docs/README.md), product SPEC/ROADMAP/acceptance,
  architecture, reuse, applicable ADRs, model/consumer contracts and the
  current issue/PR before editing. Read [SDD](docs/development/SDD.md) and
  [quality standards](docs/development/CODE_QUALITY_STANDARDS.md).
- Follow the shared [CAD v4.1 — Delegated Codex Engineering](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/eda47b42c3559078c107af6e6326a84c6dce13ed/docs/development/CAD.md)
  and [effective owner decision](https://github.com/NesmachnyDN/obsidian-knowledge-platform/issues/7#issuecomment-7829956960).
  The main OKP ChatGPT session remains the sole T2 orchestrator, architect,
  owner liaison and dispatcher for both repositories. Codex is the default
  engineering executor for bounded implementation, tests, remediation and
  focused technical investigation. For each dispatch, explicitly select and
  record an actually available model and reasoning effort, task rationale,
  scoped checkout, exact base/HEAD as applicable, requirements, boundaries,
  checks and stopping condition. Keep architecture decisions within delegated
  scope documented before implementation. Independent exact-base/HEAD full-
  diff review by a distinct non-authoring, read-only session remains mandatory;
  the author never self-approves. CAD v4.1 supersedes only v4.0 author/reviewer
  routing; other controls remain. KMM owns its independent normative model and
  integration contract; GitHub is the execution history.
- Product Value First, Reuse First, Build Last. Trace each change to accepted
  scope; record reuse provenance/license, limitations and tests. Do not treat
  proposals or qualified research specimens as normative releases. Preserve
  semantic IDs and exact package/consumer pins.
- Public/synthetic inputs only; no private or corporate knowledge, credentials,
  actual Vaults, private logs or unreviewed donor code. No unrelated repository edits.
- Follow SDD Gitflow, locked setup, unchanged quick/accept and hosted CI,
  independent exact-base/HEAD full-diff review with all eight mandatory
  [quality review dimensions](docs/development/CODE_QUALITY_STANDARDS.md#mandatory-manual-review),
  expected-HEAD protected merge,
  post-merge CI, Product Alignment and Workspace Closure. No self-approval,
  bypass or gate changes without a separate owner-authorized PR.
- Before every commit verify the repository-local and effective author/committer
  GitHub noreply identity, following [commit identity](docs/development/SDD.md#commit-identity).
  Follow [workspace lifecycle](docs/development/SDD.md#workspace-lifecycle);
  preserve unique/private data and do not create uncontrolled worktrees.

Local AGENTS files are warranted only by distinct, nonredundant local invariants.
