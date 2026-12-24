// Slowly move the empty project cards around the portrait frame.
document.addEventListener("DOMContentLoaded", () => {
  const stage = document.querySelector(".project-orbit-stage");
  if (!stage) return;

  const cards = [...stage.querySelectorAll(".project-orbit-card")].filter((card) => !card.hidden);
  const preview = document.querySelector(".project-preview");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let angle = 0;
  let previousTime = null;
  let frame = null;
  let width = 0;
  let height = 0;

  function measure() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    draw();
  }

  function draw() {
    cards.forEach((card, index) => {
      const position = angle + index * Math.PI * 2 / cards.length;
      const depth = Math.cos(position);
      const x = Math.sin(position) * width * .36;
      const y = depth * height * .22;
      const scale = .82 + depth * .18;
      const tilt = -Math.sin(position) * 24;
      card.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) perspective(700px) rotateY(var(--card-tilt, ${tilt}deg)) scale(${scale})`;
      card.style.zIndex = depth > 0 ? "5" : "1";
    });
  }

  function tick(time) {
    if (previousTime !== null) angle += Math.min(time - previousTime, 50) * Math.PI * 2 / 60000;
    previousTime = time;
    draw();
    frame = window.requestAnimationFrame(tick);
  }

  function updateMotion() {
    if (frame !== null) window.cancelAnimationFrame(frame);
    frame = null;
    previousTime = null;
    const focusedCard = cards.some((card) => card.matches(":focus-visible"));
    if (!reducedMotion.matches && !document.hidden && !focusedCard && !preview?.open) {
      frame = window.requestAnimationFrame(tick);
    } else {
      draw();
    }
  }

  if (preview) {
    cards.forEach((card) => {
      card.addEventListener("click", () => {
        const content = preview.querySelector(".project-preview-content");
        const templateId = card.dataset.projectTemplate;
        const template = templateId ? document.getElementById(templateId) : null;
        content.replaceChildren();
        preview.removeAttribute("aria-labelledby");
        if (template instanceof HTMLTemplateElement) {
          content.append(template.content.cloneNode(true));
          const title = content.querySelector("h2[id]");
          if (title) preview.setAttribute("aria-labelledby", title.id);
        }
        preview.scrollTop = 0;
        preview.setAttribute("aria-label", card.getAttribute("aria-label") || "Project preview");
        preview.showModal();
        document.body.classList.add("project-preview-open");
        updateMotion();
      });
    });

    preview.addEventListener("click", (event) => {
      if (event.target !== preview) return;
      const bounds = preview.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) {
        preview.close();
      }
    });

    preview.addEventListener("close", () => {
      document.body.classList.remove("project-preview-open");
      updateMotion();
    });
  }

  cards.forEach((card) => {
    card.addEventListener("focusin", updateMotion);
    card.addEventListener("focusout", () => queueMicrotask(updateMotion));
  });

  if ("ResizeObserver" in window) {
    new ResizeObserver(measure).observe(stage);
  } else {
    window.addEventListener("resize", measure);
  }
  reducedMotion.addEventListener?.("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  measure();
  updateMotion();
});
