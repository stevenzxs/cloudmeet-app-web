# Mobile Meeting Full-Bleed Iframe Design

## Intent

Fix the mobile browser meeting route so the embedded Jitsi iframe fills the entire viewport and the existing custom toolbar floats over it, anchored to the bottom. The current toolbar slot participates in flex layout and reserves 60px, while the original missing parent height caused the iframe to collapse to zero.

## Goals and non-goals

- Goal: make the mobile meeting stage and iframe cover the full viewport.
- Goal: overlay the existing custom toolbar at the bottom without reserving iframe height; keep the toolbar interactive above the iframe.
- Non-goals: change toolbar controls, alter desktop/Android meeting layouts, change Jitsi origin configuration, or deploy/release the fix.

## Approaches

- Chosen: establish the mobile page's full viewport height, then in mobile-browser mode position the existing toolbar slot absolutely at the bottom above the iframe. The Jitsi frame remains the full-size flex child; the toolbar overlays it and does not consume space.
- Alternative: restructure the stage as a CSS grid with iframe and toolbar sharing one grid area. Rejected because the existing stage is already a flex layout and a mode-scoped overlay rule is smaller and preserves the current component structure.

## Constraints

- Keep changes in `jitsi-meet-web` and preserve the checked-in `VITE_JITSI_SERVER` configuration.
- Do not publish a candidate built with an unintended Jitsi iframe origin.
- Verify the mobile viewport layout and iframe origin before any release; deployment is out of scope unless separately requested.

## Verification

Use browser regression checks at phone and desktop-sized viewports: assert the mobile route's iframe fills the stage, the toolbar is at the bottom with a higher stacking order, and the toolbar does not reduce iframe height. Confirm desktop and Android toolbar layout rules remain unchanged. Run the repository's relevant tests and build.
