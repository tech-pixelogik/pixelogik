# Responsive Implementation Guide (phones, iPads, desktops, portrait and landscape)

Audience: whoever implements and tests the layout work on this site.
Scope: the public website. The admin area is desktop-first and is out of scope (see section 11).

How to read this document:
- **Current** describes what the code does today. It was read from the source, not run on devices.
- **Target** is the behaviour to aim for. It is a proposal, not something that exists yet.
- **Verify** lists the checks to run. Treat anything marked "verify" as unconfirmed.

---

## 1. What exists today (facts from the code)

| Area | What the code does | Where |
|---|---|---|
| Viewport | `width=device-width`, `initialScale: 1`, `minimumScale: 1` | `src/app/layout.tsx` |
| Overflow guard | `html, body { overflow-x: clip }` (falls back to `hidden`) so nothing pokes out and makes iOS zoom out | `src/app/globals.css` |
| iPad rotation fix | Re-applies the viewport meta tag and fires a resize after `orientationchange` on iOS/iPadOS | `src/components/layout/OrientationFix.tsx` |
| Breakpoints | Tailwind defaults (`sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536) plus about 160 custom `min-[Npx]:` values. No custom `screens` in `tailwind.config.ts` | everywhere |
| Tablet rules | Dedicated `@media` blocks in `globals.css`: 700–1370px (all iPads), 1000–1279px portrait, 1025–1279px landscape, 1020–1040px with min-height 1100px (iPad Pro 12.9 portrait), 1280–1380px landscape | `src/app/globals.css` |
| Page-module CSS | Own breakpoints (640 / 767 / 959 / 1080 / 1200 px) | `components/projects/blog.module.css`, `components/projects/detail.module.css`, `components/services/ServiceCards.module.css`, `components/services/video-production.module.css` |
| Dynamic viewport units | `dvh` / `svh` already used in: HeroScrollSequence, AboutHeroSequence, AboutStoryTimeline, ServicesHeroSequence, MediaProduction, SpecialtySection, PortfolioHero, CareersApplyModal, services pages | see file list |
| Viewport-height units (`vh`, `h-screen`, `min-h-screen`) still present | ServicesProcess, PortfolioIntro, ImageLightboxModal, UniversalVideoPlayer, ContactPageClient, CareersPageClient, error/login/not-found pages, and several `page.tsx` files | verify each (section 5.2) |
| JS width checks (`innerWidth` / `matchMedia`) | HeroScrollSequence, AboutHeroSequence, AboutStoryTimeline, ServicesHeroSequence, ServicesProcess, OurWork, TeamSection, ParticlesBackground, PixelDivider, MasonryGrid, PortfolioShowcase, CareersStories, ContactSocialSection, ImageLightboxModal, ServiceCardTransitions, AnimatedFooterLogo, BlogDetail | verify each (section 5.3) |
| Safe-area insets | Used only in `CareersApplyModal.tsx` | |

---

## 2. Device matrix to design and test against

CSS widths (portrait). In landscape, swap width and height.

| Class | Device examples | Portrait (w × h) | Landscape (w × h) |
|---|---|---|---|
| Small phone | iPhone SE, small Android | 360–375 × 640–667 | 640–667 × 360–375 |
| Standard phone | iPhone 15/16, Pixel | 390–412 × 844–915 | 844–915 × 390–412 |
| Large phone | iPhone Pro Max, Plus | 430–440 × 932–956 | 932–956 × 430–440 |
| Foldable | Galaxy Z Fold | 280 (cover) / ~690 (open) × ~650–900 | |
| iPad mini | iPad mini 6/7 | 744 × 1133 | 1133 × 744 |
| iPad / iPad Air | 10.2"–11" Air | 810–820 × 1080–1180 | 1080–1180 × 810–820 |
| iPad Pro 11" | | 834 × 1194 | 1194 × 834 |
| iPad Pro 12.9"/13" | | 1024 × 1366 | 1366 × 1024 |
| Laptop / desktop | | | 1280–1920+ |
| Very large | 4K / ultrawide | 2400+ | |

Landscape phones (about 844 × 390) are the case most often missed: they are wide enough to trigger `md`/`lg` layouts but have only about 390px of height, so anything sized with `vh` or a fixed height breaks.

---

## 3. Breakpoint strategy

Do not rename the existing breakpoints (too many call sites). Instead, document the tiers and map every section to them.

| Tier | Width | Typical devices | Tailwind prefix |
|---|---|---|---|
| T0 phone | < 640 | all phones portrait | (none) / `max-sm:` |
| T1 large phone / small tablet | 640–767 | phones landscape, foldable open, iPad mini narrow windows | `sm:` |
| T2 tablet portrait | 768–1023 | iPad mini/Air/Pro 11 portrait | `md:` |
| T3 tablet landscape / small laptop | 1024–1279 | iPad landscape, iPad Pro 12.9 portrait | `lg:` |
| T4 desktop | 1280–1535 | laptops | `xl:` |
| T5 large desktop | ≥ 1536 | desktops, 4K | `2xl:` |

Rules:
1. Mobile first. Base classes are the phone layout; add `sm:`, `md:`, `lg:` upwards.
2. Add orientation-based rules only where a layout needs them, never as the main mechanism. iPad Pro 12.9" portrait (1024 wide) falls in T3, the same tier as iPad landscape, which is why the current code has special-case rules. Prefer content-driven sizing so the special cases are not needed.
3. Add a height guard for landscape phones. In `tailwind.config.ts`, add a screen like `short: { raw: "(max-height: 500px) and (orientation: landscape)" }` and use `short:` to relax hero heights and stack less.
4. Keep the custom `min-[Npx]:` values, but record them in the section tables below so they can be reviewed.

---

## 4. Global fixes (do these first)

### 4.1 Viewport and safe areas
- In `layout.tsx` add `viewportFit: "cover"` to the `viewport` export.
- Add safe-area padding to fixed/sticky elements: header, WhatsApp button, any bottom-fixed bar, full-screen modals. Example: `pb-[max(1rem,env(safe-area-inset-bottom))]`, `pl-[env(safe-area-inset-left)]`.
- Landscape iPhones with a notch need left/right insets on the header and footer content.

### 4.2 Heights
- Replace `h-screen` / `min-h-screen` / `100vh` with `h-dvh` / `min-h-dvh` (Tailwind 3.4+) or `100svh` for full-height sections. On phones the browser toolbar changes the visible height as you scroll, so plain `vh` causes jumps and cut-off content.
- Use `svh` for "must fit on first screen" and `dvh` for layouts that should follow the toolbar.
- Avoid fixed pixel heights on sections that contain text. Use `min-height` so content can grow.

### 4.3 Fixed-height rules in `globals.css`
The tablet blocks set fixed heights with `!important`, for example `.services-process-section { height: 560px !important }` and `.homepage-specialty-section { height: 800px !important }`. These break when text wraps differently or a new device size lands between ranges.
- Convert to `min-height` where possible.
- Remove `!important` once the section's own classes are correct.
- Keep a short comment on each rule: which device it targets and why.

### 4.4 JS width checks
Components that read `window.innerWidth` in render or in effects can mismatch on rotation and during server rendering. Standardise on one hook:
- Create `src/hooks/useMediaQuery.ts` using `matchMedia(query)` with a `change` listener and an `isClient` guard.
- Replace direct `innerWidth` checks with `useMediaQuery("(max-width: 639px)")` (and similar).
- Where only CSS changes, use CSS instead of JS.

### 4.5 Touch and input
- Tap targets: at least 44 × 44 px (buttons, icon links, pagination dots, carousel arrows, close buttons).
- Do not hide content behind hover only. Every hover popup (team hotspots, trusted-client cards, social popup cards) needs a tap path; `@media (hover: none)` rules exist in `globals.css`, verify they cover each one.
- Horizontal swipe areas (team cards, tab strips, carousels) should use `overscroll-x-contain` and must not block vertical page scroll. Test by swiping diagonally.
- Form fields: use `font-size: 16px` or more on inputs, or iOS zooms the page on focus. Check the contact, careers and inquiry forms.

### 4.6 Media
- Every `<Image>` should have a correct `sizes` attribute so phones do not download desktop-size files.
- Hero videos: provide a poster, do not autoplay heavy video on data-saver or low-power; check `prefers-reduced-motion`.
- Lazy-load everything below the first screen.

### 4.7 Typography
- Prefer `clamp()` for large headings so they scale smoothly between phone and desktop instead of jumping at breakpoints.
- Check long unbroken strings (Arabic names, URLs, emails) for overflow. Use `overflow-wrap: anywhere` where needed.
- RTL and Arabic text appear in client logos and possibly content. Check that text direction and alignment are right in cards.

---

## 5. Items that need a specific check

### 5.1 Full-height sections (`vh` still in use)
Check each at: small phone portrait, phone landscape, iPad portrait, iPad landscape.
`ServicesProcess`, `PortfolioIntro`, `ImageLightboxModal`, `UniversalVideoPlayer`, `ContactPageClient`, `CareersPageClient`, `error.tsx`, `global-error.tsx`, `login/page.tsx`, `not-found.tsx`, `app/page.tsx`, `app/about/page.tsx`, `app/portfolio/page.tsx`, `app/services/page.tsx`, `app/services/[slug]/page.tsx`.

### 5.2 Scroll-pinned hero sequences
`HeroScrollSequence`, `AboutHeroSequence`, `ServicesHeroSequence`, `AboutStoryTimeline` use GSAP scroll triggers with scroll length and radius set by `innerWidth < 640`.
- Verify the animation on phone landscape (short height) and iPad portrait.
- Verify that rotating the device recalculates the trigger (they already guard `lastWidth`; check on a real iPad).
- On iOS, pinned sections can jump when the address bar collapses; enable `ScrollTrigger.config({ ignoreMobileResize: true })` if you see this.

### 5.3 JS-driven layouts
`OurWork` (isMobile), `TeamSection` (matchMedia 768), `MasonryGrid`, `PortfolioShowcase`, `ContactSocialSection`, `ImageLightboxModal`. Move to the shared `useMediaQuery` hook (4.4) and test on rotation.

---

## 6. Section-by-section specification

Format per section: **Current** (from the code), **Target** (what to implement), **Verify**.
"Cols" means grid columns. Where I write "Current: not checked", I did not read that section's CSS.

### 6.1 Site-wide

#### Header (`components/layout/Header.tsx`, `ConditionalHeader.tsx`)
- **Current:** mobile menu state (`isMobileMenuOpen`); hamburger on small screens.
- **Target:**
  - T0–T2 (< 1024): hamburger with a full-height drawer using `dvh`; links 48px tall; close button 44px.
  - T3+ (≥ 1024): full nav. iPad landscape (1024–1194) must show the full nav without wrapping to two lines; if it does not fit, keep the hamburger up to 1180px.
  - Safe-area top padding; sticky header must not cover anchored content (`scroll-margin-top`).
- **Verify:** open and close the drawer in both orientations; body scroll locks while it is open; no horizontal overflow.

#### Footer (`Footer.tsx`, `ConditionalFooter.tsx`, `AnimatedFooterLogo.tsx`)
- **Current:** animated wordmark uses a JS size check.
- **Target:**
  - T0: single column, links stacked, wordmark scaled to container width.
  - T1–T2: 2 columns.
  - T3+: full multi-column layout.
  - Bottom padding includes `env(safe-area-inset-bottom)`.
- **Verify:** wordmark animation runs and resizes after rotation; links are 44px tap targets.

#### WhatsApp floating button (`WhatsAppButton.tsx`)
- **Target:** keep it clear of the footer content and of the iOS home indicator (`bottom: max(1rem, env(safe-area-inset-bottom))`); in phone landscape, shrink it and keep it off the content.

#### 404 / error pages
- **Target:** `min-h-dvh`, content centred, readable at 360px.

### 6.2 Home page (`app/page.tsx`)

#### Hero (`HeroScrollSequence.tsx`, `HeroMediaPreloader.tsx`)
- **Current:** pinned scroll animation; scroll length 80% on phones, 150% otherwise; smaller radius on phones; some motion off below 640.
- **Target:**
  - T0: short pin (80%), no parallax, poster image if video is not ready.
  - T1–T2 (including phone landscape and iPad portrait): the animation must fit the visible height; use the `short:` screen for phone landscape (reduce text size, hide secondary text).
  - T3+: full animation.
- **Verify:** no blank gap after the pin ends; no jump when the browser toolbar collapses; works when rotating mid-scroll.

#### Statistics (`Statistics.tsx`, `AnimatedCounter.tsx`)
- **Current:** has special iPad-portrait handling (`.homepage-stats-cta` margin rule).
- **Target:** T0 stack 1–2 per row; T2 3 per row; T3+ 4 per row. Numbers use `clamp()`; the CTA must not collide with the next section in iPad portrait.

#### Media production (`MediaProductionIntro.tsx`, `MediaProduction.tsx`)
- **Current:** `dvh`/`svh` used.
- **Target:** T0 stacked, video full width with 16:9 aspect; T2+ two-column. Do not rely on a fixed height; use `aspect-video`.

#### Specialty (`SpecialtySection.tsx`)
- **Current:** `.homepage-specialty-section` is forced to 800px high on iPad portrait (1000–1279 wide).
- **Target:** replace the fixed height with `min-height` driven by content; the 3×3-style image grid scales by container width; on phones show fewer images (use the first 6–9).
- **Verify:** no cropped text or overlapping images between 1000 and 1279px.

#### Our Work (`OurWork.tsx`)
- **Current:** `isMobile` JS switch.
- **Target:** T0 horizontal swipe cards (snap), T2 2 cards visible, T3+ full layout. Move to `useMediaQuery`.

#### Trusted clients (`TrustedClients.tsx`)
- **Current:** 3 logos per row on phones, 6 from `md`; auto-swap paused on hover; stagger animation.
- **Target:** keep. On touch devices there is no hover, so the swap pauses only while a logo card is open. Confirm that is acceptable. Logo cell heights: 76 / 96 / 88 / 124 / 148 px by breakpoint (already set).
- **Verify:** tap opens the card; the card does not overflow the screen at 360px; Arabic logos remain legible.

#### Stories / projects (`StoriesProjects.tsx`, `StorySection.tsx`)
- **Current:** `.homepage-stories-grid` is forced to 2 columns on iPad portrait.
- **Target:** T0 1 column, T1–T2 2 columns, T3+ 3 columns; card title uses the shared inline formatter so spacing matches across cards.

### 6.3 About (`app/about/page.tsx`)

#### Hero (`AboutHeroSequence.tsx`)
- **Current:** scroll sequence with JS width check; special iPad portrait flex-direction rule.
- **Target:** same rules as the home hero; on iPad portrait use a column layout; on phone landscape reduce height and text.

#### Stats grid (`AboutStatsGrid.tsx`)
- **Target:** T0 2 columns, T2 3–4, T3+ 4. Check long labels in 2 columns at 360px.

#### Story timeline (`AboutStoryTimeline.tsx`)
- **Current:** pinned, JS width checks.
- **Target:** T0 vertical timeline with no pin; T2+ horizontal or pinned timeline. Check that the pin does not cut content on iPad landscape (about 810–834px height).

#### Trusted clients (`AboutTrustedClients.tsx`)
- **Current:** category tab strip scrolls horizontally (touch native, mouse drag added); logo grid like the home page.
- **Target:** tab strip never wraps; active tab scrolls into view; grid as in the home page.

#### Team (`TeamSection.tsx`)
- **Current:** below `md` (768): swipeable member cards (2 visible); from `md`: team photo with hotspot pins, auto-advancing every 8s on desktop.
- **Target:** keep. For iPad portrait (744–834) the hotspot layout is used; tooltips must stay inside the viewport (a viewport-aware positioning function exists; verify on iPad mini portrait and landscape). Touch needs tap-to-open on hotspots.

#### Inquiry form (`ProjectInquiry.tsx`, `StoryPhoneField.tsx`)
- **Target:** single column up to T2; inputs 16px; phone field and country selector usable with the on-screen keyboard (the page must scroll the focused field into view, `scroll-margin`).

### 6.4 Services (`app/services/page.tsx`, `[slug]/page.tsx`)

#### Hero (`ServicesHeroSequence.tsx`) and Process (`ServicesProcess.tsx`)
- **Current:** `.services-process-section` is forced to 560px high on iPad landscape (1025–1279 wide).
- **Target:** replace with `min-height`; cards in the process list wrap to 2 columns in T2, 1 in T0. Verify the 560px rule does not clip content at 1180×820.

#### Service cards (`ServiceCards.module.css`, `ServiceCardTransitions.tsx`, `ServicesList.tsx`, `ServiceFeaturedShowcase.tsx`, `RemainingServices.tsx`)
- **Target:** T0 1 column (or swipe strip for `RemainingServices`), T2 2 columns, T3+ 3 columns; hover-only effects replaced by tap or visible state on touch.

#### FAQ (`ServicesFAQ.tsx`)
- **Target:** accordion; tap targets 48px; answers must not be clipped in landscape.

#### Service detail pages (`[slug]/page.tsx`, `components/services/video-production.module.css`)
- **Current:** uses `dvh/svh` in places.
- **Target:** hero image/video aspect-ratio based; pricing or feature columns stack below 768.

### 6.5 Portfolio (`app/portfolio/page.tsx`)

#### Hero and intro (`portfolio/PortfolioHero.tsx`, `PortfolioIntro.tsx`)
- **Target:** `dvh`; `PortfolioIntro` still uses `vh`, move to `svh`/`dvh`.

#### Showcase and masonry (`PortfolioShowcase.tsx`, `MasonryGrid.tsx`)
- **Current:** JS width checks for column count.
- **Target:** T0 2 columns (or 1 for tall cards), T2 3, T3+ 4. Use CSS `columns` or `useMediaQuery`. Filter chips scroll horizontally on phones.

#### Lightbox (`ImageLightboxModal.tsx`)
- **Target:** `dvh`, safe-area padding, swipe left/right to navigate, pinch to zoom allowed, close button 44px, video poster handling. Test landscape phone (the image must fit the 390px height).

### 6.6 Projects (`app/projects`)

#### Listing (`components/projects/BlogClient.tsx`, `blog.module.css`)
- **Current:** breakpoints at 640 / 767 / 1080; featured card plus grid; card title uses inline formatter.
- **Target:** T0 1 column; T1–T2 2 columns; T3+ 3 columns. Featured card keeps a 16:9–2.2:1 ratio with `min-height`. Pagination controls 44px.

#### Detail (`components/projects/BlogDetail.tsx`, `detail.module.css`)
- **Current:** related projects use 1 / 2 / 3 cards per page at < 768 / 768–1099 / ≥ 1100 (JS-driven); client logo panel is a grid at ≥ 641.
- **Target:** keep the card counts but move to `useMediaQuery`; intro photos and gallery as masonry with the same column rules as portfolio; title `h1` uses `clamp()` (the recent change to the title wrapping was reverted; keep the previous behaviour).

### 6.7 Careers (`app/careers`, `components/careers`)
- **Current:** `CareersStories` has JS width checks; the apply modal already uses `dvh` and safe-area.
- **Target:** stories carousel swipeable; openings list single column up to T2; modal full-screen on phones with a sticky submit bar and keyboard-safe padding.

### 6.8 Contact (`app/contact`, `components/contact`)
- **Current:** `ContactSocialSection` has a 13×7 square grid with popup cards (desktop) and a stacked layout `lg:hidden` for smaller screens (cards max width 340 / 576 / 672 / 768 by breakpoint).
- **Target:** keep. The popup-card grid is designed for desktop widths; confirm at iPad landscape (1024–1194) that popups do not overflow the grid, and that the mobile stacked layout is used below 1024. Map section: height 280px phone, 420px tablet, 520px+ desktop. Forms as 6.3 inquiry.

### 6.9 Legal pages (`privacy`, `terms`, `components/legal`)
- **Target:** single readable column, `max-w-prose`, 16–18px text, wrapped tables scroll horizontally inside their own container.

---

## 7. Implementation order

1. **Global (section 4):** viewport-fit and safe-areas, `dvh`/`svh` swap, `useMediaQuery` hook, `short:` screen, touch-target audit.
2. **Remove fragile fixed-height rules** (4.3), one at a time, checking the three affected iPad sizes after each.
3. **Header, footer, WhatsApp button** (they appear on every page).
4. **Home page** sections top to bottom.
5. **About, Services, Portfolio.**
6. **Projects, Careers, Contact, Legal.**
7. **Automated screenshot tests** (section 8).

---

## 8. Testing process

### 8.1 Manual
For each page, at each device in the matrix, in both orientations:
- No horizontal scrollbar; nothing cut off at the right edge.
- Text is readable without zoom; no overlapping elements.
- All buttons and links are reachable and large enough to tap.
- Menus, modals and carousels open, close and swipe.
- Rotate the device while on the page: layout re-flows without a blank band or a stuck zoom (iPad Safari is the main risk).
- Scroll animations: no jumps when the browser toolbar shows or hides.

Use real devices where possible (an iPhone, an iPad, a mid-range Android). Browser device emulation does not reproduce iOS Safari viewport behaviour.

### 8.2 Automated (recommended)
Install Playwright (not currently installed in this project) and add a script that screenshots each page at the sizes in section 2 in both orientations, and fails on horizontal overflow:

```ts
// tests/responsive.spec.ts (example)
import { test, expect } from "@playwright/test";

const pages = ["/", "/about", "/services", "/portfolio", "/projects", "/careers", "/contact"];
const sizes = [
  { name: "phone-se", width: 375, height: 667 },
  { name: "phone-landscape", width: 844, height: 390 },
  { name: "ipad-mini-portrait", width: 744, height: 1133 },
  { name: "ipad-mini-landscape", width: 1133, height: 744 },
  { name: "ipad-pro11-portrait", width: 834, height: 1194 },
  { name: "ipad-pro11-landscape", width: 1194, height: 834 },
  { name: "ipad-pro13-portrait", width: 1024, height: 1366 },
  { name: "ipad-pro13-landscape", width: 1366, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

for (const p of pages) for (const s of sizes) {
  test(`${p} @ ${s.name}`, async ({ page }) => {
    await page.setViewportSize({ width: s.width, height: s.height });
    await page.goto(`http://localhost:3000${p}`);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow, "horizontal overflow").toBeLessThanOrEqual(0);
    await page.screenshot({ path: `tests/shots/${s.name}${p.replace(/\//g, "_")}.png`, fullPage: true });
  });
}
```

Review the screenshots by eye on the first run; after that, switch to image comparison.

---

## 9. Definition of done (per page)
- [ ] Checked at all sizes in section 2, both orientations.
- [ ] No horizontal overflow (automated check passes).
- [ ] No fixed pixel section heights with text inside, no unexplained `!important`.
- [ ] No plain `vh` on full-height sections.
- [ ] All tap targets ≥ 44px; hover-only content has a touch alternative.
- [ ] Rotation tested on a real iPad.
- [ ] Images have `sizes`; below-the-fold media is lazy.
- [ ] Safe-area padding on fixed/sticky elements.

## 10. Risks and open questions
- Pinned GSAP sections are the most likely to misbehave on iOS and in phone landscape; budget extra time for them.
- The fixed iPad rules in `globals.css` were tuned for specific devices. Each one removed needs a before/after screenshot at its target size.
- Decide whether the popup-card social grid should appear on iPad landscape or only from 1280px.
- Decide whether to keep heavy effects (particles, scroll sequences) on low-end phones.

## 11. Out of scope: admin
The admin area (`src/app/admin`) is built for desktop. If it needs to work on tablets, treat it as a separate task: tables become cards or horizontally scrollable, drag-and-drop needs touch support (the native drag events used now do not fire on touch screens), and the editors need a stacked layout.
