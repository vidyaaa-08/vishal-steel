
(() => {
  "use strict";

  // One shared visual layer keeps every page on the V STEEL brand system.
  // It is injected by the existing include loader, so pages can keep their
  // existing page-specific markup and scripts.
  const redesignLink = document.createElement("link");
  redesignLink.rel = "stylesheet";
  redesignLink.href = new URL("vishal-redesign.css", window.location.href).href;
  redesignLink.dataset.vsRedesign = "true";
  if (!document.querySelector('link[data-vs-redesign="true"]')) {
    document.head.appendChild(redesignLink);
  }

  const currentScript = document.currentScript;
  const scriptUrl = currentScript?.src || window.location.href;

  function loadChatbot() {
    if (document.querySelector('script[data-vs-chatbot-script]')) return;

    const chatbotScript = document.createElement("script");
    chatbotScript.src = new URL("chatbot.js", scriptUrl).href;
    chatbotScript.dataset.vsChatbotScript = "true";
    document.body.appendChild(chatbotScript);
  }

  function initializeScrollProgress() {
    const page = window.location.pathname.split("/").pop().toLowerCase();
    if (page === "trolleys.html" || document.documentElement.dataset.vsScrollProgressInitialized === "true") return;

    const icons = {
      "cabinets.html": '<rect x="6" y="3" width="36" height="26" rx="1"/><path d="M24 3v26m-5-14v3m10-3v3M10 29v2m28-2v2"/>',
      "lockers.html": '<rect x="5" y="3" width="38" height="26" rx="1"/><path d="M17.7 3v26m12.6-26v26M14 15v2m10-2v2m10-2v2M8 7h6m-6 3h6m13.7-3h6m-6 3h6m-20 14h6m13.7-5h6m-6 3h6"/>',
      "laboratory-essentials.html": '<path d="M3 8h42M7 8v21m34-21v21M7 15h34M8 20h18v9M30 20h11m-10 0v9m-24 2h34"/><path d="M10 5h28v3"/>',
      "workbench.html": '<path d="M3 9h42M7 9v20m34-20v20M10 14h28M12 17v8m6-8v8m12-8v8m6-8v8M5 30h38"/><path d="M16 5h16v4m4-4h5v4"/>',
      "hospital-essentials.html": '<rect x="6" y="3" width="36" height="26" rx="1"/><path d="M24 3v26M11 8h9v8h-9zM15.5 9.5v5m-2.5-2.5h5m8-3h12m-12 5h12m-12 5h12m-12 5h12M9 29v2m30-2v2"/>',
      "custom-steel.html": '<path d="M9 16V9l4-5h16l4 5v7l-4 4H13zM14 10h14v5H14zM17 20v7m8-7v7m-13 2h18M36 8l2-3m2 8h4m-5 5 3 3"/>',
      "industry-steel-furniture.html": '<path d="M6 3v26m36-26v26M6 8h36M6 17h36M6 26h36"/><rect x="10" y="10" width="8" height="5" rx=".5"/><rect x="21" y="10" width="8" height="5" rx=".5"/><rect x="32" y="10" width="4" height="5" rx=".5"/><path d="M10 19h12v5H10zm16 0h10v5H26zM4 29h40"/>',
      "about.html": '<path d="M4 29V13l10 5V9l10 6V7l10 6V4h6v25zM4 29h40M10 23h4m4 0h4m4 0h4m4 0h4"/>',
      "products.html": '<path d="M4 29V13l10-7h20l10 7v16zM4 13h40M14 6v7m20-7v7M8 29V18h32v11M13 21h7v8m8-8h7v8"/>',
      "contact.html": '<path d="M8 4H5.5A2.5 2.5 0 0 0 3 6.5C3 18.9 13.1 29 25.5 29A2.5 2.5 0 0 0 28 26.5V23a2 2 0 0 0-1.6-2l-4.1-.8a2 2 0 0 0-2.1 1l-1.4 2.3a18 18 0 0 1-7.3-7.3l2.3-1.4a2 2 0 0 0 1-2.1L14 8.6A2 2 0 0 0 12 7H8z"/><rect x=\"28\" y=\"5\" width=\"17\" height=\"13\" rx=\"1.5\"/><path d=\"m29 6 7.5 6L44 6\"/>'
    };

    const icon = icons[page];
    if (!icon) return;

    document.documentElement.dataset.vsScrollProgressInitialized = "true";

    const usesExistingProgress = page === "industry-steel-furniture.html";
    const existingProgressLine = usesExistingProgress
      ? document.querySelector(".progress")
      : null;
    const existingProgressFill = usesExistingProgress
      ? document.getElementById("bar")
      : null;
    const indicator = usesExistingProgress ? null : document.createElement("div");
    const fill = usesExistingProgress ? null : document.createElement("span");
    const movingIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");

    if (indicator && fill) {
      indicator.className = "vs-scroll-progress";
      indicator.dataset.vsScrollProgress = "";
      indicator.setAttribute("aria-hidden", "true");

      fill.className = "vs-scroll-progress__fill";
      indicator.append(fill);
    }

    movingIcon.classList.add("vs-scroll-progress__icon");
    movingIcon.setAttribute("viewBox", "0 0 48 32");
    movingIcon.setAttribute("focusable", "false");
    movingIcon.setAttribute("aria-hidden", "true");
    movingIcon.innerHTML = icon;

    if (usesExistingProgress) {
      movingIcon.classList.add("vs-scroll-progress__icon--fixed");
      document.body.appendChild(movingIcon);
    } else if (indicator) {
      indicator.appendChild(movingIcon);
      document.body.appendChild(indicator);
    }

    let framePending = false;

    function positionIndicator() {
      if (usesExistingProgress) {
        if (existingProgressLine) {
          existingProgressLine.style.top = "0px";
          existingProgressLine.style.zIndex = "100001";
        }
      } else if (indicator) {
        indicator.style.top = "0px";
      }
      movingIcon.style.top = "5px";
      scheduleProgressUpdate();
    }

    function updateProgress() {
      framePending = false;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const progress = maxScroll > 0
        ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
        : 0;
      if (fill) fill.style.transform = `scaleX(${progress})`;
      updateIconVisibility();
      updateIconPosition(progress);
    }

    function updateIconVisibility() {
      movingIcon.classList.toggle("vs-scroll-progress__icon--visible", window.scrollY > 100);
    }

    function updateIconPosition(progress) {
      const maxIconOffset = Math.max(0, window.innerWidth - 42);
      movingIcon.style.transform = `translate3d(${progress * maxIconOffset}px, 0, 0)`;
    }

    function updateIconFromExistingProgress() {
      const match = existingProgressFill?.style.transform.match(/scaleX\(([^)]+)\)/);
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const currentProgress = maxScroll > 0
        ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
        : 0;
      const parsedProgress = match ? Number(match[1]) : currentProgress;
      const progress = Number.isFinite(parsedProgress)
        ? Math.min(1, Math.max(0, parsedProgress))
        : currentProgress;
      updateIconVisibility();
      updateIconPosition(progress);
    }

    function scheduleProgressUpdate() {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(updateProgress);
    }

    if (usesExistingProgress && existingProgressFill && "MutationObserver" in window) {
      const progressObserver = new MutationObserver(updateIconFromExistingProgress);
      progressObserver.observe(existingProgressFill, {
        attributes: true,
        attributeFilter: ["style"]
      });
    } else {
      window.addEventListener("scroll", scheduleProgressUpdate, { passive: true });
    }

    window.addEventListener("resize", positionIndicator, { passive: true });
    window.addEventListener("load", positionIndicator, { once: true });
    updateIconVisibility();
    positionIndicator();
  }

  function initializeImageExplore() {
    if (document.documentElement.dataset.vsImageExploreInitialized === "true") return;
    document.documentElement.dataset.vsImageExploreInitialized = "true";

    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const zoomAnimations = new WeakMap();
    const explore = document.createElement("span");
    explore.className = "vs-image-explore";
    explore.textContent = "EXPLORE";
    explore.setAttribute("aria-hidden", "true");
    document.body.appendChild(explore);

    let activeImage = null;
    let frame = 0;
    let pointerX = -1;
    let pointerY = -1;
    let currentX = 0;
    let currentY = 0;
    let hasCurrentPosition = false;

    function imageAtPoint(event) {
      for (const element of document.elementsFromPoint(event.clientX, event.clientY)) {
        if (!(element instanceof Element)) continue;

        const candidates = element instanceof HTMLImageElement
          ? [element]
          : Array.from(element.querySelectorAll("img"));
        for (const image of candidates) {
          if (isExcluded(image)) continue;
          const rect = image.getBoundingClientRect();
          if (
            rect.width >= 88 &&
            rect.height >= 72 &&
            event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom &&
            !(image.complete && !image.naturalWidth)
          ) {
            return image;
          }
        }

        if (
          element instanceof HTMLImageElement ||
          element.matches("a, button, input, select, textarea, video, [role='button']")
        ) {
          return null;
        }
      }

      return null;
    }

    function isExcluded(image) {
      if (
        image.closest(
          '#navbar-placeholder, #vs-chatbot, .vs-brand, .vs-footer-logo, ' +
          '.vs-social-links, .partner-logo, .lg-card, .lb, dialog, ' +
          '[data-no-image-hover], [aria-hidden="true"], [role="presentation"]'
        ) ||
        image.closest("svg") ||
        /\.(?:svg)(?:[?#]|$)/i.test(image.currentSrc || image.src)
      ) {
        return true;
      }

      for (let parent = image; parent && parent !== document.body; parent = parent.parentElement) {
        const classNames = typeof parent.className === "string"
          ? parent.className.toLowerCase().split(/\s+/)
          : [];
        const id = parent.id.toLowerCase();
        if (
          id.includes("logo") ||
          classNames.some((name) =>
            /(?:^|[-_])(?:logo|icon|avatar|background|decorative)(?:$|[-_])/.test(name) ||
            /(?:^|[-_])bg$/.test(name)
          )
        ) {
          return true;
        }
      }

      return false;
    }

    function visibleBounds(image) {
      const rect = image.getBoundingClientRect();
      const bounds = {
        left: Math.max(0, rect.left),
        top: Math.max(0, rect.top),
        right: Math.min(window.innerWidth, rect.right),
        bottom: Math.min(window.innerHeight, rect.bottom)
      };

      for (let parent = image.parentElement; parent && parent !== document.documentElement; parent = parent.parentElement) {
        const style = window.getComputedStyle(parent);
        const parentRect = parent.getBoundingClientRect();

        if (style.overflowX !== "visible") {
          bounds.left = Math.max(bounds.left, parentRect.left);
          bounds.right = Math.min(bounds.right, parentRect.right);
        }
        if (style.overflowY !== "visible") {
          bounds.top = Math.max(bounds.top, parentRect.top);
          bounds.bottom = Math.min(bounds.bottom, parentRect.bottom);
        }
      }

      return bounds;
    }

    function pointerPosition(image, bounds, diameter) {
      const rect = image.getBoundingClientRect();
      const radius = diameter / 2;
      const minX = bounds.left - rect.left + radius;
      const maxX = bounds.right - rect.left - radius;
      const minY = bounds.top - rect.top + radius;
      const maxY = bounds.bottom - rect.top - radius;

      return {
        x: rect.left + Math.max(minX, Math.min(pointerX - rect.left, maxX)),
        y: rect.top + Math.max(minY, Math.min(pointerY - rect.top, maxY))
      };
    }

    function zoomIn(image) {
      if (reducedMotionQuery.matches || typeof image.animate !== "function") return;
      const existing = zoomAnimations.get(image);
      if (existing) {
        existing.onfinish = null;
        existing.playbackRate = 1;
        existing.play();
        return;
      }

      const animation = image.animate(
        [{ scale: "1" }, { scale: "1.045" }],
        {
          duration: 380,
          easing: "cubic-bezier(.2,.8,.1,1)",
          fill: "both",
          composite: "add"
        }
      );
      zoomAnimations.set(image, animation);
    }

    function zoomOut(image) {
      const animation = zoomAnimations.get(image);
      if (!animation) return;

      animation.onfinish = () => {
        animation.cancel();
        zoomAnimations.delete(image);
      };
      animation.reverse();
    }

    function hideExplore() {
      const previousImage = activeImage;
      activeImage = null;
      hasCurrentPosition = false;
      explore.classList.remove("is-visible");
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      if (previousImage) zoomOut(previousImage);
    }

    function updateExplore() {
      frame = 0;
      if (!activeImage) return;
      if (!hoverQuery.matches) {
        hideExplore();
        return;
      }

      const bounds = visibleBounds(activeImage);
      if (
        pointerX < bounds.left ||
        pointerX > bounds.right ||
        pointerY < bounds.top ||
        pointerY > bounds.bottom
      ) {
        hideExplore();
        return;
      }
      const width = bounds.right - bounds.left;
      const height = bounds.bottom - bounds.top;
      const diameter = Math.min(112, width * .82, height * .82);
      if (width < 88 || height < 72 || diameter < 58) {
        hideExplore();
        return;
      }

      const target = pointerPosition(activeImage, bounds, diameter);
      if (!hasCurrentPosition || reducedMotionQuery.matches) {
        currentX = target.x;
        currentY = target.y;
        hasCurrentPosition = true;
      } else {
        currentX += (target.x - currentX) * .15;
        currentY += (target.y - currentY) * .15;
      }

      explore.style.width = `${diameter}px`;
      explore.style.height = `${diameter}px`;
      explore.style.translate = `${currentX}px ${currentY}px`;
      explore.classList.add("is-visible");
      frame = window.requestAnimationFrame(updateExplore);
    }

    function activateImage(image) {
      if (!hoverQuery.matches || image === activeImage || isExcluded(image)) return;
      const rect = image.getBoundingClientRect();
      if (rect.width < 88 || rect.height < 72 || (image.complete && !image.naturalWidth)) return;

      hideExplore();
      activeImage = image;
      zoomIn(image);
      updateExplore();
    }

    function trackPointer(event) {
      if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      const image = imageAtPoint(event);
      if (image) activateImage(image);
      else hideExplore();
    }

    document.addEventListener("pointerover", trackPointer, true);
    document.addEventListener("pointermove", trackPointer, true);

    hoverQuery.addEventListener("change", (event) => {
      if (!event.matches) hideExplore();
    });
    window.addEventListener("blur", hideExplore);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hideExplore();
    });
  }

  /* =========================================
     LOAD SHARED HTML PARTIALS
  ========================================= */

  async function loadPartial(fileName, placeholderId) {
    const placeholder = document.getElementById(placeholderId);

    if (!placeholder) {
      console.warn(`Placeholder #${placeholderId} not found.`);
      return null;
    }

    try {
      const response = await fetch(new URL(fileName, scriptUrl), {
        cache: "no-cache"
      });

      if (!response.ok) {
        throw new Error(
          `Could not load ${fileName}: ${response.status} ${response.statusText}`
        );
      }

      placeholder.innerHTML = await response.text();
      return placeholder;

    } catch (error) {
      console.error(`Failed to load ${fileName}:`, error);
      return null;
    }
  }

  /* =========================================
     NAVIGATION INITIALIZATION
  ========================================= */

  function initializeNavigation(headerPlaceholder) {
    if (!headerPlaceholder) return;

    const header = headerPlaceholder.querySelector("[data-vs-header]");
    const navigation = headerPlaceholder.querySelector("[data-vs-navigation]");
    const menuToggle = headerPlaceholder.querySelector("[data-vs-menu-toggle]");

    if (!header || !navigation || !menuToggle) {
      console.error("Navbar is missing required navigation elements.");
      return;
    }

    const currentFile = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    const navigationLinks = Array.from(navigation.querySelectorAll("a[href]"));
    const matchingLinks = navigationLinks.filter((link) => {
      const href = (link.getAttribute("href") || "").split("/").pop().split("#")[0].toLowerCase();
      return href === currentFile;
    });
    const activeLink = matchingLinks.find((link) => link.classList.contains("vs-navigation__link"))
      || matchingLinks.find((link) => !link.classList.contains("vs-dropdown-panel__eyebrow"));

    if (activeLink) {
      activeLink.setAttribute("aria-current", "page");
      if (activeLink.classList.contains("vs-navigation__link")) {
        activeLink.classList.add("is-active");
      } else {
        const parentLink = activeLink.closest("[data-vs-dropdown]")?.querySelector(
          ".vs-navigation__dropdown-heading .vs-navigation__link"
        );
        parentLink?.classList.add("is-active");
      }
    }

    if (header.dataset.vsInitialized === "true") return;
    header.dataset.vsInitialized = "true";

    const dropdowns = Array.from(
      header.querySelectorAll("[data-vs-dropdown]")
    );

    const mobileQuery = window.matchMedia("(max-width: 1024px)");

    function closeDropdowns(except = null) {
      dropdowns.forEach((dropdown) => {
        if (dropdown === except) return;

        dropdown.classList.remove("is-open");

        const toggle = dropdown.querySelector(
          "[data-vs-dropdown-toggle]"
        );

        if (toggle) {
          toggle.setAttribute("aria-expanded", "false");
        }
      });
    }

    function closeNavigation() {
      navigation.classList.remove("is-open");

      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation menu");
      document.documentElement.classList.remove("vs-navigation-open");
      document.body.classList.remove("vs-navigation-open");

      closeDropdowns();
    }

    /* Mobile menu toggle */

    menuToggle.addEventListener("click", () => {
      const isOpen =
        menuToggle.getAttribute("aria-expanded") === "true";

      navigation.classList.toggle("is-open", !isOpen);

      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Open navigation menu" : "Close navigation menu"
      );
      document.documentElement.classList.toggle(
        "vs-navigation-open",
        !isOpen && mobileQuery.matches
      );
      document.body.classList.toggle(
        "vs-navigation-open",
        !isOpen && mobileQuery.matches
      );

      if (isOpen) {
        closeDropdowns();
      }
    });

    /* Dropdown toggles */

    dropdowns.forEach((dropdown) => {
      const toggle = dropdown.querySelector(
        "[data-vs-dropdown-toggle]"
      );

      if (!toggle) {
        console.warn("Dropdown is missing its toggle:", dropdown);
        return;
      }

      toggle.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        const isOpen =
          toggle.getAttribute("aria-expanded") === "true";

        closeDropdowns(dropdown);

        dropdown.classList.toggle("is-open", !isOpen);
        toggle.setAttribute("aria-expanded", String(!isOpen));
      });
    });

    /* Close menu after clicking a navigation link */

    navigation.addEventListener("click", (event) => {
      const link = event.target.closest("a");

      if (link) {
        closeNavigation();
      }
    });

    /* Close dropdown when clicking outside */

    document.addEventListener("click", (event) => {
      if (!header.contains(event.target)) {
        closeDropdowns();
      }

      if (
        mobileQuery.matches &&
        navigation.classList.contains("is-open") &&
        !navigation.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeNavigation();
      }
    });

    /* Escape key support */

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (
          !header.contains(event.target) &&
          !(mobileQuery.matches && navigation.classList.contains("is-open"))
        ) {
          return;
        }

        closeNavigation();
        menuToggle.focus();
      }
    });

    /* Close mobile menu when switching to desktop */

    mobileQuery.addEventListener("change", (event) => {
      if (!event.matches) {
        closeNavigation();
      }
    });

    /* Sticky header */

    let ticking = false;

    function updateStickyState() {
      if (ticking) return;

      ticking = true;

      window.requestAnimationFrame(() => {
        header.classList.toggle(
          "is-scrolled",
          window.scrollY > 8
        );

        ticking = false;
      });
    }

    window.addEventListener("scroll", updateStickyState, {
      passive: true
    });

    updateStickyState();
  }

  /* =========================================
     NEWSLETTER INITIALIZATION
     Newsletter is optional
  ========================================= */

  function initializeNewsletter(footerPlaceholder) {
    if (!footerPlaceholder) return;

    const form = footerPlaceholder.querySelector(
      "[data-vs-newsletter]"
    );

    const status = footerPlaceholder.querySelector(
      "[data-vs-newsletter-status]"
    );

    // Do not stop other components if newsletter is unavailable.
    if (!form || !status) {
      console.info(
        "Newsletter form not found. Newsletter initialization skipped."
      );
      return;
    }

    if (form.dataset.vsInitialized === "true") return;
    form.dataset.vsInitialized = "true";

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      status.textContent =
        "Newsletter sign-up is not available yet.";
    });
  }

  /* =========================================
     BACK TO TOP BUTTON
  ========================================= */

  function initializeBackToTop() {
    let button = document.querySelector(
      "[data-vs-back-to-top]"
    );

    if (!button && document.querySelector(
      "#vs-back-to-top, #about-top, #contact-top, #vpr-back-to-top, " +
      "#custom-top, #dc-backtop, #faq-top, .vs-back-to-top, .dc-backtop, .faq-backtop, " +
      "button#top, button#backTop, button.totop, button.back-top"
    )) {
      return;
    }

    if (!button) {
      button = document.createElement("button");

      button.type = "button";
      button.className = "vs-back-to-top";

      button.setAttribute("aria-label", "Back to top");
      button.setAttribute("aria-hidden", "true");

      button.tabIndex = -1;
      button.dataset.vsBackToTop = "";

      button.innerHTML = `
        <svg viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false">
          <path
            d="M12 19V5M5.5 11.5 12 5l6.5 6.5"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.8"
          />
        </svg>
      `;

      document.body.appendChild(button);
    }

    if (button.dataset.vsInitialized === "true") return;
    button.dataset.vsInitialized = "true";

    function updateVisibility() {
      const isVisible = window.scrollY > 400;

      if (!isVisible && document.activeElement === button) {
        button.blur();
      }

      button.classList.toggle("is-visible", isVisible);

      button.setAttribute(
        "aria-hidden",
        String(!isVisible)
      );

      button.tabIndex = isVisible ? 0 : -1;
    }

    button.addEventListener("click", () => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth"
      });
    });

    window.addEventListener("scroll", updateVisibility, {
      passive: true
    });

    updateVisibility();
  }

  /* =========================================
     INITIALIZE ALL SHARED COMPONENTS
  ========================================= */

  async function initializeSharedComponents() {
    const [headerPlaceholder, footerPlaceholder] =
      await Promise.all([
        loadPartial("navbar.html", "navbar-placeholder"),
        loadPartial("footer.html", "footer-placeholder")
      ]);

    // Initialize navbar independently of newsletter.
    initializeNavigation(headerPlaceholder);

    // Newsletter is optional and cannot interrupt navbar.
    initializeNewsletter(footerPlaceholder);

    document.dispatchEvent(
      new CustomEvent("vs:components-loaded")
    );

    console.info("V STEEL shared components initialized.");
  }

  /* =========================================
     START
  ========================================= */

  initializeBackToTop();
  initializeScrollProgress();
  initializeImageExplore();
  loadChatbot();

  initializeSharedComponents().catch((error) => {
    console.error(
      "V STEEL shared components initialization failed:",
      error
    );
  });

})();
