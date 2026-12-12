(() => {
  "use strict";

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pageHasScrollTrigger = Boolean(
    document.querySelector('script[src*="gsap.min.js"],script[src*="ScrollTrigger.min.js"]')
  );
  if (
    motionPreference.matches ||
    pageHasScrollTrigger ||
    !("IntersectionObserver" in window) ||
    typeof Element.prototype.animate !== "function"
  ) {
    return;
  }

  const excludedSelector = [
    "nav",
    "footer",
    "form",
    "dialog",
    "[hidden]",
    "[inert]",
    '[aria-hidden="true"]',
    "#navbar-placeholder",
    "#footer-placeholder",
    "#vs-chatbot",
    ".vs-header",
    ".vs-footer",
    "[data-no-scroll-animation]"
  ].join(",");
  const existingMotionClass =
    /(?:^|[-_])(?:reveal|animate|animated|animation|motion|fade|slide|parallax|gsap|scroll-reveal|scroll-animate|is-visible|is-in|in-view)(?:$|[-_])/i;
  const cardClass =
    /(?:^|[-_]+)(?:card|tile|feature|item)(?:$|[-_]+(?:product|service|project|gallery|testimonial|primary|secondary|horizontal|vertical|compact|featured|dark|light|large|small))$/i;
  const labelClass =
    /(?:^|[-_])(?:eyebrow|kicker|label|overline|subheading|subtitle)(?:$|[-_])/i;
  const candidateSelector =
    "h1,h2,h3,h4,h5,h6,p,li,label,small,figcaption,blockquote,img,article,[class]";
  const animated = new WeakSet();
  const activeAnimations = new Set();
  const parallaxImages = new Set();
  let parallaxFrame = 0;
  let nextDirection = -1;
  let motionStopped = false;

  function classesOf(element) {
    return typeof element.className === "string" ? element.className : "";
  }

  function hasExistingMotion(element) {
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      if (
        existingMotionClass.test(classesOf(node)) ||
        node.hasAttribute("data-aos") ||
        node.hasAttribute("data-reveal") ||
        node.hasAttribute("data-animate")
      ) {
        return true;
      }
    }

    return false;
  }

  function isCard(element) {
    return (
      element.tagName === "ARTICLE" ||
      classesOf(element).split(/\s+/).some((name) => cardClass.test(name))
    );
  }

  function animationType(element) {
    if (element instanceof HTMLImageElement) return "image";
    if (isCard(element)) return "card";
    if (/^H[1-6]$/.test(element.tagName)) return "heading";
    if (["P", "LI", "BLOCKQUOTE"].includes(element.tagName)) return "text";
    if (["LABEL", "SMALL", "FIGCAPTION"].includes(element.tagName)) return "label";
    if (
      ["SPAN", "DIV"].includes(element.tagName) &&
      classesOf(element).split(/\s+/).some((name) => labelClass.test(name))
    ) {
      return "label";
    }
    if (element.tagName === "SECTION") return "section";
    return null;
  }

  function hasCardParent(element) {
    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      if (isCard(parent)) return true;
    }

    return false;
  }

  function isVisible(element) {
    const style = window.getComputedStyle(element);
    if (
      style.display === "none" ||
      style.visibility === "hidden" ||
      Number(style.opacity) < 0.99 ||
      element.getClientRects().length === 0
    ) {
      return false;
    }

    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const parentStyle = window.getComputedStyle(parent);
      if (
        parentStyle.display === "none" ||
        parentStyle.visibility === "hidden" ||
        Number(parentStyle.opacity) < 0.99
      ) {
        return false;
      }
    }

    return true;
  }

  function isEligible(element, type) {
    if (
      !type ||
      animated.has(element) ||
      element.closest(excludedSelector) ||
      hasExistingMotion(element) ||
      !isVisible(element)
    ) {
      return false;
    }

    const style = window.getComputedStyle(element);
    if (
      style.animationName !== "none" ||
      (style.scale && style.scale !== "none") ||
      (type !== "image" && style.translate && style.translate !== "none")
    ) {
      return false;
    }

    if (
      ["text", "label"].includes(type) &&
      hasCardParent(element)
    ) {
      return false;
    }

    return true;
  }

  function canParallax(image) {
    if (image.closest(excludedSelector) || hasExistingMotion(image)) return false;

    const wrapper = image.closest(
      "figure,picture,[class*='media'],[class*='visual'],[class*='image']"
    );
    if (!wrapper || wrapper === image) return false;

    const wrapperStyle = window.getComputedStyle(wrapper);
    const imageStyle = window.getComputedStyle(image);
    const clipped = [wrapperStyle.overflowX, wrapperStyle.overflowY].some(
      (value) => value === "hidden" || value === "clip"
    );
    const rect = image.getBoundingClientRect();

    return (
      clipped &&
      imageStyle.objectFit === "cover" &&
      (!imageStyle.translate || imageStyle.translate === "none") &&
      rect.width >= 240 &&
      rect.height >= 140
    );
  }

  function discover(root) {
    const elements = [];
    if (root instanceof Element && root.matches(candidateSelector)) {
      elements.push(root);
    }
    if (root.querySelectorAll) {
      elements.push(...root.querySelectorAll(candidateSelector));
    }

    const candidates = elements.filter((element) => {
      const type = animationType(element);
      return isEligible(element, type);
    });

    const sections = root.querySelectorAll
      ? root.querySelectorAll("section")
      : [];
    for (const section of sections) {
      const hasContentCandidate = section.querySelector(candidateSelector);
      if (!hasContentCandidate && isEligible(section, "section")) {
        candidates.push(section);
      }
    }

    return candidates;
  }

  function animationOptions(type, delay) {
    const smallScreen = window.matchMedia("(max-width: 700px)").matches;
    const timings = {
      heading: [650, "cubic-bezier(.2,.7,.2,1)"],
      text: [580, "cubic-bezier(.2,.7,.2,1)"],
      label: [520, "cubic-bezier(.2,.7,.2,1)"],
      card: [680, "cubic-bezier(.2,.7,.2,1)"],
      section: [650, "cubic-bezier(.2,.7,.2,1)"],
      image: [720, "cubic-bezier(.2,.7,.2,1)"]
    };
    const [duration, easing] = timings[type];

    return {
      duration: smallScreen ? Math.round(duration * 0.85) : duration,
      delay,
      easing,
      fill: "both"
    };
  }

  function reveal(element, type, delay, direction) {
    const movement = {
      heading: [18, 8],
      text: [14, 6],
      label: [10, 4],
      card: [22, 10],
      section: [0, 12]
    }[type] || [10, 0];
    const startScale = type === "image" ? 0.975 : 1;
    const keyframes = [
      {
        opacity: 0,
        translate: `${direction * movement[0]}px ${movement[1]}px`,
        scale: startScale
      },
      {
        opacity: 1,
        translate: "0px 0px",
        scale: 1
      }
    ];

    const animation = element.animate(keyframes, animationOptions(type, delay));
    activeAnimations.add(animation);
    animation.onfinish = () => {
      animation.cancel();
      activeAnimations.delete(animation);
    };
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      const element = entry.target;
      observer.unobserve(element);
      const type = element.dataset.vsScrollAnimation;
      const direction = Number(element.dataset.vsScrollDirection) || -1;
      element.dataset.vsScrollAnimation = "visible";

      try {
        reveal(
          element,
          type,
          Number(element.dataset.vsScrollDelay) || 0,
          direction
        );
      } catch (error) {
        delete element.dataset.vsScrollAnimation;
        delete element.dataset.vsScrollDelay;
        delete element.dataset.vsScrollDirection;
        console.error("Could not start a scroll reveal animation:", error);
      }
    }
  }, {
    rootMargin: "0px 0px -48px 0px",
    threshold: 0.04
  });

  function observe(root = document) {
    if (motionStopped || motionPreference.matches) return;

    const groups = new Map();
    for (const element of discover(root)) {
      if (animated.has(element)) continue;
      animated.add(element);
      const type = animationType(element);
      const parent = element.parentElement || document.body;
      let types = groups.get(parent);
      if (!types) {
        types = new Map();
        groups.set(parent, types);
      }
      if (!types.has(type)) types.set(type, []);
      types.get(type).push(element);
    }

    for (const [types, groupedElements] of groups) {
      for (const [type, elements] of groupedElements) {
        elements.forEach((element, index) => {
          element.dataset.vsScrollAnimation = type;
          element.dataset.vsScrollDelay = String(Math.min(index, 5) * 65);
          element.dataset.vsScrollDirection = String(nextDirection);
          nextDirection *= -1;
          observer.observe(element);
        });
      }
    }

    for (const image of root.querySelectorAll
      ? root.querySelectorAll("img")
      : []) {
      if (canParallax(image)) parallaxImages.add(image);
    }
    if (root instanceof HTMLImageElement && canParallax(root)) {
      parallaxImages.add(root);
    }
    scheduleParallax();
  }

  function updateParallax() {
    parallaxFrame = 0;
    const viewportHeight = window.innerHeight;
    for (const image of parallaxImages) {
      if (!image.isConnected) {
        parallaxImages.delete(image);
        continue;
      }

      const rect = image.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= viewportHeight) {
        image.style.translate = "";
        continue;
      }

      const distanceFromCenter =
        (viewportHeight / 2 - (rect.top + rect.height / 2)) / viewportHeight;
      const offset = Math.max(-6, Math.min(6, distanceFromCenter * 12));
      image.style.translate = `0px ${offset.toFixed(2)}px`;
    }
  }

  function scheduleParallax() {
    if (!parallaxFrame && parallaxImages.size) {
      parallaxFrame = window.requestAnimationFrame(updateParallax);
    }
  }

  function stopMotion() {
    if (motionStopped) return;
    motionStopped = true;
    observer.disconnect();
    for (const animation of activeAnimations) animation.cancel();
    activeAnimations.clear();
    for (const image of parallaxImages) image.style.translate = "";
    parallaxImages.clear();
    if (parallaxFrame) window.cancelAnimationFrame(parallaxFrame);
    parallaxFrame = 0;
    window.removeEventListener("scroll", scheduleParallax);
    window.removeEventListener("resize", scheduleParallax);
  }

  observe();
  window.addEventListener("scroll", scheduleParallax, { passive: true });
  window.addEventListener("resize", scheduleParallax, { passive: true });
  const handleMotionPreferenceChange = (event) => {
    if (event.matches) stopMotion();
  };
  if (motionPreference.addEventListener) {
    motionPreference.addEventListener("change", handleMotionPreferenceChange);
  } else {
    motionPreference.addListener(handleMotionPreferenceChange);
  }

  const additionsObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) observe(node);
      }
    }
  });
  if (document.body) {
    additionsObserver.observe(document.body, {
      childList: true,
      subtree: true
    });
  }
})();
