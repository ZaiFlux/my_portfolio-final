// ==========================================
// ABOUT SECTION - SMOOTH SCROLL WITHIN CONTAINER
// ==========================================

document.addEventListener("DOMContentLoaded", function () {
  // Small circular custom cursor that appears when the pointer enters the portfolio.
  const customCursor = document.querySelector(".custom-cursor");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const cursorReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (customCursor && finePointer.matches) {
    document.documentElement.classList.add("has-custom-cursor");

    let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
    let positioned = false;
    let frameId = null;

    // Root zoom (used to render the 80%-scale layout at 100% browser zoom)
    // scales fixed-position coordinates too, so convert pointer coords to zoomed space.
    const getRootZoom = () => parseFloat(getComputedStyle(document.documentElement).zoom) || 1;

    function renderCursor() {
      currentX += (targetX - currentX) * 0.25;
      currentY += (targetY - currentY) * 0.25;
      customCursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        frameId = requestAnimationFrame(renderCursor);
      } else {
        frameId = null;
      }
    }

    document.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rootZoom = getRootZoom();
      targetX = event.clientX / rootZoom;
      targetY = event.clientY / rootZoom;
      if (!positioned) {
        currentX = targetX;
        currentY = targetY;
        positioned = true;
      }
      customCursor.classList.add("is-visible");
      if (cursorReducedMotion.matches) {
        currentX = targetX;
        currentY = targetY;
        customCursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      } else if (frameId === null) {
        frameId = requestAnimationFrame(renderCursor);
      }
    }, { passive: true });

    document.addEventListener("pointerover", (event) => {
      const interactive = event.target instanceof Element && event.target.closest(
        "a, button, input, textarea, label, .certificate-card, .contact-circle-frame"
      );
      customCursor.classList.toggle("is-active", Boolean(interactive));
    }, { passive: true });

    document.documentElement.addEventListener("pointerleave", () => {
      customCursor.classList.remove("is-visible", "is-active");
      positioned = false;
    });

    window.addEventListener("blur", () => {
      customCursor.classList.remove("is-visible", "is-active");
    });
  }

  // Replace the left side with the manga crop as the pointer moves toward center.
  const contactPortraitFrame = document.querySelector(".contact-circle-frame");
  const contactPortrait = contactPortraitFrame?.querySelector(".contact-portrait");
  const contactManga = contactPortraitFrame?.querySelector(".contact-manga-reveal img");

  if (contactPortraitFrame && contactPortrait && contactManga) {
    function setContactSplit(progress) {
      const leftHalfClearance = progress * (487 / 960) * 100;
      contactPortrait.style.clipPath = `inset(0 0 0 ${leftHalfClearance}%)`;
      contactManga.style.clipPath = `inset(0 ${(1 - progress) * 100}% 0 0)`;
    }

    let revealArmed = false;

    function pointerRatio(event) {
      const bounds = contactPortraitFrame.getBoundingClientRect();
      return (event.clientX - bounds.left) / bounds.width;
    }

    function overOrbit(event) {
      return event.target instanceof Element && event.target.closest(".contact-circle-orbit");
    }

    // Arm the reveal only when the pointer enters from the left edge / left half.
    contactPortraitFrame.addEventListener("pointerenter", (event) => {
      const x = pointerRatio(event);
      revealArmed = event.pointerType !== "touch" && !overOrbit(event) && x <= 0.5;
      if (revealArmed) setContactSplit(Math.max(0, Math.min(1, x / 0.5)));
    });

    // Slide from the left edge toward the middle to reveal; right-side entry does nothing.
    contactPortraitFrame.addEventListener("pointermove", (event) => {
      if (!revealArmed || event.pointerType === "touch" || overOrbit(event)) return;
      const progress = Math.max(0, Math.min(1, pointerRatio(event) / 0.5));
      setContactSplit(progress);
    });

    contactPortraitFrame.addEventListener("pointerleave", () => {
      revealArmed = false;
      setContactSplit(0);
    });
    contactPortraitFrame.addEventListener("focus", () => setContactSplit(1));
    contactPortraitFrame.addEventListener("blur", () => setContactSplit(0));
  }

  // Replay the entrance whenever About re-enters the middle of the viewport.
  const aboutSection = document.querySelector("#about");
  const aboutReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (aboutSection) {
    let aboutFramePending = false;

    function updateAboutEntrance() {
      aboutFramePending = false;
      const bounds = aboutSection.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const inView = bounds.top < viewportHeight * 0.7 &&
                     bounds.bottom > viewportHeight * 0.3;

      aboutSection.classList.toggle("about-sides-in", inView && !aboutReducedMotion.matches);
    }

    function scheduleAboutEntrance() {
      if (!aboutFramePending) {
        aboutFramePending = true;
        window.requestAnimationFrame(updateAboutEntrance);
      }
    }

    window.addEventListener("scroll", scheduleAboutEntrance, { passive: true });
    window.addEventListener("resize", scheduleAboutEntrance);
    window.addEventListener("pageshow", scheduleAboutEntrance);
    aboutReducedMotion.addEventListener?.("change", scheduleAboutEntrance);
    updateAboutEntrance();
  }

  // Get all about navigation links
  const aboutNavLinks = document.querySelectorAll(".about-nav a");
  const aboutContent = document.querySelector(".about-content");

  if (aboutNavLinks.length && aboutContent) {
    aboutNavLinks.forEach((link) => {
      link.addEventListener("click", function (e) {
        e.preventDefault();

        const targetId = this.getAttribute("href").substring(1);
        const targetSection = document.getElementById(targetId);

        if (targetSection) {
          let targetOffset = targetSection.offsetTop;

          if (targetId === "about-intro") {
            targetOffset = 0;
          } else {
            targetOffset = targetOffset - 20;
          }

          aboutContent.scrollTo({
            top: targetOffset,
            behavior: "smooth",
          });
        }
      });
    });
  }

  // ==========================================
  // CERTIFICATES SECTION - FILTERING
  // ==========================================

  // Get all elements
  const categories = document.querySelectorAll(".certificate-categories li");
  const allCards = document.querySelectorAll(".certificate-card");
  const emptyState = document.querySelector(".empty-certificates");
  const title = document.getElementById("certificate-title");

  // Function to filter certificates
  function filterCertificates(category) {
    let visibleCount = 0;

    // If 'all' is selected, show all cards
    if (category === "all") {
      allCards.forEach((card) => {
        card.style.display = "flex";
        visibleCount++;
      });
      if (emptyState) emptyState.style.display = "none";
      if (title) title.textContent = "All Certifications";
    } else {
      // Otherwise filter by category
      allCards.forEach((card) => {
        const cardCategory = card.getAttribute("data-category");
        if (cardCategory === category) {
          card.style.display = "flex";
          visibleCount++;
        } else {
          card.style.display = "none";
        }
      });

      // Update title with category name
      if (title) {
        const categoryMap = {
          aws: "AWS Certifications",
          terraform: "Terraform Certifications",
          linux: "Linux Certifications",
          kubernetes: "Kubernetes Certifications",
          security: "Security Certifications",
          cloud: "Cloud Certifications",
          devops: "DevOps Certifications",
        };
        title.textContent =
          categoryMap[category] ||
          category.charAt(0).toUpperCase() +
            category.slice(1) +
            " Certifications";
      }

      // Show/hide empty state
      if (emptyState) {
        if (visibleCount === 0) {
          emptyState.style.display = "flex";
        } else {
          emptyState.style.display = "none";
        }
      }
    }

    // Update category counts
    updateCounts();
  }

  // Function to update counts
  function updateCounts() {
    categories.forEach((category) => {
      const categoryType = category.getAttribute("data-category");
      const countSpan = category.querySelector(".count");

      if (categoryType === "all") {
        // Count all certificates
        const total = document.querySelectorAll(".certificate-card").length;
        if (countSpan) countSpan.textContent = total;
      } else {
        // Count only matching category
        const count = document.querySelectorAll(
          `.certificate-card[data-category="${categoryType}"]`,
        ).length;
        if (countSpan) countSpan.textContent = count;
      }
    });
  }

  // Add click event to each category
  categories.forEach((category) => {
    category.addEventListener("click", function () {
      // Remove active class from all
      categories.forEach((item) => item.classList.remove("active"));

      // Add active class to clicked
      this.classList.add("active");

      // Get category from data attribute
      const categoryType = this.getAttribute("data-category");

      // Filter certificates
      filterCertificates(categoryType);
    });
  });

  // Initialize - show all certificates
  filterCertificates("all");

  // Send contact form messages to Gmail via FormSubmit without leaving the page.
  const contactForm = document.querySelector(".contact-box form");
  if (contactForm) {
    const formStatus = contactForm.querySelector(".form-status");
    const sendButton = contactForm.querySelector(".send-btn");

    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (sendButton) sendButton.disabled = true;
      if (formStatus) formStatus.textContent = "Sending...";

      try {
        const response = await fetch(contactForm.action, {
          method: "POST",
          body: new FormData(contactForm),
          headers: { Accept: "application/json" },
        });

        if (response.ok) {
          contactForm.reset();
          if (formStatus) formStatus.textContent = "Message sent! Thank you for reaching out.";
        } else {
          if (formStatus) formStatus.textContent = "Could not send. Please email rodhelcondicion@gmail.com directly.";
        }
      } catch {
        if (formStatus) formStatus.textContent = "Could not send. Please email rodhelcondicion@gmail.com directly.";
      } finally {
        if (sendButton) sendButton.disabled = false;
      }
    });
  }
});

// Make filterCertificates globally accessible for onclick attributes
function filterCertificates(category) {
  // This will be replaced by the DOMContentLoaded version
  // But we keep it for compatibility with onclick attributes
  const allCards = document.querySelectorAll(".certificate-card");
  const emptyState = document.querySelector(".empty-certificates");
  const title = document.getElementById("certificate-title");

  if (category === "all") {
    allCards.forEach((card) => {
      card.style.display = "flex";
    });
    if (emptyState) emptyState.style.display = "none";
    if (title) title.textContent = "All Certifications";
  } else {
    let visibleCount = 0;
    allCards.forEach((card) => {
      const cardCategory = card.getAttribute("data-category");
      if (cardCategory === category) {
        card.style.display = "flex";
        visibleCount++;
      } else {
        card.style.display = "none";
      }
    });

    const categoryMap = {
      aws: "AWS Certifications",
      terraform: "Terraform Certifications",
      linux: "Linux Certifications",
      kubernetes: "Kubernetes Certifications",
      security: "Security Certifications",
      programming: "Programming Certifications",
    };
    if (title)
      title.textContent =
        categoryMap[category] ||
        category.charAt(0).toUpperCase() +
          category.slice(1) +
          " Certifications";

    if (emptyState) {
      emptyState.style.display = visibleCount === 0 ? "flex" : "none";
    }
  }

  // Update active state
  document.querySelectorAll(".certificate-categories li").forEach((item) => {
    item.classList.remove("active");
    if (item.getAttribute("data-category") === category) {
      item.classList.add("active");
    }
  });
}
