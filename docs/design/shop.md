# Thriv shop

The shop now follows the Ralph Lauren collection-page reference requested on 21 October 2026. The previous Anton/editorial shop composition is superseded. Scope: localhost only; homepage and other shopping-route bodies retain their design.

## Direction contract

**Thesis:** A restrained fashion catalogue led by a wide collection banner, serif typography, large square-edged photographs and a compact shopping interface.

**Own-world:** White catalogue ground, navy `#061F35` text and delivery strip, denim `#1C2431` placeholder banner, neutral `#EEEDEA` photo panels, locally hosted Libre Caslon Display headings/product titles and existing Inter supporting text. The shop has its own overlay-header and white-footer variants; shared branding and links remain Thriv's.

**Story:** Understand the denim/graphic-tee offer, choose a category, refine by brand/fit/condition, inspect a piece or save it, then add the fixed denim size or a chosen tee size to the existing cart.

**First viewport:** Delivery strip and overlay wordmark/navigation above a wide banner. Left-aligned breadcrumb, collection heading, expandable description and outlined category pills. Below: slim results/filter bar and a three-column grid with 1px horizontal gutters and 3:4 media. Mobile uses two columns and horizontally scrollable category pills.

**Form:** Follow the supplied reference directly. Filter & Sort opens a native right-side modal drawer, half-width on desktop and full-width on mobile, with sorting, search, category, size, style, brand and condition. Existing URL state, browser history, saved pieces, stock rules and size-aware quick add remain. Show 30 products initially with View more/View All controls.

**Finish:** Run build, TypeScript and ESLint, review code, then compare desktop/mobile renders and interactions against the reference when browser access is available. Keep all changes local.

## Implementation boundaries

- Homepage and other catalogue-card consumers keep their current composition.
- Preserve the current server-rendered initial catalogue and error status, static revalidation, isolated URL-query Suspense bridge, and API retry. No database/backend/cache redesign.
- Existing cart/wishlist providers, stock checks, price formatting, and quick-add logic remain in use.
- Product photography uses the centralized `data/homepage.ts` mappings or catalogue images. The collection banner is mapped in `data/shop.ts`. No replacement photography is fetched.
- Reduced motion, native dialog focus trapping/Escape, native filter selects, visible focus, 44px actions, and polite result announcements remain available.

## Verification

The reference's desktop banner, grid, product details and open filter drawer were inspected in the browser. Localhost browser observation was explicitly blocked by browser security policy; do not claim visual, responsive or browser-interaction verification of this replacement. Owner screenshots are needed for the final visual pass. Earlier screenshot/interaction results applied to the superseded design. Photographs remain labelled placeholders until supplied.

TypeScript, targeted ESLint, and the production build passed. The final build had catalogue network access and generated the actual product routes successfully. Independent code review found no material defects; it did not substitute for visual/runtime verification. No GitHub push or deployment was performed.
