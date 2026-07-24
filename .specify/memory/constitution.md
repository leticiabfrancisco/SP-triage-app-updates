<!--
SYNC IMPACT REPORT
==================
Version change: 1.0.0 → 1.1.0
Principles filled:
  - I. SOLID Design
  - II. Test-First Development (NON-NEGOTIABLE)
  - III. Simplicity Over Complexity
  - IV. File Size Discipline
  - V. Deliberate Design
Added sections:
  - Code Quality Standards (Section 2)
  - UI Rules (Section 2b)
  - Development Workflow (Section 3)
  - Governance (filled)
Removed sections: none (all template placeholders replaced)
Templates requiring updates:
  - ✅ .specify/templates/plan-template.md (Constitution Check updated)
  - ✅ .specify/templates/tasks-template.md (TDD enforcement updated)
  - ✅ .specify/templates/spec-template.md (no changes required)
Follow-up TODOs: none
-->

# Shopper Integrator Constitution

## Core Principles

### I. SOLID Design
Every component MUST adhere to the five SOLID principles:

- **Single Responsibility**: Each class, module, and file has exactly one reason to change.
- **Open-Closed**: Components are open for extension, closed for modification.
- **Liskov Substitution**: Subtypes MUST be substitutable for their base types without altering correctness.
- **Interface Segregation**: Clients MUST NOT be forced to depend on interfaces they do not use.
- **Dependency Inversion**: High-level modules MUST NOT depend on low-level modules; both depend on abstractions.

**Rationale**: SOLID principles prevent coupling, reduce cognitive load, and make each component
independently testable and replaceable.

### II. Test-First Development (NON-NEGOTIABLE)
TDD is mandatory on this project:

- Tests MUST be written before any production code.
- Tests MUST be confirmed failing (Red) before implementation begins.
- Implementation iterates only until the test passes (Green).
- Refactoring happens only while tests remain green (Refactor).
- No production code may exist without a corresponding test.

**Rationale**: Test-first design forces clarity of intent, catches regressions early, and produces a
living specification of behavior.

### III. Simplicity Over Complexity
- Prefer the simplest solution that satisfies the requirement.
- YAGNI: do not build features, abstractions, or infrastructure until concretely needed.
- Clever code that requires explanation is a defect.
- Adding complexity MUST be justified against a concrete, present requirement — not a future one.

**Rationale**: Simple code is easier to test, debug, and hand off. Complexity compounds; preventing
it early is far cheaper than removing it later.

### IV. File Size Discipline
- No source file MUST exceed 150 lines.
- When a file approaches 150 lines, it MUST be decomposed before crossing the limit.
- Test files are subject to the same 150-line limit; shared fixtures belong in a dedicated helpers file.
- Exceptions require explicit written justification in the file header and a constitution amendment.

**Rationale**: Small files enforce Single Responsibility, lower review burden, and make navigation
predictable.

### V. Deliberate Design
- Design MUST precede implementation; architecture and data-model decisions are documented first.
- Every non-trivial implementation choice MUST have a documented rationale.
- When uncertain, pause and reason through consequences before committing to code.
- Premature optimization is prohibited; profile first, optimize second.

**Rationale**: Rushed code pays twice — once to write and once to rewrite. Thinking before coding
reduces rework and surprises.

## Code Quality Standards

- All public interfaces MUST have corresponding unit tests.
- Integration tests MUST cover cross-component boundaries.
- Behavior coverage (scenarios tested) is the primary quality metric, not line coverage percentage.
- Linting and formatting rules MUST be enforced via CI — no exceptions.
- Dependencies are pinned to exact versions; upgrades are intentional and reviewed.
- Dead code MUST be removed; commented-out code is prohibited in commits.

## UI Rules

### Design System
The Figma MCP file is the single source of truth for all visual styling.
Never recreate styling from screenshots or approximation.

Always retrieve from Figma MCP:
- Colors from Figma variables
- Typography from text styles
- Spacing from design tokens
- Border radii from component definitions
- Shadows from effect definitions

### Forbidden
- Hardcoded HEX/RGB color values (use Figma variable references)
- Hardcoded spacing values (use design tokens)
- Hardcoded font sizes (use text styles)
- Creating "similar" or approximated values when the exact token exists

### Required Workflow
When generating or modifying UI code:
1. **Gate**: Ask the user to select the target frame/screen in Figma and confirm the selection
   before proceeding. This ensures the agent reads only the relevant subtree and avoids
   excessive context from parent nodes.
2. Read the Figma MCP data for the confirmed selection.
3. Identify existing design system components that match the design.
4. Reuse design system components; do not recreate them.
5. Use exact token values from the Figma file — never approximate.

### Rationale
Enforcing Figma MCP as the source of truth eliminates visual drift between design and implementation,
prevents inconsistent one-off values, and ensures the design system is the single authority for
styling decisions.

## Development Workflow

1. **Design** — Understand the requirement; document the design in spec.md / plan.md.
2. **Test** — Write a failing test that encodes the desired behavior (Red).
3. **Implement** — Write the minimum code to make the test pass (Green).
4. **Refactor** — Clean up while keeping tests green; enforce file-size and SOLID rules.
5. **Review** — All changes require peer review verifying compliance with this constitution.
6. **Commit** — Commits are small and scoped to a single logical change.

## Governance

This constitution supersedes all other coding conventions and style guides on this project.
Amendments MUST:

1. Be proposed with a rationale referencing a concrete problem.
2. Increment the version per semantic versioning (MAJOR: principle removal/redefinition;
   MINOR: new principle/section added; PATCH: clarification or wording fix).
3. Be reviewed and merged via the standard pull-request process.
4. Trigger a propagation review of all templates listed in the Sync Impact Report.

All pull requests MUST verify compliance with this constitution. Complexity MUST be justified.
When in doubt, defer to simplicity, test coverage, and SOLID alignment.

**Version**: 1.1.0 | **Ratified**: 2026-05-12 | **Last Amended**: 2026-07-17
