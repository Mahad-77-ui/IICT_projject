/**
 * Zaverat — Customer Reviews Page Logic
 * Member 6 · Haad Harris · Roll No: 26i-3091
 *
 * Responsibilities:
 *  1. Merge seed reviews (window.ZAVERAT_DATA.reviews) with user-submitted
 *     reviews from ZaveratStorage and compute live aggregate statistics.
 *  2. Render the reviews feed with filter, search and sort controls.
 *  3. Handle interactive star rating selector, live char counter, field
 *     validation, form submission, and XSS-safe DOM construction.
 *
 * Depends on: js/data.js  →  window.ZAVERAT_DATA
 *             js/storage.js → window.ZaveratStorage
 */

(function () {
  "use strict";

  /* =========================================================================
     0.  CONSTANTS & MODULE STATE
     ========================================================================= */

  /**
   * Active filter/search/sort state.
   * All rendering functions read from this single object so the UI is always
   * driven by one source of truth.
   */
  const state = {
    starFilter:    "all",   // "all" | "5" | "4" | "3-"
    productFilter: "all",   // "all" | product id string
    keyword:       "",      // trimmed lowercase search string
    sortOrder:     "newest" // "newest" | "highest" | "lowest" | "helpful"
  };

  /** Currently selected star value in the submission form (1–5). */
  let selectedRating = 0;

  /** Debounce timer handle for the keyword search input. */
  let searchDebounce = null;

  /* =========================================================================
     1.  DATA HELPERS
     ========================================================================= */

  /**
   * Returns the product catalog array from the global data store.
   * Falls back to an empty array if the data script has not loaded.
   *
   * @returns {Array<Object>}
   */
  function getProducts() {
    return (window.ZAVERAT_DATA && window.ZAVERAT_DATA.products) || [];
  }

  /**
   * Merges the seed reviews (from data.js) with any user-submitted reviews
   * persisted in localStorage so the full feed survives page reloads.
   *
   * Seed reviews each carry a default helpfulCount of 0 (not stored in data.js,
   * added here so every card has the same shape).
   *
   * @returns {Array<Object>} Combined, normalised review objects.
   */
  function getAllReviews() {
    const seed = ((window.ZAVERAT_DATA && window.ZAVERAT_DATA.reviews) || [])
      .map(function (r) {
        // Normalise seed reviews: add missing fields so card rendering is uniform
        return {
          id:           r.id,
          productId:    r.productId,
          author:       r.author,
          rating:       r.rating,
          date:         r.date,
          title:        r.title        || "",   // seed reviews may not have a title
          comment:      r.comment,
          helpfulCount: r.helpfulCount || 0,
          isUserSubmitted: false
        };
      });

    const userReviews = window.ZaveratStorage
      ? window.ZaveratStorage.getUserReviews()
      : [];

    // User reviews are already normalised when saved; mark them so the card
    // can show a "Verified Buyer" badge regardless.
    return userReviews.concat(seed); // user reviews appear first (newest-first)
  }

  /**
   * Looks up a product by its id string.
   *
   * @param {string} productId
   * @returns {Object|undefined}
   */
  function findProduct(productId) {
    return getProducts().find(function (p) { return p.id === productId; });
  }

  /**
   * Formats an ISO date string (YYYY-MM-DD) into a human-readable locale string.
   *
   * @param {string} isoDate  e.g. "2026-10-18"
   * @returns {string}        e.g. "18 Oct 2026"
   */
  function formatDate(isoDate) {
    if (!isoDate) return "";
    var d = new Date(isoDate);
    if (isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString("en-GB", {
      day:   "numeric",
      month: "short",
      year:  "numeric"
    });
  }

  /**
   * Generates a simple unique ID for user-submitted reviews.
   * Combines a timestamp with a short random suffix.
   *
   * @returns {string}  e.g. "usr-1748527849123-4f2"
   */
  function generateId() {
    return "usr-" + Date.now() + "-" + Math.random().toString(36).slice(2, 5);
  }

  /**
   * Escapes a plain string so it is safe to set as textContent.
   * We NEVER use innerHTML with user-supplied strings — this is just a belt-and-
   * suspenders helper used when building attribute values via setAttribute.
   *
   * @param {string} str
   * @returns {string}
   */
  function escapeAttr(str) {
    return String(str)
      .replace(/&/g,  "&amp;")
      .replace(/"/g,  "&quot;")
      .replace(/'/g,  "&#39;")
      .replace(/</g,  "&lt;")
      .replace(/>/g,  "&gt;");
  }

  /* =========================================================================
     2.  AGGREGATE STATISTICS
     ========================================================================= */

  /**
   * Computes summary stats from a full review array.
   *
   * @param {Array<Object>} reviews
   * @returns {{ average: number, total: number, distribution: Object }}
   *   distribution is an object { 1: n, 2: n, 3: n, 4: n, 5: n }
   */
  function computeStats(reviews) {
    var dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    var sum  = 0;

    reviews.forEach(function (r) {
      var rating = Math.min(5, Math.max(1, Math.round(r.rating)));
      dist[rating] = (dist[rating] || 0) + 1;
      sum += r.rating;
    });

    return {
      average:      reviews.length ? +(sum / reviews.length).toFixed(1) : 0,
      total:        reviews.length,
      distribution: dist
    };
  }

  /**
   * Renders the aggregate panel: big score, star display, review count,
   * and all five distribution bars.
   * Called once on init and again after every new submission.
   */
  function renderSummary() {
    var allReviews = getAllReviews();
    var stats      = computeStats(allReviews);

    /* -- Big score -- */
    var scoreEl = document.getElementById("average-rating-score");
    if (scoreEl) {
      scoreEl.textContent = stats.total > 0 ? String(stats.average) : "—";
    }

    /* -- Star icons -- */
    var starsEl = document.getElementById("average-rating-stars");
    if (starsEl) {
      var starNodes = starsEl.querySelectorAll(".rev-star");
      starNodes.forEach(function (star, i) {
        var idx    = i + 1;              // 1-based
        var filled = idx <= Math.round(stats.average);
        star.classList.toggle("is-filled", filled);
      });
    }

    /* -- Total count -- */
    var countNumEl = document.querySelector("#total-reviews-count .reviews-count-num");
    if (countNumEl) {
      countNumEl.textContent = String(stats.total);
    }

    /* -- Distribution bars -- */
    for (var star = 1; star <= 5; star++) {
      var count   = stats.distribution[star] || 0;
      var percent = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;

      var fillEl  = document.querySelector(".reviews-bar-fill[data-star-fill='" + star + "']");
      var countEl = document.querySelector(".reviews-bar-count[data-star-count='" + star + "']");

      if (fillEl)  fillEl.style.width  = percent + "%";
      if (countEl) countEl.textContent = String(count);
    }
  }

  /* =========================================================================
     3.  DROPDOWN POPULATION
     ========================================================================= */

  /**
   * Populates both the filter dropdown (#review-product-filter) and the
   * form submission dropdown (#review-product-select) from the catalog.
   * Uses safe DOM node construction — no innerHTML with user data.
   */
  function populateProductDropdowns() {
    var products    = getProducts();
    var filterSel   = document.getElementById("review-product-filter");
    var formSel     = document.getElementById("review-product-select");

    products.forEach(function (p) {
      /* Filter dropdown */
      if (filterSel) {
        var opt         = document.createElement("option");
        opt.value       = p.id;
        opt.textContent = p.name;
        filterSel.appendChild(opt);
      }

      /* Form submission dropdown */
      if (formSel) {
        var opt2         = document.createElement("option");
        opt2.value       = p.id;
        opt2.textContent = p.name;
        formSel.appendChild(opt2);
      }
    });
  }

  /* =========================================================================
     4.  REVIEW CARD CONSTRUCTION (XSS-SAFE)
     ========================================================================= */

  /**
   * Builds a single <li class="review-card"> element from a review object.
   * Every piece of user-supplied text is set via textContent — never innerHTML.
   *
   * @param {Object} review  Normalised review object
   * @returns {HTMLElement}  <li> element ready to insert into #reviews-list
   */
  function buildReviewCard(review) {
    var product      = findProduct(review.productId);
    var productName  = product ? product.name : "Unknown Piece";
    var hasVoted     = window.ZaveratStorage
      ? window.ZaveratStorage.hasVotedHelpful(review.id)
      : false;
    var helpfulCount = review.helpfulCount || 0;

    /* ── Outer <li> ── */
    var li = document.createElement("li");
    li.className  = "review-card";
    li.dataset.id = review.id;

    /* ── Body column ── */
    var body = document.createElement("div");
    body.className = "review-card-body";

    /* Header: author + product link */
    var header = document.createElement("div");
    header.className = "review-card-header";

    var authorEl = document.createElement("h3");
    authorEl.className   = "review-card-author";
    authorEl.textContent = review.author;

    /* Product link — safe: href is from our own catalog, name is textContent */
    var productLink         = document.createElement("a");
    productLink.className   = "review-card-product";
    productLink.href        = "../pages/product-detail.html?id=" + encodeURIComponent(review.productId);
    productLink.textContent = productName;
    productLink.title       = "View product: " + productName;

    header.appendChild(authorEl);
    header.appendChild(productLink);

    /* Star display */
    var starsRow = document.createElement("div");
    starsRow.className = "review-card-stars";
    starsRow.setAttribute("aria-label", review.rating + " out of 5 stars");
    for (var s = 1; s <= 5; s++) {
      var star = document.createElement("span");
      star.className   = "review-card-star" + (s <= review.rating ? " is-filled" : "");
      star.textContent = "★";
      star.setAttribute("aria-hidden", "true");
      starsRow.appendChild(star);
    }

    /* Headline */
    var titleEl = document.createElement("p");
    titleEl.className   = "review-card-title";
    titleEl.textContent = review.title || "";

    /* Comment body */
    var commentEl = document.createElement("p");
    commentEl.className   = "review-card-comment";
    commentEl.textContent = review.comment;

    body.appendChild(header);
    body.appendChild(starsRow);
    if (review.title) body.appendChild(titleEl);
    body.appendChild(commentEl);

    /* ── Meta column ── */
    var meta = document.createElement("div");
    meta.className = "review-card-meta";

    /* Date */
    var dateEl = document.createElement("time");
    dateEl.className   = "review-card-date";
    dateEl.dateTime    = review.date || "";
    dateEl.textContent = formatDate(review.date);

    /* Verified badge */
    var badge = document.createElement("span");
    badge.className   = "review-verified-badge";
    badge.setAttribute("aria-label", "Verified buyer");
    badge.textContent = "✔ Verified Buyer";

    meta.appendChild(dateEl);
    meta.appendChild(badge);

    /* ── Helpful row (spans both columns) ── */
    var helpfulRow = document.createElement("div");
    helpfulRow.className = "review-helpful-row";

    var helpfulLabel = document.createElement("span");
    helpfulLabel.textContent = "Was this review helpful?";

    var helpfulBtn = document.createElement("button");
    helpfulBtn.type        = "button";
    helpfulBtn.className   = "review-helpful-btn" + (hasVoted ? " is-voted" : "");
    helpfulBtn.dataset.rid = review.id;
    helpfulBtn.setAttribute("aria-pressed", String(hasVoted));

    /* Button label is set via textContent — safe */
    var thumbIcon      = document.createElement("span");
    thumbIcon.setAttribute("aria-hidden", "true");
    thumbIcon.textContent = "👍";

    var helpfulCountSpan     = document.createElement("span");
    helpfulCountSpan.className   = "helpful-count";
    helpfulCountSpan.textContent = "Helpful (" + helpfulCount + ")";

    helpfulBtn.appendChild(thumbIcon);
    helpfulBtn.appendChild(helpfulCountSpan);

    helpfulRow.appendChild(helpfulLabel);
    helpfulRow.appendChild(helpfulBtn);

    /* Assemble card */
    li.appendChild(body);
    li.appendChild(meta);
    li.appendChild(helpfulRow);

    return li;
  }

  /* =========================================================================
     5.  FILTERING, SEARCHING & SORTING
     ========================================================================= */

  /**
   * Returns a filtered, searched and sorted sub-array of all reviews based on
   * the current state object.
   *
   * @returns {Array<Object>}
   */
  function getFilteredReviews() {
    var all = getAllReviews();

    return all
      /* ── Star filter ── */
      .filter(function (r) {
        if (state.starFilter === "all") return true;
        if (state.starFilter === "3-")  return r.rating <= 3;
        return Math.round(r.rating) === parseInt(state.starFilter, 10);
      })

      /* ── Product filter ── */
      .filter(function (r) {
        if (state.productFilter === "all") return true;
        return r.productId === state.productFilter;
      })

      /* ── Keyword search (author, title, comment) ── */
      .filter(function (r) {
        if (!state.keyword) return true;
        var kw = state.keyword;
        return (
          r.author.toLowerCase().includes(kw)  ||
          (r.title   || "").toLowerCase().includes(kw) ||
          r.comment.toLowerCase().includes(kw)
        );
      })

      /* ── Sort ── */
      .sort(function (a, b) {
        switch (state.sortOrder) {
          case "highest":
            return b.rating - a.rating;
          case "lowest":
            return a.rating - b.rating;
          case "helpful":
            return (b.helpfulCount || 0) - (a.helpfulCount || 0);
          case "newest":
          default:
            // Compare ISO date strings lexicographically (safe for YYYY-MM-DD)
            return (b.date || "").localeCompare(a.date || "");
        }
      });
  }

  /* =========================================================================
     6.  RENDERING THE REVIEWS FEED
     ========================================================================= */

  /**
   * Re-renders the full reviews list based on the current filter/search/sort
   * state.  Uses a DocumentFragment for a single DOM insertion.
   */
  function renderReviewsList() {
    var listEl      = document.getElementById("reviews-list");
    var emptyState  = document.getElementById("reviews-empty-state");
    if (!listEl) return;

    var filtered = getFilteredReviews();

    /* Clear current cards */
    while (listEl.firstChild) {
      listEl.removeChild(listEl.firstChild);
    }

    if (filtered.length === 0) {
      /* Show empty state panel */
      if (emptyState) emptyState.removeAttribute("hidden");
      return;
    }

    /* Hide empty state */
    if (emptyState) emptyState.setAttribute("hidden", "");

    /* Build and insert all cards via a fragment */
    var fragment = document.createDocumentFragment();
    filtered.forEach(function (review) {
      fragment.appendChild(buildReviewCard(review));
    });
    listEl.appendChild(fragment);
  }

  /* =========================================================================
     7.  FILTER / SEARCH / SORT EVENT WIRING
     ========================================================================= */

  /**
   * Sets up all control interactions:
   *   • Star chip buttons
   *   • Product filter dropdown
   *   • Keyword search (debounced)
   *   • Sort dropdown
   *   • Distribution bar click-to-filter
   *   • Helpful buttons (event delegation on #reviews-list)
   *   • Reset filters button
   */
  function wireControls() {

    /* ── Star Chip Buttons ── */
    var chips = document.querySelectorAll(".reviews-chip[data-star-filter]");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        /* Update active chip */
        chips.forEach(function (c) {
          c.classList.remove("is-active");
          c.setAttribute("aria-pressed", "false");
        });
        chip.classList.add("is-active");
        chip.setAttribute("aria-pressed", "true");

        state.starFilter = chip.dataset.starFilter;
        renderReviewsList();
      });
    });

    /* ── Product Filter Dropdown ── */
    var productFilter = document.getElementById("review-product-filter");
    if (productFilter) {
      productFilter.addEventListener("change", function () {
        state.productFilter = this.value;
        renderReviewsList();
      });
    }

    /* ── Keyword Search (debounced 300 ms) ── */
    var searchInput = document.getElementById("review-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        clearTimeout(searchDebounce);
        var val = this.value;
        searchDebounce = setTimeout(function () {
          state.keyword = val.trim().toLowerCase();
          renderReviewsList();
        }, 300);
      });
    }

    /* ── Sort Dropdown ── */
    var sortSelect = document.getElementById("review-sort-select");
    if (sortSelect) {
      sortSelect.addEventListener("change", function () {
        state.sortOrder = this.value;
        renderReviewsList();
      });
    }

    /* ── Distribution Bar Click-to-Filter ── */
    var breakdownRows = document.querySelectorAll(".reviews-breakdown-row");
    breakdownRows.forEach(function (row) {
      row.style.cursor = "pointer";
      row.setAttribute("role", "button");
      row.setAttribute("tabindex", "0");
      row.setAttribute("aria-label", "Filter by " + row.dataset.star + " stars");

      function activateRowFilter() {
        var starVal = row.dataset.star; // "1" – "5"
        state.starFilter = starVal;

        /* Sync the chip buttons UI */
        chips.forEach(function (c) {
          c.classList.remove("is-active");
          c.setAttribute("aria-pressed", "false");
        });
        var matchingChip = document.querySelector(".reviews-chip[data-star-filter='" + starVal + "']");
        if (matchingChip) {
          matchingChip.classList.add("is-active");
          matchingChip.setAttribute("aria-pressed", "true");
        }

        renderReviewsList();
        /* Scroll to the reviews feed */
        var feedSection = document.querySelector(".reviews-feed-section");
        if (feedSection) feedSection.scrollIntoView({ behavior: "smooth" });
      }

      row.addEventListener("click", activateRowFilter);
      row.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activateRowFilter();
        }
      });
    });

    /* ── Helpful Button (event delegation on #reviews-list) ── */
    var listEl = document.getElementById("reviews-list");
    if (listEl) {
      listEl.addEventListener("click", function (e) {
        var btn = e.target.closest(".review-helpful-btn");
        if (!btn) return;

        var rid = btn.dataset.rid;
        if (!rid || !window.ZaveratStorage) return;

        /* Toggle the vote in storage */
        window.ZaveratStorage.toggleHelpfulVote(rid);
        var voted = window.ZaveratStorage.hasVotedHelpful(rid);

        btn.classList.toggle("is-voted", voted);
        btn.setAttribute("aria-pressed", String(voted));

        /* Update the displayed count optimistically */
        var countSpan = btn.querySelector(".helpful-count");
        if (countSpan) {
          var current = parseInt(countSpan.textContent.replace(/\D/g, ""), 10) || 0;
          var next    = voted ? current + 1 : Math.max(0, current - 1);
          countSpan.textContent = "Helpful (" + next + ")";
        }
      });
    }

    /* ── Reset Filters Button ── */
    var resetBtn = document.getElementById("reviews-reset-filters");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        /* Reset state */
        state.starFilter    = "all";
        state.productFilter = "all";
        state.keyword       = "";
        state.sortOrder     = "newest";

        /* Sync UI controls */
        chips.forEach(function (c) {
          var isAll = c.dataset.starFilter === "all";
          c.classList.toggle("is-active", isAll);
          c.setAttribute("aria-pressed", String(isAll));
        });
        if (productFilter) productFilter.value = "all";
        if (searchInput)   searchInput.value   = "";
        if (sortSelect)    sortSelect.value     = "newest";

        renderReviewsList();
      });
    }
  }

  /* =========================================================================
     8.  INTERACTIVE STAR RATING SELECTOR (FORM)
     ========================================================================= */

  /**
   * Wires up the 1-5 star buttons inside the submission form:
   *   • Hover highlights stars up to the hovered one
   *   • Click selects a rating (persists highlight, sets hidden input)
   *   • Keyboard: Enter / Space selects, Arrow keys move between buttons
   *   • mouseleave resets to the currently selected rating
   */
  function wireStarSelector() {
    var starBtns   = Array.from(document.querySelectorAll(".reviews-star-btn"));
    var hiddenInput = document.getElementById("review-rating-value");
    if (!starBtns.length) return;

    function highlightUpTo(n) {
      starBtns.forEach(function (btn) {
        var r = parseInt(btn.dataset.rating, 10);
        btn.classList.toggle("is-hover", r <= n);
        btn.classList.toggle("is-selected", r <= selectedRating && n === 0);
      });
    }

    function selectRating(n) {
      selectedRating = n;
      if (hiddenInput) hiddenInput.value = String(n);

      starBtns.forEach(function (btn) {
        var r     = parseInt(btn.dataset.rating, 10);
        var sel   = r <= n;
        btn.classList.toggle("is-selected", sel);
        btn.classList.remove("is-hover");
        btn.setAttribute("aria-pressed", String(r === n));
      });

      /* Clear rating error when user picks a star */
      clearFieldError("review-rating-error");
    }

    starBtns.forEach(function (btn) {
      var rating = parseInt(btn.dataset.rating, 10);

      btn.addEventListener("mouseenter", function () {
        highlightUpTo(rating);
      });

      btn.addEventListener("mouseleave", function () {
        /* Restore selected state on leave */
        starBtns.forEach(function (b) {
          var r = parseInt(b.dataset.rating, 10);
          b.classList.remove("is-hover");
          b.classList.toggle("is-selected", r <= selectedRating);
        });
      });

      btn.addEventListener("click", function () {
        selectRating(rating);
      });

      /* Keyboard support */
      btn.addEventListener("keydown", function (e) {
        var idx = starBtns.indexOf(btn);
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectRating(rating);
        } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          var next = starBtns[Math.min(idx + 1, starBtns.length - 1)];
          next.focus();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          var prev = starBtns[Math.max(idx - 1, 0)];
          prev.focus();
        }
      });
    });
  }

  /* =========================================================================
     9.  LIVE CHARACTER COUNTER
     ========================================================================= */

  /**
   * Wires the live character counter for #review-comment.
   * Updates #review-char-count on every keystroke and applies CSS modifier
   * classes when the user is near (≥ 850) or at (1000) the limit.
   */
  function wireCharCounter() {
    var textarea  = document.getElementById("review-comment");
    var counterEl = document.getElementById("review-char-count");
    if (!textarea || !counterEl) return;

    var MAX = parseInt(textarea.getAttribute("maxlength"), 10) || 1000;

    textarea.addEventListener("input", function () {
      var len = this.value.length;
      counterEl.textContent = len + " / " + MAX;

      counterEl.classList.toggle("is-near-limit", len >= MAX * 0.85 && len < MAX);
      counterEl.classList.toggle("is-at-limit",   len >= MAX);
    });
  }

  /* =========================================================================
     10.  FORM VALIDATION
     ========================================================================= */

  /**
   * Shows an error message below a form field.
   *
   * @param {string} spanId   The id of the <span> error element
   * @param {string} message  Error text to display (plain string)
   */
  function showFieldError(spanId, message) {
    var span = document.getElementById(spanId);
    if (!span) return;
    span.textContent = message;   // textContent — XSS-safe

    /* Mark the associated input/select/textarea as invalid */
    var field = document.querySelector("[aria-describedby~='" + spanId + "']");
    if (field) {
      field.setAttribute("aria-invalid", "true");
      field.classList.add("is-invalid");
    }
  }

  /**
   * Clears an error message below a form field.
   *
   * @param {string} spanId
   */
  function clearFieldError(spanId) {
    var span = document.getElementById(spanId);
    if (!span) return;
    span.textContent = "";

    var field = document.querySelector("[aria-describedby~='" + spanId + "']");
    if (field) {
      field.removeAttribute("aria-invalid");
      field.classList.remove("is-invalid");
    }
  }

  /**
   * Runs full form validation and returns true only if every field is valid.
   * Errors are shown/cleared inline as a side-effect.
   *
   * @returns {boolean}
   */
  function validateForm() {
    var valid = true;

    /* Name */
    var nameVal = (document.getElementById("reviewer-name") || {}).value || "";
    if (nameVal.trim().length < 2) {
      showFieldError("reviewer-name-error", "Please enter your name (at least 2 characters).");
      valid = false;
    } else {
      clearFieldError("reviewer-name-error");
    }

    /* Product */
    var productVal = (document.getElementById("review-product-select") || {}).value || "";
    if (!productVal) {
      showFieldError("review-product-error", "Please select the piece you purchased.");
      valid = false;
    } else {
      clearFieldError("review-product-error");
    }

    /* Rating */
    if (!selectedRating) {
      showFieldError("review-rating-error", "Please select a star rating.");
      valid = false;
    } else {
      clearFieldError("review-rating-error");
    }

    /* Headline */
    var titleVal = (document.getElementById("review-title") || {}).value || "";
    if (titleVal.trim().length < 4) {
      showFieldError("review-title-error", "Please enter a headline (at least 4 characters).");
      valid = false;
    } else {
      clearFieldError("review-title-error");
    }

    /* Comment */
    var commentVal = (document.getElementById("review-comment") || {}).value || "";
    if (commentVal.trim().length < 15) {
      showFieldError("review-comment-error", "Please write a little more (at least 15 characters).");
      valid = false;
    } else {
      clearFieldError("review-comment-error");
    }

    return valid;
  }

  /* =========================================================================
     11.  INLINE LIVE VALIDATION (clears errors as user fixes them)
     ========================================================================= */

  /**
   * Attaches blur-time / input-time validators on each field so errors
   * disappear as the user corrects them, without waiting for submit.
   */
  function wireLiveValidation() {
    /* Name */
    var nameEl = document.getElementById("reviewer-name");
    if (nameEl) {
      nameEl.addEventListener("blur", function () {
        if (this.value.trim().length >= 2) clearFieldError("reviewer-name-error");
      });
    }

    /* Product */
    var productEl = document.getElementById("review-product-select");
    if (productEl) {
      productEl.addEventListener("change", function () {
        if (this.value) clearFieldError("review-product-error");
      });
    }

    /* Headline */
    var titleEl = document.getElementById("review-title");
    if (titleEl) {
      titleEl.addEventListener("input", function () {
        if (this.value.trim().length >= 4) clearFieldError("review-title-error");
      });
    }

    /* Comment */
    var commentEl = document.getElementById("review-comment");
    if (commentEl) {
      commentEl.addEventListener("input", function () {
        if (this.value.trim().length >= 15) clearFieldError("review-comment-error");
      });
    }
  }

  /* =========================================================================
     12.  FEEDBACK BANNER
     ========================================================================= */

  /**
   * Shows a styled message in the submission feedback banner.
   *
   * @param {string}  message   Plain-text message (set via textContent)
   * @param {"success"|"danger"} type
   */
  function showFormFeedback(message, type) {
    var banner = document.getElementById("review-form-feedback");
    if (!banner) return;

    banner.textContent = message;   // textContent — XSS-safe
    banner.className   = "reviews-form-feedback is-" + type;
    banner.removeAttribute("hidden");

    /* Scroll the banner into view */
    banner.scrollIntoView({ behavior: "smooth", block: "nearest" });

    /* Auto-hide success messages after 6 seconds */
    if (type === "success") {
      setTimeout(function () {
        banner.setAttribute("hidden", "");
        banner.textContent = "";
        banner.className   = "reviews-form-feedback";
      }, 6000);
    }
  }

  /* =========================================================================
     13.  FORM SUBMISSION
     ========================================================================= */

  /**
   * Resets the star selector UI back to the unselected state.
   * Called after a successful form submission.
   */
  function resetStarSelector() {
    selectedRating = 0;
    var hiddenInput = document.getElementById("review-rating-value");
    if (hiddenInput) hiddenInput.value = "";

    document.querySelectorAll(".reviews-star-btn").forEach(function (btn) {
      btn.classList.remove("is-selected", "is-hover");
      btn.setAttribute("aria-pressed", "false");
    });
  }

  /**
   * Resets the character counter display after the form is cleared.
   */
  function resetCharCounter() {
    var counterEl = document.getElementById("review-char-count");
    if (counterEl) {
      counterEl.textContent = "0 / 1000";
      counterEl.classList.remove("is-near-limit", "is-at-limit");
    }
  }

  /**
   * Wires the <form> submit and reset event listeners.
   *
   * On submit:
   *  1. Prevents default browser submission.
   *  2. Runs full validation; aborts on failure.
   *  3. Builds a normalised review object and saves it to localStorage.
   *  4. Recalculates aggregate summary and prepends the new card to the feed.
   *  5. Resets the form, star selector, and char counter.
   *  6. Shows a success banner.
   *
   * On reset (the "Clear Form" button):
   *  - Also clears the star selector and char counter.
   */
  function wireFormSubmission() {
    var form = document.getElementById("submit-review-form");
    if (!form) return;

    /* ── Submit ── */
    form.addEventListener("submit", function (e) {
      e.preventDefault();

      if (!validateForm()) {
        showFormFeedback(
          "Please fix the highlighted errors before submitting.",
          "danger"
        );
        /* Focus the first invalid field */
        var firstError = form.querySelector(".is-invalid");
        if (firstError) firstError.focus();
        return;
      }

      /* Collect form values */
      var nameVal    = document.getElementById("reviewer-name").value.trim();
      var productId  = document.getElementById("review-product-select").value;
      var titleVal   = document.getElementById("review-title").value.trim();
      var commentVal = document.getElementById("review-comment").value.trim();
      var today      = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"

      /* Build the review object (same schema as seed reviews) */
      var newReview = {
        id:              generateId(),
        productId:       productId,
        author:          nameVal,
        rating:          selectedRating,
        date:            today,
        title:           titleVal,
        comment:         commentVal,
        helpfulCount:    0,
        isUserSubmitted: true
      };

      /* Persist to localStorage */
      if (window.ZaveratStorage) {
        window.ZaveratStorage.saveUserReview(newReview);
      }

      /* ── Re-render summary + feed ── */
      renderSummary();

      /* Prepend only the new card to the visible list (regardless of filters)
         so the submitter immediately sees their review without resetting state */
      var listEl = document.getElementById("reviews-list");
      var emptyState = document.getElementById("reviews-empty-state");
      if (listEl) {
        var newCard = buildReviewCard(newReview);
        listEl.insertBefore(newCard, listEl.firstChild);
        if (emptyState) emptyState.setAttribute("hidden", "");
      }

      /* ── Reset form UI ── */
      form.reset();
      resetStarSelector();
      resetCharCounter();

      /* Clear all field errors */
      ["reviewer-name-error", "review-product-error", "review-rating-error",
       "review-title-error",  "review-comment-error"].forEach(clearFieldError);

      /* Hide the danger feedback banner if visible */
      var banner = document.getElementById("review-form-feedback");
      if (banner) banner.setAttribute("hidden", "");

      /* ── Show success banner ── */
      showFormFeedback(
        "✔ Thank you, " + nameVal + "! Your review has been submitted and will help fellow jewellery lovers.",
        "success"
      );
    });

    /* ── Reset (Clear Form button) ── */
    form.addEventListener("reset", function () {
      /* setTimeout 0 lets the browser clear field values first */
      setTimeout(function () {
        resetStarSelector();
        resetCharCounter();
        ["reviewer-name-error", "review-product-error", "review-rating-error",
         "review-title-error",  "review-comment-error"].forEach(clearFieldError);

        var banner = document.getElementById("review-form-feedback");
        if (banner) {
          banner.setAttribute("hidden", "");
          banner.textContent = "";
          banner.className   = "reviews-form-feedback";
        }
      }, 0);
    });
  }

  /* =========================================================================
     14.  BOOTSTRAP / INIT
     ========================================================================= */

  /**
   * Main entry point — called once after DOMContentLoaded.
   * Runs in the order that the user will perceive the page loading:
   *  1. Populate dropdowns (so the form is usable immediately)
   *  2. Render the aggregate summary numbers
   *  3. Render the initial reviews feed (unfiltered)
   *  4. Wire all interactive controls
   *  5. Wire the form star selector, char counter, and submission handler
   */
  function init() {
    /* Guard: bail gracefully if we're on the wrong page */
    if (!document.getElementById("reviews-summary")) return;

    populateProductDropdowns();
    renderSummary();
    renderReviewsList();
    wireControls();
    wireStarSelector();
    wireCharCounter();
    wireLiveValidation();
    wireFormSubmission();
  }

  /* Run after the DOM is fully parsed */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    /* DOMContentLoaded already fired (script loaded deferred / at body end) */
    init();
  }

})();
