# Authentication screen design QA

- Source: `design-qa/reference.png` (2580 × 1444 pixels), supplied by the user as the old design to restore.
- Implementation: `design-qa/login-desktop.png` (1280 × 720 pixels), captured from the loaded `/login` page.
- Responsive check: `design-qa/register-mobile.png` (390 × 844 pixels) at a 390 × 844 viewport override.
- Combined comparison: `design-qa/login-comparison.png`, with both desktop images scaled to 800 pixels wide and padded without stretching.
- State: unauthenticated, light theme, empty forms.

## Findings

No actionable P0, P1, or P2 differences remain.

- Typography: the brand, large welcome heading, muted description, field labels, and lower-left marketing copy match the source hierarchy.
- Spacing and layout: the building image occupies the left 52% of the viewport; the white form area fills the right 48%. The form is centered vertically with the same field rhythm. There is no outer padding or floating card. On mobile, the image stacks above the form and all controls remain visible.
- Colors: the dark blue building image, white form area, subdued gray text, and near-black rounded button match the source.
- Image: `client/public/images/auth-building.png` is the replaceable local image used in the restored design.
- Content: registration uses the same visual system and retains the existing auth behavior.

The login-to-registration link navigated correctly, the mobile registration page rendered without overflow, browser error logs were empty, and the frontend production build passed.

## Comparison history

The intervening white-shell VR design was replaced with the old split-screen design at the user's request. The final source and implementation comparison shows matching desktop composition. A narrow screenshot initially appeared scaled during viewport transition; reloading at 390 × 844 confirmed the responsive layout.

final result: passed

---

# Workspace switcher design QA

- Source visual truth: `design-qa/workspace-switcher-reference.png` (1328 × 276 pixels; component crop supplied by the user).
- Browser-rendered implementation: `design-qa/workspace-switcher-implementation.png` (1512 × 805 pixels at a 1512 × 805 CSS viewport and browser density 1).
- Combined focused comparison: `design-qa/workspace-switcher-comparison.png` (source plus the 612 × 212 implementation region proportionally scaled to 276 pixels high).
- State: Workspace flyout open, Company picker open, Acme Retail selected.

## Findings

No actionable P0, P1, or P2 differences remain.

- Typography: the existing Inter-based stack, compact size, and semibold labels retain the reference hierarchy while matching the application's established density.
- Spacing and layout: the Context heading, two switch rows, aligned icons, chevrons, floating selection card, subtle radii, and restrained shadows match the source. The picker opens on the right because the permanent sidebar occupies the source's left-side space.
- Colors: white surfaces, deep navy copy, slate icons, neutral selected-row fill, and a limited teal active accent follow both the reference and existing tokens.
- Image quality: no raster imagery is involved. Existing Lucide icons are used consistently; there are no placeholders or custom-drawn assets.
- Copy: Context, Switch Company, Switch Branch, and Select Company/Branch accurately describe the interaction.

## Full-view comparison evidence

The implementation screenshot confirms that both cards overlay the page without resizing the sidebar or content. The source is a component-only crop, so page-level composition outside the switcher was not treated as a comparable surface.

## Focused region comparison evidence

`workspace-switcher-comparison.png` places the source and normalized implementation in one image. The menu hierarchy, row treatment, icon placement, chevrons, and selector card align visibly. The selector's right-side placement is an intentional adaptation to the left navigation rail.

## Interaction and responsive checks

- Workspace icon opens and closes the Context flyout.
- Switch Company opens the company card and updates the header immediately.
- Switching company selects its default branch.
- Switch Branch lists only branches for the selected company.
- Selecting an option closes the nested picker while preserving the main Context menu.
- The nested picker stacks inside the flyout at the existing small-screen breakpoint.
- Browser console errors checked: none.

## Comparison history

The initial browser comparison found no P0/P1/P2 visual issues, so no blocking visual iteration was required.

## Follow-up polish

- [P3] The reference uses a dot for the current company; the implementation uses a checkmark because multiple choices are visible at once.

final result: passed

---

# Flyout padding refinement QA

- Source visual truth: `/var/folders/mr/42zm75xj0sq65jwx7t9xxl_m0000gn/T/codex-clipboard-72d20ea1-c56d-4584-8e32-59a6e61ddcf0.png` (3024 × 1724 pixels, equivalent to a 1512 × 862 @2x design reference).
- Implementation: `design-qa/flyout-padding-final.jpg` (1512 × 862 pixels) at a 1512 × 862 CSS viewport.
- Combined comparison: `design-qa/flyout-padding-comparison.jpg`.
- State: Masters flyout open, desktop, light theme.

## Findings

No actionable P0, P1, or P2 differences remain for the requested spacing change.

- The Masters flyout now has a generous outer inset, clearer heading separation, balanced row and column gaps, and padded menu items matching the reference rhythm.
- Both columns remain aligned, all labels stay on one line, and the active state remains readable.
- The Workspace flyout uses the same increased outer padding and adds space between the company and branch controls without changing behavior.
- Colors, icon style, typography hierarchy, navigation, and responsive behavior remain consistent with the existing application.

## Comparison history

The first pass increased padding but left the columns too narrow, causing Payment Account to wrap. The flyout was widened and column spacing adjusted; the final capture shows every label on one line with the requested breathing room.

final result: passed

---

# Retail workspace design QA

- Source visual truth: `design-qa/retail-reference.png` (3024 × 1724 pixels), supplied pharmacy UI screenshot.
- Implementation: `design-qa/retail-desktop-final.jpg` (1692 × 965 captured pixels) from the temporary authenticated UI preview. Browser CSS viewport: 1862 × 1062; screenshot capture scaled both dimensions by about 0.909.
- Combined comparison: `design-qa/retail-comparison.jpg`; the source was resized to the captured implementation dimensions for a same-state layout comparison.
- Mobile check: `design-qa/retail-mobile.jpg` at a 390 × 844 CSS viewport.
- State: Masters → Company, no company data in the current API. The source has populated pharmacy records; the implementation intentionally shows an empty retail company table. A temporary development preview route was removed after capture.

## Findings

No actionable P0, P1, or P2 differences remain in the shared layout. The source's populated rows, pharmacy-specific fields, company creation button, and active transaction controls are outside the current UI-only scope and were not represented as working features.

- Typography: compact system sans text, uppercase headings, muted descriptions, and dense navigation follow the source hierarchy. The product name and module copy use Retail Billing terminology.
- Spacing and layout: the dark header, 65px icon rail, 68px module bar, content inset, and full-width table align closely with the source. The final table starts near the same vertical position and extends toward the viewport bottom.
- Colors: navy header and rail, teal active states, soft blue-gray borders, striped table rows, and white content reproduce the reference palette.
- Image and icons: the source logo was replaced with the existing Lucide receipt icon to keep Retail Billing branding independent. No source application assets or code were copied.
- Content: master names follow the finalized V1 specification. Units are read-only constants. Company and branch selectors have honest empty states until authorized company data is available.
- Interaction and responsiveness: the Masters menu opened, the Units view displayed all 13 constants, the mobile rail opened, and no horizontal body overflow occurred at 390px. Browser error logs were empty.

## Comparison history

The first rendered pass placed the table too high above a short container and showed an API implementation notice in the product area. I removed the notice and extra eyebrow, and extended the table to the lower viewport. The final desktop comparison and mobile check showed no remaining shared-layout issue.

## Follow-up polish

- Replace the empty company state with authorized company records once the company API is implemented.
- Add master forms and transaction screens when their frontend scope is approved; the current navigation intentionally keeps those sections at a shell state.

final result: passed
