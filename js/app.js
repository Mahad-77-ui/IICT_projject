/**
 * Zaverat — Shared Application UI Logic
 * Handles mobile hamburger menu toggle, active nav link, badge counters, and footer year.
 */

(function () {
  function initMobileNav() {
    const toggleBtn = document.querySelector(".nav-toggle");
    const navMenu = document.querySelector(".nav-menu");
    if (!toggleBtn || !navMenu) return;

    function closeMenu() {
      navMenu.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    }

    toggleBtn.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", (event) => {
      if (!navMenu.contains(event.target) && !toggleBtn.contains(event.target)) {
        closeMenu();
      }
    });
  }

  function highlightActiveNav() {
    const currentFile = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".nav-link").forEach((link) => {
      const href = link.getAttribute("href") || "";
      const linkFile = href.split("/").pop();
      if (linkFile === currentFile) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
    });
  }

  function updateBadgeCounters() {
    if (!window.ZaveratStorage) return;

    const cartBadge = document.getElementById("cart-count");
    const wishlistBadge = document.getElementById("wishlist-count");

    if (cartBadge) {
      cartBadge.textContent = String(window.ZaveratStorage.getCartCount());
    }
    if (wishlistBadge) {
      wishlistBadge.textContent = String(window.ZaveratStorage.getWishlistCount());
    }
  }

  function isInsidePagesDir() {
    return window.location.pathname.indexOf("/pages/") !== -1 ||
      Boolean(document.querySelector('script[src*="../js/app.js"]'));
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(amount) {
    return "Rs. " + Number(amount || 0).toLocaleString("en-PK");
  }

  function initSearchModal() {
    const searchModal = document.getElementById("searchModal");
    const searchInput = document.getElementById("globalSearchInput");
    const searchResults = document.getElementById("searchResults");
    const triggers = Array.from(document.querySelectorAll(".search-trigger"));
    if (!searchModal || !searchInput || !searchResults || !triggers.length) return;

    const closeBtn = searchModal.querySelector(".modal-close");
    const detailBase = isInsidePagesDir() ? "product-detail.html" : "pages/product-detail.html";

    function renderResults(query) {
      const products = (window.ZAVERAT_DATA && Array.isArray(window.ZAVERAT_DATA.products))
        ? window.ZAVERAT_DATA.products
        : [];
      const term = String(query || "").trim().toLowerCase();
      const matches = term
        ? products.filter((p) => {
            const haystack = [p.name, p.category, p.metal, p.gemstone, p.material, p.description]
              .join(" ")
              .toLowerCase();
            return haystack.includes(term);
          })
        : products.slice(0, 6);

      if (!matches.length) {
        searchResults.innerHTML = '<p style="color: var(--color-text-muted); margin: 0;">No handcrafted pieces match your search.</p>';
        return;
      }

      searchResults.innerHTML = matches.map((p) => {
        const href = `${detailBase}?id=${encodeURIComponent(p.id)}`;
        return (
          `<a class="search-result-item" href="${href}" style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;padding:0.65rem 0.75rem;border:1px solid var(--color-border);border-radius:var(--radius-sm);background:var(--color-bg);color:var(--color-text);margin-top:0.5rem;">` +
            `<span><strong>${escapeHtml(p.name)}</strong><br><small style="color:var(--color-text-muted);">${escapeHtml(p.category)} &middot; ${escapeHtml(p.metal)}</small></span>` +
            `<strong style="color:var(--color-primary-dark);white-space:nowrap;">${formatMoney(p.price)}</strong>` +
          `</a>`
        );
      }).join("");
    }

    function openModal() {
      searchModal.hidden = false;
      triggers.forEach((btn) => btn.setAttribute("aria-expanded", "true"));
      renderResults(searchInput.value);
      window.setTimeout(() => searchInput.focus(), 0);
    }

    function closeModal() {
      searchModal.hidden = true;
      triggers.forEach((btn) => btn.setAttribute("aria-expanded", "false"));
    }

    triggers.forEach((btn) => btn.addEventListener("click", openModal));
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    searchInput.addEventListener("input", () => renderResults(searchInput.value));

    searchModal.addEventListener("click", (event) => {
      if (event.target === searchModal) closeModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !searchModal.hidden) closeModal();
    });
  }

  function initCartDrawer() {
    const cartDrawer = document.getElementById("cartDrawer");
    const drawerBody = document.getElementById("cartDrawerBody");
    const drawerSubtotal = document.getElementById("cartDrawerSubtotal");
    const triggers = Array.from(document.querySelectorAll(".cart-drawer-trigger"));
    if (!cartDrawer || !drawerBody || !drawerSubtotal || !triggers.length) return;

    const closeBtn = cartDrawer.querySelector(".cart-drawer-close");
    const detailBase = isInsidePagesDir() ? "product-detail.html" : "pages/product-detail.html";

    function renderDrawer() {
      if (!window.ZaveratStorage) return;
      const products = (window.ZAVERAT_DATA && Array.isArray(window.ZAVERAT_DATA.products))
        ? window.ZAVERAT_DATA.products
        : [];
      const cartItems = window.ZaveratStorage.getCart();

      if (!cartItems.length) {
        drawerBody.innerHTML = "<p>Your bag is currently empty.</p>";
        drawerSubtotal.textContent = "Rs. 0";
        return;
      }

      let subtotal = 0;
      const html = cartItems.map((entry) => {
        const item = products.find((p) => p.id === entry.productId);
        if (!item) return "";
        const qty = Number(entry.quantity) || 1;
        const lineTotal = Number(item.price || 0) * qty;
        subtotal += lineTotal;
        const href = `${detailBase}?id=${encodeURIComponent(item.id)}`;
        return (
          `<div class="cart-drawer-item">` +
            `<div><a href="${href}"><strong>${escapeHtml(item.name)}</strong></a><br><small style="color:var(--color-text-muted);">Qty: ${qty}</small></div>` +
            `<strong>${formatMoney(lineTotal)}</strong>` +
          `</div>`
        );
      }).join("");

      drawerBody.innerHTML = html || "<p>Your bag is currently empty.</p>";
      drawerSubtotal.textContent = formatMoney(subtotal);
    }

    function openDrawer() {
      renderDrawer();
      cartDrawer.hidden = false;
      triggers.forEach((btn) => btn.setAttribute("aria-expanded", "true"));
    }

    function closeDrawer() {
      cartDrawer.hidden = true;
      triggers.forEach((btn) => btn.setAttribute("aria-expanded", "false"));
    }

    triggers.forEach((btn) => btn.addEventListener("click", openDrawer));
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !cartDrawer.hidden) closeDrawer();
    });

    window.addEventListener("zaverat:storage-updated", renderDrawer);
    renderDrawer();
  }

  function setFooterYear() {
    const yearEl = document.querySelector("[data-current-year]");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initMobileNav();
    highlightActiveNav();
    updateBadgeCounters();
    setFooterYear();
    initSearchModal();
    initCartDrawer();

    window.addEventListener("zaverat:storage-updated", updateBadgeCounters);
  });
})();
