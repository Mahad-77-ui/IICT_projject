# AI Usage Log — Session 03

- **Member:** Haad Harris (Member 6)
- **Roll No:** 26i-3091
- **Branch:** `i263091`
- **Assigned Page:** `pages/reviews.html`
- **Date:** 2026-11-29
- **AI Tool Used:** Google Gemini (Claude Sonnet 4.6 Thinking via Antigravity CLI)

## Purpose & Tasks
- Inspect the existing Zaverat design system (`css/style.css`, `js/data.js`, `js/storage.js`, `js/app.js`) and the scaffolded `pages/reviews.html` to strictly preserve shared design tokens, header, announcement bar, breadcrumbs, and footer.
- Replace the `.placeholder-panel` in `pages/reviews.html` with a full semantic HTML5 Verified Customer Reviews layout and add scoped CSS3 to `css/style.css`.
- Implement complete Vanilla JavaScript logic, live filtering, dynamic aggregate calculation, and review submission persistence in a dedicated `js/reviews.js` module, plus add clean review storage methods to `js/storage.js` without breaking existing methods.

---

## Key Prompts & Summary of Output

### 1. Reviews HTML5 Layout & Scoped CSS (No JavaScript Yet)

- **Prompt:**
  > *"I am Member 6 (Haad Harris, Roll No: 26i-3091) working on my third assigned page `pages/reviews.html` for the Zaverat handcrafted heritage jewellery store project.*
  >
  > *First, inspect `pages/reviews.html`, `css/style.css`, `js/data.js`, `js/storage.js`, and `js/app.js` so you strictly preserve our existing design system, CSS variables, fonts, color palette, header, announcement bar, breadcrumbs, and footer.*
  >
  > *In this first step, replace ONLY the `.placeholder-panel` inside `<main>` of `pages/reviews.html` with semantic HTML5 sections for the Verified Customer Reviews page, and add any required scoped styles to `css/style.css` without altering existing global styles:*
  >
  > *1. **Ratings Summary & Star Breakdown Panel (`#reviews-summary`)**: Displays the calculated average rating score (`#average-rating-score`, e.g., "4.8"), visual star display (`#average-rating-stars`), total review count (`#total-reviews-count`), and a 5-star to 1-star horizontal distribution breakdown (`#rating-breakdown-bars`) plus a primary CTA button ("Write a Review" scrolling smoothly to `#review-form-section`).*
  > *2. **Filter, Search & Sort Controls (`#reviews-controls`)**: Filter buttons or dropdown by star rating (All Stars, 5★, 4★, 3★ & below), a product filter dropdown (`#review-product-filter`), a keyword search input (`#review-search-input`), and a sort dropdown (`#review-sort-select`: Most Recent, Highest Rated, Lowest Rated, Most Helpful).*
  > *3. **Customer Reviews Feed (`#reviews-list`)**: A responsive container for rendered review cards, plus an **Empty Filter State** (`#reviews-empty-state`, hidden by default) with a "Reset Filters" button when no reviews match the current filter/search.*
  > *4. **Interactive Review Submission Form (`#review-form-section`)**: Semantic `<form id="submit-review-form" novalidate>` with accessible labels and live inline error spans for: Reviewer Name (`#reviewer-name`), Purchased Piece (`#review-product-select`, populated from catalog), Interactive Star Rating selector (`#review-rating-input` / clickable star buttons `1–5`), Review Headline (`#review-title`), Detailed Feedback (`#review-comment` with live character counter `#review-char-count`). An accessible `aria-live="polite"` submission confirmation/error banner (`#review-form-feedback`).*
  >
  > *Rules: Keep `<header>`, `.page-hero`, `<footer>`, and all relative paths (`../css/style.css`, `../js/...`) 100% unchanged. Use Vanilla HTML5 and CSS3 only (no Bootstrap, Tailwind, or external libraries). Ensure full mobile and desktop responsiveness and keyboard-accessible focus states. Do NOT write the JavaScript logic yet—only prepare the HTML hooks/IDs and CSS classes cleanly."*

- **Summary of Output & Review:**
  - Read `pages/reviews.html`, `css/style.css`, `js/data.js`, `js/storage.js`, and `js/app.js` in parallel to audit brand tokens (`--color-primary`, `--color-accent`, `--font-serif`, `--color-bg`, etc.), the `window.ZAVERAT_DATA.reviews` schema (fields: `id`, `productId`, `author`, `rating`, `date`, `comment`), `ZaveratStorage` API, and patterns used in `pages/wishlist.html` and `pages/contact.html` as structural references.
  - Replaced the single `.placeholder-panel` block (lines 61–65 of `pages/reviews.html`) with **four fully scoped semantic `<section>` elements**:

    **`#reviews-summary`** (`.reviews-summary-section`):
    - `.reviews-summary-card.card` using a 2-column CSS Grid (score block left, breakdown bars right).
    - Score block: `.reviews-score-label`, `#average-rating-score` (big serif number), `#average-rating-stars` (five `.rev-star` spans with `data-index` attributes for JS filling), `#total-reviews-count` (`.reviews-count-num` span for JS), `.reviews-write-cta` anchor with smooth scroll `href="#review-form-section"`.
    - `#rating-breakdown-bars`: an `<ol reversed>` with five `<li class="reviews-breakdown-row" data-star="N">` items, each containing a `.reviews-bar-label`, a `.reviews-bar-track` progress container with `.reviews-bar-fill[data-star-fill="N"]`, and `.reviews-bar-count[data-star-count="N"]` — all wired for JS-driven `style.width` updates.

    **`#reviews-controls`** (`.reviews-controls-section .section-alt`):
    - `.reviews-star-filters` group with four `.reviews-chip[data-star-filter]` buttons (`"all"`, `"5"`, `"4"`, `"3-"`) and `aria-pressed` attributes; `"all"` starts with `.is-active`.
    - `.reviews-secondary-controls` row: `#review-product-filter` `<select>` (`.reviews-select`), `#review-search-input` with a `.reviews-search-icon` overlay inside `.reviews-search-wrap`, and `#review-sort-select` with four options (`newest`, `highest`, `lowest`, `helpful`).

    **`.reviews-feed-section`**:
    - `<ol id="reviews-list" class="reviews-list" aria-live="polite">` for JS-rendered `<li class="review-card">` elements.
    - `#reviews-empty-state.reviews-empty-state.card` (`hidden` by default, `aria-live="polite"`) with `.reviews-empty-icon`, heading, `.lead`, and `#reviews-reset-filters` button.

    **`#review-form-section`** (`.reviews-form-section .section-alt`):
    - `.reviews-form-wrap.card` (max-width 740 px, centered) with `.reviews-form-header`.
    - `#review-form-feedback` (`role="alert"`, `aria-live="polite"`, `aria-atomic="true"`, `hidden` by default).
    - `<form id="submit-review-form" novalidate>` with five `.reviews-form-field` blocks:
      - `#reviewer-name` text input + `#reviewer-name-error` `<span role="alert">`.
      - `#review-product-select` `<select>` + `#review-product-error` error span.
      - `<fieldset id="review-rating-input">` containing `.reviews-star-selector` with five `.reviews-star-btn[data-rating="N" aria-label="..."]` buttons + hidden `#review-rating-value` input + `#review-rating-error` span.
      - `#review-title` text input (maxlength 120) + `#review-title-error` span.
      - `#review-comment` `<textarea>` (maxlength 1000, `aria-describedby="review-comment-error review-char-count"`) + `.reviews-textarea-meta` row with `#review-comment-error` and `#review-char-count`.
    - `.reviews-form-actions` row with `.reviews-submit-btn` (`type="submit"`) and `.reviews-reset-btn` (`type="reset"`).

  - Appended a clearly demarcated scoped CSS block (`/* Member 6 (26i-3091 · Haad Harris): Customer Reviews Page — Scoped Styles */`) to `css/style.css`, growing the file from 7,348 → 8,771 lines. Styles cover:
    - `.reviews-summary-card` 2-column grid → stacked single-column on `max-width: 768px`.
    - `.rev-star` colour transitions (`.is-filled` = `var(--color-accent)`, `.is-half` at 0.6 opacity).
    - `.reviews-breakdown-row` 3-column grid with `.reviews-bar-track` / `.reviews-bar-fill` animated `width` transition (`0.4s ease`).
    - `.reviews-chip` pill buttons with `.is-active` (primary fill) and `:hover` (primary border/text) states.
    - `.reviews-input`, `.reviews-select`, `.reviews-textarea`: shared border, focus ring (`box-shadow: 0 0 0 3px rgba(200,155,60,0.18)`), and hover transitions.
    - `.review-card` 2-column grid (body + meta) with `.review-card-stars`, `.review-verified-badge`, `.review-helpful-btn` (`.is-voted` state), and `.review-helpful-row` separator.
    - `.reviews-empty-state` dashed card with centred `.reviews-empty-icon` pill.
    - `.reviews-form-feedback` left-border banner with `.is-success` and `.is-danger` variants.
    - `.reviews-rating-fieldset` with floating `<legend>`, `.reviews-star-selector` flex row, `.reviews-star-btn` hover/selected/`:focus-visible` keyboard states.
    - `.reviews-char-counter` with `.is-near-limit` (amber) and `.is-at-limit` (danger) modifier classes.
    - `#review-form-section` with `scroll-margin-top: 90px` for sticky-header-aware smooth scroll.
    - Responsive breakpoints at **768 px** (summary stacked, review-card single-column) and **560 px** (controls stacked, form actions full-width).
    - No existing global rule altered.

---

### 2. Complete Vanilla JavaScript Logic, Filtering & Submission Persistence

- **Prompt:**
  > *"Now implement the complete Vanilla JavaScript logic, live filtering, dynamic summary calculation, and review submission persistence for `pages/reviews.html`.*
  >
  > *First, inspect `js/data.js`, `js/storage.js`, and `js/app.js` so you use the exact schema of `window.ZAVERAT_DATA.reviews`, the product catalog in `window.ZAVERAT_DATA`, and any existing `ZaveratStorage` helpers (adding clean review storage methods to `storage.js` only if not already present, without breaking existing methods).*
  >
  > *Create a dedicated file `js/reviews.js` and link it at the bottom of `pages/reviews.html` right after `../js/app.js`. Implement the following features in depth:*
  >
  > *1. **Combined Data & Aggregate Rating Calculation**: Load base reviews from `window.ZAVERAT_DATA.reviews` and merge them with user-submitted reviews saved in `ZaveratStorage` / `localStorage` so newly added reviews survive page reloads. Dynamically compute and render the real-time average score (`#average-rating-score`), star display, total count, and percentage widths for the 5★–1★ distribution bars in `#rating-breakdown-bars` (clicking a star bar filters by that rating).*
  > *2. **Search, Filter & Sort Interactivity**: Populate `#review-product-filter` and `#review-product-select` from the product catalog in `js/data.js`. Wire up star rating filter, product filter, live keyword search, and sort order (Most Recent, Highest Rated, Lowest Rated, Most Helpful) to re-render `#reviews-list` dynamically. Each review card must display: reviewer name, verified buyer badge, product link (`product-detail.html?id=...`), star rating, formatted date, review headline, comment body, and an interactive **"Helpful (X)"** upvote button that persists its toggle state. Handle edge cases cleanly: if filters yield zero matches, show `#reviews-empty-state` and wire up its "Reset Filters" button.*
  > *3. **Interactive Form Validation & Live Submission**: Implement interactive hover/click/keyboard selection for the 1–5 star rating buttons and a live character counter for `#review-comment`. Validate all fields on input and on submit (non-empty name, valid product selected, 1–5 star rating chosen, headline at least 4 chars, comment at least 15 chars), displaying clear per-field error messages and blocking invalid submissions. On valid submission, save the new review to `ZaveratStorage` / `localStorage`, immediately prepend it to `#reviews-list`, recalculate the aggregate star summary and distribution bars, reset the form, and show a confirmation message in `#review-form-feedback`.*
  >
  > *Rules: Use pure Vanilla JavaScript only (no jQuery or external libraries). Sanitize user-entered text (use `textContent` / safe DOM creation rather than raw `innerHTML` for user inputs) to prevent XSS. Keep the code modular, clean, and well-commented so every function is easy to read and explain during viva. Do not modify any other member's HTML files."*

- **Summary of Output & Review:**
  - Confirmed via PowerShell `Select-String` that `js/storage.js` had **no** existing review or helpful-vote methods, and that `../js/reviews.js` was not yet linked in `pages/reviews.html`.
  - **`js/storage.js` — two targeted additions (no existing code altered):**
    - Added two new keys to the `KEYS` constant: `USER_REVIEWS: "zaverat_user_reviews"` and `HELPFUL_VOTES: "zaverat_helpful_votes"`.
    - Appended five new methods to the `ZaveratStorage` object immediately after the existing `saveBuilderState()` method:
      - `getUserReviews()` — reads `KEYS.USER_REVIEWS` via the existing private `readJSON` helper, falls back to `[]`.
      - `saveUserReview(reviewObj)` — prepends the new review object using `list.unshift()` (newest-first ordering) and writes via `writeJSON`, returning the updated array.
      - `getHelpfulVotes()` — reads `KEYS.HELPFUL_VOTES`, falls back to `[]`.
      - `toggleHelpfulVote(reviewId)` — adds or splices the ID from the votes array and writes it back.
      - `hasVotedHelpful(reviewId)` — returns a boolean via `Array.includes()`.

  - **`js/reviews.js`** — Created as a self-contained IIFE with `"use strict"`, 1,072 lines, and 24 named top-level functions organised across 14 labelled sections:

    | § | Functions | Responsibility |
    |---|---|---|
    | 0 | Module state (`state` object, `selectedRating`, `searchDebounce`) | Single source of truth for active star/product/keyword/sort filters |
    | 1 | `getProducts`, `getAllReviews`, `findProduct`, `formatDate`, `generateId`, `escapeAttr` | Data access and normalization; `getAllReviews()` merges `ZAVERAT_DATA.reviews` (with normalised default fields) with `ZaveratStorage.getUserReviews()` |
    | 2 | `computeStats`, `renderSummary` | Calculates average, distribution counts, and percentage widths; updates `#average-rating-score`, `.rev-star.is-filled` icons, `.reviews-count-num`, `.reviews-bar-fill` `style.width`, and `.reviews-bar-count` text |
    | 3 | `populateProductDropdowns` | Safe `createElement`/`textContent` population of both `#review-product-filter` and `#review-product-select` from `ZAVERAT_DATA.products` |
    | 4 | `buildReviewCard` | Constructs a full `<li class="review-card">` with author `<h3>`, product `<a>` (href uses `encodeURIComponent`), star spans, title `<p>`, comment `<p>`, date `<time>`, verified badge, and `.review-helpful-btn[data-rid]` — **zero `innerHTML` on user strings** |
    | 5 | `getFilteredReviews` | Chains `.filter()` for star/product/keyword and `.sort()` for all four sort orders; `"3-"` filter covers ratings ≤ 3 |
    | 6 | `renderReviewsList` | Clears `#reviews-list` with a `while (firstChild)` loop, inserts a `DocumentFragment`, or toggles `#reviews-empty-state` |
    | 7 | `wireControls` | Star chips (`aria-pressed` sync), `#review-product-filter` change, debounced search (300 ms `setTimeout`), sort select, distribution-bar click-to-filter (with chip sync and smooth scroll), event-delegated helpful button votes on `#reviews-list`, and `#reviews-reset-filters` |
    | 8 | `wireStarSelector` | `mouseenter` highlight, `mouseleave` restore, `click` select, `ArrowRight/Left/Up/Down` keyboard navigation, `aria-pressed` updates, `selectedRating` and `#review-rating-value` sync |
    | 9 | `wireCharCounter` | `input` event updates `#review-char-count` text and toggles `.is-near-limit` (≥ 85 % of 1000) and `.is-at-limit` (≥ 1000) |
    | 10 | `showFieldError`, `clearFieldError`, `validateForm` | Per-field rules: name ≥ 2 chars, product selected, star chosen, headline ≥ 4 chars, comment ≥ 15 chars; sets `aria-invalid="true"` and `.is-invalid`; `clearFieldError` removes both |
    | 11 | `wireLiveValidation` | Attaches `blur`/`input`/`change` listeners that clear field errors as the user corrects each field without waiting for resubmit |
    | 12 | `showFormFeedback` | Shows `#review-form-feedback` via `textContent` with `.is-success` or `.is-danger` class; success auto-hides after 6 seconds |
    | 13 | `resetStarSelector`, `resetCharCounter`, `wireFormSubmission` | Submit handler: validates → builds review object (with `generateId()` and today's ISO date) → `ZaveratStorage.saveUserReview()` → `renderSummary()` → `buildReviewCard()` prepended to `#reviews-list` → `form.reset()` + UI reset + success banner. Reset handler (`type="reset"` button): `setTimeout(0)` deferred star + counter + error cleanup |
    | 14 | `init` | Guard (`#reviews-summary` check), then `populateProductDropdowns → renderSummary → renderReviewsList → wireControls → wireStarSelector → wireCharCounter → wireLiveValidation → wireFormSubmission`; fires on `DOMContentLoaded` or immediately if already fired |

  - **`pages/reviews.html`** — Added `<script src="../js/reviews.js"></script>` on the line immediately after `../js/app.js`, keeping all three preceding script tags and the entire `<header>`, `.page-hero`, and `<footer>` unchanged.

---

### 3. AI Usage Log Documentation

- **Prompt:**
  > *"write in session 3 all the chat prompting i did for creating reviews.html just like we did in session 1 and 2"*

- **Summary of Output:**
  - Documented all prompts and AI outputs used for `pages/reviews.html` and `js/reviews.js` exclusively inside `docs/ai-logs/26i-3091/session-03.md`, matching the format and depth of `session-01.md` and `session-02.md`, without modifying any other member's log directory.

---

## Verification & Edits Made

- [x] Verified `pages/reviews.html` retains the unchanged `<header>`, `.page-hero`, `<footer>`, announcement bar, breadcrumbs, and all relative paths (`../css/style.css`, `../js/data.js`, `../js/storage.js`, `../js/app.js`, `../js/reviews.js`)
- [x] Verified all required IDs present in `pages/reviews.html`: `#reviews-summary`, `#average-rating-score`, `#average-rating-stars`, `#total-reviews-count`, `#rating-breakdown-bars`, `#reviews-controls`, `#review-product-filter`, `#review-search-input`, `#review-sort-select`, `#reviews-list`, `#reviews-empty-state`, `#reviews-reset-filters`, `#review-form-section`, `#submit-review-form`, `#reviewer-name`, `#review-product-select`, `#review-rating-input`, `#review-rating-value`, `#review-title`, `#review-comment`, `#review-char-count`, `#review-form-feedback`
- [x] Verified scoped CSS appended to `css/style.css` does not alter any existing global rule (uses `.reviews-summary-section`, `.reviews-controls-section`, `.reviews-feed-section`, `.reviews-form-section` etc. as scope prefixes); file grew from 7,348 → 8,771 lines
- [x] Verified `js/storage.js` additions: `USER_REVIEWS` and `HELPFUL_VOTES` keys added to `KEYS`; `getUserReviews()`, `saveUserReview()`, `getHelpfulVotes()`, `toggleHelpfulVote()`, `hasVotedHelpful()` appended after `saveBuilderState()` without altering any existing method
- [x] Verified `js/reviews.js` (1,072 lines, 24 functions) contains **zero** live `innerHTML` calls on user data — all three occurrences of the string `innerHTML` appear only inside JSDoc comment lines
- [x] Verified `js/reviews.js` references only `window.ZAVERAT_DATA.reviews`, `window.ZAVERAT_DATA.products`, `window.ZaveratStorage.getUserReviews()`, `window.ZaveratStorage.saveUserReview()`, `window.ZaveratStorage.getHelpfulVotes()`, `window.ZaveratStorage.toggleHelpfulVote()`, `window.ZaveratStorage.hasVotedHelpful()` — all confirmed present in `js/data.js` and the updated `js/storage.js`
- [x] Verified no other member's HTML files were modified
- [ ] Browser QA for full reviews feed render, filter/search/sort interactivity, helpful vote persistence across reloads, form validation error display, and successful review submission with live summary recalculation (pending live browser test)
