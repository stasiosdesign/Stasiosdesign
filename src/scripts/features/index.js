/* ---------------------------------------------------------------------------
   SITE FEATURES

   The site's own behaviours, as self-contained features that app.js mounts.

   Every page is a full page load (app.js), so each feature mounts once per
   page and lives as long as the page does.

   Page features  - mount(container, page). Scoped to the page's content.
                    Work that needs real layout (scroll triggers) goes through
                    page.onReady(), which runs once the page has settled.

   Shell features - mount(). Bound to the shell around the content: the menu,
                    the cursor labels.
--------------------------------------------------------------------------- */
import { textReveals } from './text-reveals.js';
import { phoneSlideIn } from './phone-slide-in.js';
import { forms } from './forms.js';
import { magnetCursor } from './magnet-cursor.js';
import { menu } from './menu.js';
import { prefetch } from './prefetch.js';
import { hamburgerAutoHide } from './hamburger-auto-hide.js';

export const shellFeatures = [magnetCursor, menu, hamburgerAutoHide, prefetch];
export const pageFeatures = [textReveals, phoneSlideIn, forms];
