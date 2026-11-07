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
