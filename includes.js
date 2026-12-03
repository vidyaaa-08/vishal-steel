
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
  loadChatbot();

  initializeSharedComponents().catch((error) => {
    console.error(
      "V STEEL shared components initialization failed:",
      error
    );
  });

})();
