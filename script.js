const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const header = document.querySelector("#siteHeader");
const progress = document.querySelector("#scrollProgress");
const backToTop = document.querySelector("#backToTop");
const menuToggle = document.querySelector("#menuToggle");
const navLinks = document.querySelector("#primaryNav");
const navItems = [...document.querySelectorAll(".nav-links a")];
const pageIntro = document.querySelector(".page-intro");
const sections = navItems
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const scrollLinkedItems = [
  ...document.querySelectorAll("[data-scroll-x], [data-scroll-y], [data-scroll-r], [data-scroll-ry], [data-scroll-scale]"),
];
const scrollCards = [...document.querySelectorAll("[data-scroll-card]")];
const scrollTimelines = [...document.querySelectorAll("[data-timeline]")];

const clamp = (value, min = 0, max = 1) => Math.min(Math.max(value, min), max);

function initDemoPurposeModal() {
  const modal = document.querySelector("[data-demo-popup]");
  if (!modal) return;

  const card = modal.querySelector("[data-popup-card]");
  const slides = [...modal.querySelectorAll("[data-popup-slide]")];
  const dots = [...modal.querySelectorAll("[data-popup-dot]")];
  const count = modal.querySelector("[data-popup-count]");
  const focusableSelector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])",
  ].join(",");

  let currentSlide = 0;
  let isOpen = true;
  const lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  document.body.classList.add("popup-lock");
  modal.removeAttribute("hidden");
  modal.classList.add("is-open");
  card?.setAttribute("tabindex", "-1");

  function getActiveControls() {
    return [...modal.querySelectorAll(focusableSelector)].filter((element) => {
      const hiddenSlide = element.closest("[aria-hidden='true']");
      return !hiddenSlide && !element.hasAttribute("disabled");
    });
  }

  function focusActiveSlide() {
    if (!isOpen) return;

    const activeSlide = slides[currentSlide];
    const preferredControl =
      activeSlide?.querySelector("[data-popup-close]") ||
      activeSlide?.querySelector(".premium-contact-buttons a") ||
      activeSlide?.querySelector("[data-popup-next]") ||
      activeSlide?.querySelector("[data-popup-prev]");
    const fallback = getActiveControls()[0] || card || modal;

    window.setTimeout(() => {
      if (!isOpen) return;
      (preferredControl || fallback)?.focus({ preventScroll: true });
    }, prefersReducedMotion ? 10 : 160);
  }

  function setSlide(nextSlide) {
    const targetSlide = clamp(nextSlide, 0, slides.length - 1);
    currentSlide = targetSlide;

    slides.forEach((slide, index) => {
      const isActive = index === currentSlide;
      slide.classList.toggle("is-active", isActive);
      slide.dataset.position = isActive ? "active" : index < currentSlide ? "before" : "after";
      slide.setAttribute("aria-hidden", String(!isActive));

      slide.querySelectorAll("a, button").forEach((control) => {
        if (isActive) {
          control.removeAttribute("tabindex");
        } else {
          control.setAttribute("tabindex", "-1");
        }
      });
    });

    dots.forEach((dot, index) => {
      dot.classList.toggle("active", index === currentSlide);
    });

    if (count) {
      count.textContent = `${String(currentSlide + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    }

    focusActiveSlide();
  }

  function closeModal() {
    if (!isOpen || currentSlide !== slides.length - 1) return;

    isOpen = false;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("popup-lock");

    window.setTimeout(() => {
      modal.hidden = true;
      lastFocused?.focus?.({ preventScroll: true });
    }, prefersReducedMotion ? 10 : 430);

    document.removeEventListener("keydown", trapModalFocus);
    document.removeEventListener("focusin", keepFocusInsideModal);
  }

  function trapModalFocus(event) {
    if (!isOpen) return;

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.key !== "Tab") return;

    const controls = getActiveControls();
    if (!controls.length) {
      event.preventDefault();
      card?.focus({ preventScroll: true });
      return;
    }

    const firstControl = controls[0];
    const lastControl = controls[controls.length - 1];

    if (event.shiftKey && document.activeElement === firstControl) {
      event.preventDefault();
      lastControl.focus({ preventScroll: true });
    } else if (!event.shiftKey && document.activeElement === lastControl) {
      event.preventDefault();
      firstControl.focus({ preventScroll: true });
    }
  }

  function keepFocusInsideModal(event) {
    if (!isOpen || modal.contains(event.target)) return;
    focusActiveSlide();
  }

  modal.addEventListener("click", (event) => {
    const nextButton = event.target.closest("[data-popup-next]");
    const prevButton = event.target.closest("[data-popup-prev]");
    const closeButton = event.target.closest("[data-popup-close]");

    if (nextButton) {
      setSlide(currentSlide + 1);
      return;
    }

    if (prevButton) {
      setSlide(currentSlide - 1);
      return;
    }

    if (closeButton) {
      closeModal();
    }
  });

  const allowPointerTilt = window.matchMedia("(pointer: fine)").matches && window.innerWidth > 720;

  if (card && !prefersReducedMotion && allowPointerTilt) {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      card.style.setProperty("--popup-tilt-x", `${(-y * 4).toFixed(2)}deg`);
      card.style.setProperty("--popup-tilt-y", `${(x * 4).toFixed(2)}deg`);
      card.style.setProperty("--popup-shift-x", `${(x * 10).toFixed(1)}px`);
      card.style.setProperty("--popup-shift-y", `${(y * 10).toFixed(1)}px`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--popup-tilt-x", "0deg");
      card.style.setProperty("--popup-tilt-y", "0deg");
      card.style.setProperty("--popup-shift-x", "0px");
      card.style.setProperty("--popup-shift-y", "0px");
    });
  }

  document.addEventListener("keydown", trapModalFocus);
  document.addEventListener("focusin", keepFocusInsideModal);
  setSlide(0);
}

initDemoPurposeModal();

window.setTimeout(() => {
  pageIntro?.classList.add("done");
}, prefersReducedMotion ? 80 : 1550);

function getScrubProgress(element) {
  const rect = element.getBoundingClientRect();
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const progress = clamp((viewportHeight - rect.top) / (viewportHeight + rect.height));
  return {
    progress,
    signed: progress * 2 - 1,
  };
}

function updateChrome() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progressValue = maxScroll > 0 ? (scrollTop / maxScroll) * 100 : 0;

  header.classList.toggle("scrolled", scrollTop > 18);
  backToTop.classList.toggle("show", scrollTop > 620);
  progress.style.width = `${progressValue}%`;
}

function setActiveNav() {
  let currentId = sections[0]?.id;
  const activationLine = Math.min(window.innerHeight * 0.35, 260);

  sections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    if (rect.top <= activationLine) {
      currentId = section.id;
    }
  });

  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    currentId = "contact";
  }

  navItems.forEach((link) => {
    link.classList.toggle("active", link.getAttribute("href") === `#${currentId}`);
  });
}

function updateScrollLinked() {
  if (prefersReducedMotion) return;

  scrollLinkedItems.forEach((item) => {
    const { signed } = getScrubProgress(item);
    const x = Number(item.dataset.scrollX || 0);
    const y = Number(item.dataset.scrollY || 0);
    const rotation = Number(item.dataset.scrollR || 0);
    const rotationY = Number(item.dataset.scrollRy || 0);
    const scale = Number(item.dataset.scrollScale || 0);

    item.style.setProperty("--scroll-x", `${(signed * x).toFixed(2)}px`);
    item.style.setProperty("--scroll-y", `${(signed * y).toFixed(2)}px`);
    item.style.setProperty("--scroll-r", `${(signed * rotation).toFixed(2)}deg`);
    item.style.setProperty("--scroll-ry", `${(signed * rotationY).toFixed(2)}deg`);
    item.style.setProperty("--scroll-scale", (1 + signed * scale).toFixed(4));
  });

  scrollCards.forEach((card) => {
    const { signed } = getScrubProgress(card);
    const strength = Number(card.dataset.scrollCard || 12);
    card.style.setProperty("--card-scroll-y", `${(signed * strength).toFixed(2)}px`);
  });

  scrollTimelines.forEach((timeline) => {
    const rect = timeline.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const progress = clamp((viewportHeight * 0.72 - rect.top) / Math.max(rect.height, 1));
    timeline.style.setProperty("--timeline-progress", progress.toFixed(4));
  });
}

let scrollFrame = 0;

function scheduleScrollLinked() {
  if (scrollFrame || prefersReducedMotion) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateScrollLinked();
    updateParallax();
  });
}

window.addEventListener("scroll", () => {
  updateChrome();
  setActiveNav();
  scheduleScrollLinked();
}, { passive: true });

updateChrome();
setActiveNav();
updateScrollLinked();

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuToggle.classList.toggle("open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
});

navItems.forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuToggle.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
  });
});

backToTop.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
});

const revealItems = [...document.querySelectorAll(".reveal")];
const counterItems = [...document.querySelectorAll("[data-counter]")];
const animatedCounters = new WeakSet();

function animateCounter(counter) {
  if (animatedCounters.has(counter)) return;
  animatedCounters.add(counter);

  const target = Number(counter.dataset.target || 0);
  const duration = prefersReducedMotion ? 1 : 1400;
  const start = performance.now();

  function tick(now) {
    const progressValue = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progressValue, 3);
    const value = Math.round(target * eased);
    counter.textContent = value.toLocaleString("en-IN");

    if (progressValue < 1) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
  );

  revealItems.forEach((item) => revealObserver.observe(item));

  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) animateCounter(entry.target);
      });
    },
    { threshold: 0.45 },
  );

  counterItems.forEach((counter) => counterObserver.observe(counter));
} else {
  revealItems.forEach((item) => item.classList.add("visible"));
  counterItems.forEach(animateCounter);
}

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const group = chip.closest(".segmented-control");
    group.querySelectorAll(".chip").forEach((item) => item.classList.remove("active"));
    chip.classList.add("active");
  });
});

document.querySelectorAll("form").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
  });
});

document.querySelector("#propertySearch")?.addEventListener("submit", () => {
  document.querySelector("#properties")?.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
  });
});

const contactForm = document.querySelector("#contactForm");
const formSuccess = document.querySelector("#formSuccess");

contactForm?.addEventListener("submit", () => {
  if (!contactForm.checkValidity()) {
    contactForm.reportValidity();
    return;
  }

  formSuccess.classList.add("show");
  contactForm.reset();
  setTimeout(() => formSuccess.classList.remove("show"), 6000);
});

function setupTilt(card) {
  card.addEventListener("pointermove", (event) => {
    if (prefersReducedMotion) return;

    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const midX = rect.width / 2;
    const midY = rect.height / 2;
    const rotateY = ((x - midX) / midX) * 5;
    const rotateX = ((midY - y) / midY) * 5;

    card.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
    card.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
  });

  card.addEventListener("pointerleave", () => {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  });
}

document.querySelectorAll("[data-tilt]").forEach(setupTilt);

document.querySelectorAll(".magnetic").forEach((button) => {
  button.addEventListener("pointermove", (event) => {
    if (prefersReducedMotion) return;

    const rect = button.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;

    button.style.setProperty("--button-x", `${(x * 0.12).toFixed(1)}px`);
    button.style.setProperty("--button-y", `${(y * 0.12).toFixed(1)}px`);
  });

  button.addEventListener("pointerleave", () => {
    button.style.setProperty("--button-x", "0px");
    button.style.setProperty("--button-y", "0px");
  });
});

const parallaxItems = [...document.querySelectorAll("[data-parallax]")];

function updateParallax() {
  if (prefersReducedMotion) return;

  parallaxItems.forEach((item) => {
    const speed = Number(item.dataset.parallax || 0.04);
    const rect = item.getBoundingClientRect();
    const offset = (window.innerHeight / 2 - rect.top - rect.height / 2) * speed;
    item.style.translate = `0 ${offset.toFixed(1)}px`;
  });
}

window.addEventListener("scroll", updateParallax, { passive: true });
window.addEventListener("resize", () => {
  updateScrollLinked();
  updateParallax();
});
updateParallax();
updateScrollLinked();

const testimonialCards = [...document.querySelectorAll(".testimonial-card")];
const testimonialDots = [...document.querySelectorAll(".dot")];
let testimonialIndex = 0;
let testimonialTimer;

function showTestimonial(index) {
  testimonialIndex = (index + testimonialCards.length) % testimonialCards.length;

  testimonialCards.forEach((card, cardIndex) => {
    card.classList.toggle("active", cardIndex === testimonialIndex);
  });

  testimonialDots.forEach((dot, dotIndex) => {
    dot.classList.toggle("active", dotIndex === testimonialIndex);
  });
}

function startTestimonials() {
  if (prefersReducedMotion || testimonialCards.length < 2) return;
  testimonialTimer = window.setInterval(() => {
    showTestimonial(testimonialIndex + 1);
  }, 5200);
}

testimonialDots.forEach((dot, index) => {
  dot.addEventListener("click", () => {
    window.clearInterval(testimonialTimer);
    showTestimonial(index);
    startTestimonials();
  });
});

startTestimonials();
