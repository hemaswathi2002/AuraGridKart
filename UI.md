# UI notes

Clean, premium, mobile first. Not a marketplace clone.

- Colours: navy `#0F172A`, violet `#6D28D9` (primary), amber `#F59E0B` (deal highlight), background `#F8FAFC`, success `#16A34A`. Tokens live in `apps/web/tailwind.config.js`.
- Inter (self-hosted), radius 16px cards and 12px buttons, soft shadows, 44px touch targets, Lucide icons, 1280px max width.
- Sticky header with a large centred search, category strip, one static hero, no popups, no carousels.
- Every data view has a loading skeleton, an empty state, an error state with retry and success toasts.
- Price, discount, delivery date and the buy action are visible without hunting; the buy bar is sticky on mobile.
- Accessibility: alt text, visible focus, labelled controls, skip link, lazy-loaded images.

Not yet measured: the Lighthouse 90+ target. Product art is SVG placeholders; uploads keep their original format (no WebP conversion or responsive sizes yet).
