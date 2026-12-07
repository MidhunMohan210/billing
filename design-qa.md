# Company and branch list design QA

## Tailwind migration verification

- The authentication UI, application shell, sidebar and flyouts, module navigation, tables, pagination, company onboarding, master forms, dialogs, notices, loading states, and responsive layouts now use Tailwind utilities directly in JSX.
- `client/src/index.css` now contains only Tailwind imports, theme tokens, dark-mode variables, and base-layer defaults; all page-specific CSS selectors were removed.
- Browser evidence: `design-qa/tailwind-migration-company.png` for the authenticated shell and master-list surface. The login/register source was already Tailwind-based and was retained.
- Desktop workspace bounds remained 59px–1440px with the fixed footer at the viewport bottom. The mobile body remained 390px wide while the wide table scrolled internally.
- Workspace and nested company picker interactions were exercised successfully. Browser warning/error logs were empty, and the production build passed.

final result: passed

---

- Source visual truth: the two user-supplied screenshots at `/var/folders/mr/42zm75xj0sq65jwx7t9xxl_m0000gn/T/codex-clipboard-bb671abb-0f53-430d-a97e-b6766900d6f9.png` and `/var/folders/mr/42zm75xj0sq65jwx7t9xxl_m0000gn/T/codex-clipboard-3639fa8a-9cee-465b-99bd-821386a2df26.png`.
- Browser-rendered implementation: `design-qa/company-list-final.png`, `design-qa/branch-list-final.png`, and `design-qa/branch-list-mobile.png`.
- Attached-header refinement: `design-qa/company-header-attached.png`.
- Full-width table refinement: `design-qa/company-table-full-width.png`.
- Navigation separation refinement: `design-qa/navigation-shadow-separation.png`; the module navigation now casts a 5px/14px soft shadow over the attached Company/Branch toolbar.
- Desktop state: 1440 × 900 viewport override with 12 mock records, page 1 of 2.
- Responsive state: narrow mobile viewport with the branch list horizontally scrollable inside its card and no body-level horizontal overflow.

## Findings

No actionable P0, P1, or P2 differences remain for the requested list redesign.

- The company and branch titles now sit inside a raised white section matching the dashboard/report card treatment. The title remains on the left; search and an icon-only add button sit on the right.
- The toolbar is attached directly beneath the Dashboard/Transactions/Reports navigation with no vertical gap. Browser measurements confirmed the desktop navigation bottom and toolbar top both at 122px, and the mobile values both at 133px.
- Both list tables consume all remaining viewport height. Only the table body scrolls, the column header stays visible, and the pagination footer remains fixed to the bottom of the card.
- The table and pagination now span the entire workspace from the navigation rail to the right viewport edge. Browser measurements confirmed identical desktop bounds for the workspace, toolbar, and table (`59px` to `1440px`), and full `0px` to `390px` bounds on mobile without body overflow.
- The pagination matches the reference structure: visible-record range on the left and previous/page-count/next controls on the right.
- Search filters the current master immediately and updates the result range. Browser verification returned `Showing 1–1 of 1` for the `Koco` query.
- The company and branch layouts use the same shared implementation while preserving their distinct columns, default-branch action, status badges, edit actions, permissions, and dialogs.
- At the narrow viewport, the header controls stack cleanly, the card fills the remaining height, and wide columns scroll inside the table rather than widening the page.
- Browser console warning and error logs were empty. The production build passed.

final result: passed

---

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

---

# Company and Branch table reference refinement

- Source visual truth: `/var/folders/mr/42zm75xj0sq65jwx7t9xxl_m0000gn/T/codex-clipboard-0cf98004-66d6-4b61-a1cb-5487f3ece570.png` (1874 × 542 pixels).
- Implementation: `design-qa/master-table-desktop.png` (977 × 365 pixels / CSS viewport, density 1), rendered from the real BranchMaster with a temporary Redux and TanStack Query fixture containing the three reference branches. The temporary preview files were removed after verification; production authentication was preserved.
- Full and focused table comparison: `design-qa/master-table-comparison.png`. The source was normalized to 937 × 271 (@2x → @1x). The implementation table region at x20/y94 was cropped to the same dimensions. All relevant table typography, rows, badges, actions, menu and footer are readable in this combined input, so another zoomed comparison was unnecessary.
- Mobile evidence: `design-qa/master-table-mobile.png` (390 × 650 viewport, density 1).
- State: light theme, three active branches, Main Branch action menu open. Pala Branch is selected in Redux; Kottayam Central Branch is default.

## Findings

No actionable P0/P1/P2 differences remain within the requested scope.

- Fonts and typography: retained the existing system sans font and compact application scale, with bold uppercase slate headings, dark branch names, normal-case status labels and menu text.
- Spacing and layout: increased row and cell padding, widened the branch/name column, centered default/status values, aligned actions to the right, and put Make default in the overflow menu. The footer is white with a restrained border.
- Colors and tokens: white rows, pale slate header, green active pills with a dot, blue default pill with a filled star, neutral menu labels, and subtle card/menu borders and shadows match the reference treatment.
- Asset fidelity: no raster assets are needed; the existing Lucide icon library supplies edit, ellipsis, star, status dot and reactivation icons.
- Copy and behavior: existing names, codes and phone data are preserved. Make default opens the original confirmation flow. Deactivate restrictions and tooltips remain intact. Delete is intentionally omitted because there is no approved delete flow. Existing pagination controls and both grid-line directions, including the fill-height empty grid, are intentionally preserved.
- Mobile: the table scrolls horizontally within its card, branch labels wrap, and pagination remains visible. The desktop-only reference does not prescribe a different mobile layout.
- At the short comparison viewport, the table retains internal vertical scrolling and the fixed pagination footer, as required by the existing workspace layout.

## Comparison history

- Initial desktop check: the name column was narrower and the footer taller than the reference. Increased the name column to 30% and reduced the footer minimum height from 62px to 52px.
- Final capture: the combined reference/implementation comparison shows the revised proportions, matching badge/menu hierarchy and preserved grid lines. No further P0/P1/P2 corrections were identified.

## Verification

- Browser: menu opening, Make default confirmation and cancellation checked; desktop and mobile screenshots captured. Browser console error logs were empty.
- Complete frontend Vitest suite: 10 files, 98 tests passed, including selected-workspace deactivation regressions and two relocated Make default tests.
- Production build: passed; existing bundle-size warning remains.

final result: passed
