# Engineering contract

- Read the [documentation index](docs/README.md), product SPEC/ROADMAP/acceptance,
  architecture, reuse, applicable ADRs, model/consumer contracts and the
  current issue/PR before editing. Read [SDD](docs/development/SDD.md) and
  [quality standards](docs/development/CODE_QUALITY_STANDARDS.md).
- Follow the shared [CAD v4.0](https://github.com/NesmachnyDN/obsidian-knowledge-platform/blob/4a0d562871b75e657bde5811a4190d00f63ebd11/docs/development/CAD.md):
  the main OKP ChatGPT session is the sole implementation author through RDC;
  other models are independent read-only reviewers only. Record bounded
  decisions and acceptance before implementation. KMM owns its independent
  normative model and integration contract; GitHub is the execution history.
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
