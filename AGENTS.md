# Retail Billing — Development Guidelines

## Core Philosophy

Build production-quality software with the simplest maintainable implementation that satisfies the requirements.

Prioritize readability, debugging, maintainability, correctness, and developer control over unnecessary abstraction.

## Coding Rules

1. Prefer straightforward, explicit code over clever or overly generic solutions.
2. Do not introduce abstractions, shared components, helpers, or services unless they provide a clear practical benefit.
3. Separate components are acceptable when they make individual business flows easier to understand.
4. Avoid unnecessary architectural patterns, wrappers, configuration layers, and dependencies.
5. Reuse existing code when it genuinely improves maintainability.
6. Keep business logic easy to locate, follow, test, and modify.
7. Preserve established project conventions and technology choices. Do not introduce TypeScript or additional technologies unless explicitly requested.
8. Do not refactor unrelated working functionality.
9. Maintain proper validation, authorization, error handling, database integrity, and performance.
10. Avoid speculative future-proofing. Support current requirements with a structure that can reasonably evolve.

## Master Development Rules

1. Follow the explicitly approved master specifications.
2. Never invent business fields, dropdown values, defaults, relationships, or validation rules.
3. Use the provided Notion specifications or repository documentation as the source of truth.
4. If specifications are missing or ambiguous, ask for clarification before implementing.
5. Implement only the requested master and its necessary dependencies.
6. Keep CRUD flows, API calls, state management, and UI components straightforward and easy to debug.

## Before Implementation

- Inspect the relevant existing code.
- Identify the smallest appropriate change.
- Reuse existing architecture where suitable.
- Clarify missing business requirements before making assumptions.

## After Implementation

- Summarize what changed.
- Mention important design decisions.
- Explain any necessary complexity.
- Report verification results and remaining issues.

## Component Reusability and Abstraction Rules

1. If two features have different business behavior,
   prefer separate components.

2. If two tables look similar but have different actions
   or workflows, prefer separate implementations.

3. Reuse simple, genuinely common UI elements such as
   buttons, inputs, and dialogs.

4. Extract shared logic when it is substantial,
   identical, and improves maintainability.

5. If a reusable component requires many conditional props,
   consider separate components instead.

6. Never introduce abstractions solely for hypothetical
   future requirements.

7. Do not force code reuse at the expense of readability.

8. Some duplication is acceptable when it makes business
   logic clearer and easier to maintain.

9. Before introducing a new abstraction, evaluate whether
   it actually reduces complexity.

10. Prefer explicit, understandable implementations over
    highly configurable generic components.

**Guiding principle: Every additional abstraction must justify the complexity it introduces.**