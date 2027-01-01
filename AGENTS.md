# AGENTS.md

## Guiding principles

- Preserve the existing structure, conventions, and tooling. Make focused changes that solve the requested problem without unrelated refactoring.
- Keep the implementation as simple as the project allows. Prefer native browser capabilities for lightweight static games; don’t introduce frameworks, build tools, or dependencies unless requested or needed.
- Keep game mechanics independent from presentation where practical. Screens and controls should reflect game state, not become the source of truth for it.
- Preserve existing player progress and user-authored material when changing code or data structures.

## Naming and formatting

- Use camelCase for JavaScript filenames, variables, and functions. Use descriptive names rather than unexplained abbreviations.
- Follow the existing JavaScript style: four-space indentation, double-quoted strings, and no semicolons.
- Use `const` by default and `let` only when a binding must be reassigned.
- Use `UPPER_SNAKE_CASE` for module-level constants that represent fixed configuration or enumerated values.
- Use named ES module imports and exports. Keep browser globals and implicit cross-module dependencies to a minimum.
- Use kebab-case for CSS classes, HTML IDs, data attributes, and CSS custom properties. Keep HTML IDs unique.
- Match surrounding code when a repository already has a different established convention.

## JavaScript modules

- Keep the entry module focused on wiring modules together and starting the application.
- Put feature behavior in focused modules. Pass state, DOM references, and required callbacks explicitly rather than relying on unrelated global variables.
- Keep reusable helpers in a shared module when multiple features need the same behavior; don’t duplicate slightly different versions.
- Separate event-listener registration from initialization or rendering when it makes module behavior easier to follow.
- Prefer small functions with clear responsibilities, named event handlers, and early returns for invalid or inapplicable actions.
- Use frozen objects for shared sets of fixed options or identifiers when that matches existing patterns. Avoid scattering repeated string literals for the same concept.
- Name any magic numbers or quantities with constants instead of leaving them inline and hard to parse.
- Keep balance/tuning constants near the mechanics that use them when their scope is local for ease of tweaking; use a shared module only when several features genuinely need the same values.

## Game state and mechanics

- Maintain a clear source of truth for gameplay state. Update it through the game’s established actions or state-management paths.
- Separate durable gameplay state from temporary interface state, such as the currently selected screen, unless restoring that interface state is intentional.
- Represent important mechanics explicitly with stable IDs, values, or flags rather than inferring them from incidental DOM structure.
- Keep state transitions coherent: validate an action, update the relevant state, then update the UI from that state.
- Make repeatable checks and actions safe to invoke more than once where appropriate.
- For mechanics with multiple prerequisites, evaluate the complete condition so prerequisites can be satisfied in different orders.
- Keep delayed presentation separate from state changes. Guard asynchronous callbacks so outdated timers or transitions cannot overwrite newer state.
- Keep gameplay coordinates and collision thresholds normalized to the host viewport so embedded landscape sizes stay in sync with rendering.
- Keep entity dimensions used by gameplay checks in sync with their rendered dimensions, especially when scaling entities by lane or type.
- Separate traffic on the same lane into non-overlapping depth tracks when their paths should not intersect.

## HTML and DOM

- Use semantic HTML elements and native controls where possible. Include the document language, character encoding, and viewport metadata.
- Load browser code as ES modules and keep presentation in CSS rather than assigning layout dimensions in JavaScript.
- Use `<template>` elements for repeated or dynamically created UI. Clone templates and populate the result rather than duplicating markup in JavaScript.
- Use `textContent` or text nodes for dynamic text. Do not use `innerHTML` to render player input or other dynamic content.
- Validate values before placing them in sensitive DOM attributes, URLs, or navigation targets.
- Use stable `data-*` attributes to connect dynamic controls to behavior. Prefer event delegation for repeated or frequently replaced elements when appropriate.
- Use native forms and buttons for actions. Give inputs labels, connect validation messages to their fields, and provide visible, announced feedback for errors and important status changes.
- Ensure interactive behavior is keyboard-accessible and provide appropriate accessible names, focus handling, and ARIA attributes where native HTML is insufficient.
- When choosing input-specific help, prefer the actual input that opened it; use device capabilities as a fallback rather than inferring from screen size alone.

## CSS

- Define shared visual tokens—such as colors, spacing, typography, borders, and transitions—as custom properties under `:root`.
- Organize styles into readable sections by component or feature. Use one declaration per line and follow existing selector and modifier patterns.
- Keep component and state selectors consistent. Avoid repeating values that should use a shared token.
- Use `:focus-visible` styles for keyboard interaction and honor `prefers-reduced-motion` for animations and transitions.
- Make layouts responsive with CSS to fill the host/embed viewport; avoid fixed canvas sizing or trying to force device orientation.
- Anchor moving entities to their owning playfield and express their placement relative to it; use explicit stacking order for overlapping depth planes.
- Preserve asset aspect ratios when conveying perspective; scale uniformly rather than independently compressing width or height.
- Check that hidden, disabled, selected, and error states remain visually and functionally distinct.
- If a custom display rule can override the browser's `[hidden]` behavior, add an explicit hidden-state rule and verify the corresponding transitions.

## Persistence

- Add persistence only when the game needs it. Store the minimum state required to resume play.
- Treat loaded save data as untrusted input. Validate its version, shape, types, and identifiers before applying it.
- Version the save format and use explicit migrations when compatibility is required. Don’t silently erase or ignore a player’s save after a format change.
- Handle storage, load, migration, and reset failures explicitly. Don’t present a failed operation as a success or silently replace a player’s data with defaults.

## Quality and verification

- Inspect the affected modules and their consumers before editing. Preserve unrelated work and keep shared behavior consistent across all affected views.
- Add focused tests for new or changed mechanics, state transitions, save handling, and important edge cases. Use the project’s existing test setup.
- Run the smallest relevant test, lint, or build command available in the repository.
- For lightweight projects without test tooling, syntax-check changed JavaScript modules where possible and test the relevant interaction in a browser.
- Check responsive layouts and keyboard interaction when UI behavior changes.
- Review the final diff for unintended changes and whitespace errors. Don’t claim validation that wasn’t run.