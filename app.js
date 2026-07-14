(() => {
  const root = document.documentElement;
  const body = document.body;
  const sections = [...document.querySelectorAll("[data-screen]")];
  const progressLinks = [...document.querySelectorAll("[data-progress]")];
  const chapterLinks = [...document.querySelectorAll(".chapter-nav a")];
  const reveals = [...document.querySelectorAll("[data-reveal]")];
  const ringBackCanvas = document.querySelector(".orb-ring-back");
  const ringFrontCanvas = document.querySelector(".orb-ring-front");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const lerp = (start, end, amount) => start + (end - start) * amount;

  function setActiveSection(id) {
    body.dataset.section = id;
    progressLinks.forEach((link) => {
      if (link.dataset.progress === id) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
    chapterLinks.forEach((link) => {
      if (link.hash === `#${id}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(visible.target.dataset.screen);
    },
    { threshold: [0.35, 0.55, 0.75] }
  );
  sections.forEach((section) => sectionObserver.observe(section));

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -8%" }
  );
  reveals.forEach((element) => revealObserver.observe(element));

  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let raf = 0;
  let particleRaf = 0;
  const orbState = { x: window.innerWidth * 0.67, y: window.innerHeight * 0.49, scale: 1, alpha: 1 };
  const ringSystem = window.createOrbRingSystem?.({
    backCanvas: ringBackCanvas,
    frontCanvas: ringFrontCanvas
  });

  function getRingScene() {
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      centerX: orbState.x + pointerX,
      centerY: orbState.y + pointerY,
      scale: orbState.scale,
      alpha: orbState.alpha
    };
  }

  function particleSceneIsVisible() {
    return !document.hidden && window.scrollY < window.innerHeight * 2.05;
  }

  function particleTick(time) {
    particleRaf = 0;
    ringSystem?.render(time, getRingScene());
    if (particleSceneIsVisible() && !reduceMotion.matches) {
      particleRaf = requestAnimationFrame(particleTick);
    }
  }

  function syncParticleActivity() {
    if (!ringSystem) return;
    if (reduceMotion.matches) {
      cancelAnimationFrame(particleRaf);
      particleRaf = 0;
      if (particleSceneIsVisible()) ringSystem.render(performance.now(), getRingScene(), true);
      else ringSystem.clear();
      return;
    }
    if (particleSceneIsVisible()) {
      if (!particleRaf) particleRaf = requestAnimationFrame(particleTick);
    } else {
      cancelAnimationFrame(particleRaf);
      particleRaf = 0;
      ringSystem.clearPointer();
      ringSystem.clear();
    }
  }

  function scheduleOrbUpdate() {
    if (!raf) raf = requestAnimationFrame(updateOrb);
  }

  function updateOrb() {
    raf = 0;
    const viewport = Math.max(window.innerHeight, 1);
    const progress = clamp(window.scrollY / viewport, 0, 1);
    const fade = 1 - clamp((window.scrollY / viewport - 1.5) / 0.48, 0, 1);
    const mobile = window.innerWidth <= 720;

    const startX = mobile ? window.innerWidth * 0.55 : window.innerWidth * 0.67;
    const endX = startX;
    const startY = mobile ? window.innerHeight * 0.3 : window.innerHeight * 0.5;
    const endY = startY;
    const scale = mobile ? lerp(0.82, 0.72, progress) : lerp(1, 0.9, progress);

    pointerX = lerp(pointerX, pointerTargetX, 0.08);
    pointerY = lerp(pointerY, pointerTargetY, 0.08);

    orbState.x = lerp(startX, endX, progress);
    orbState.y = lerp(startY, endY, progress);
    orbState.scale = scale;
    orbState.alpha = fade;
    root.style.setProperty("--orb-x", `${orbState.x}px`);
    root.style.setProperty("--orb-y", `${orbState.y}px`);
    root.style.setProperty("--orb-scale", scale.toFixed(3));
    root.style.setProperty("--orb-alpha", fade.toFixed(3));
    root.style.setProperty("--pointer-x", `${pointerX.toFixed(2)}px`);
    root.style.setProperty("--pointer-y", `${pointerY.toFixed(2)}px`);

    if (reduceMotion.matches && particleSceneIsVisible()) {
      ringSystem?.render(performance.now(), getRingScene(), true);
    }

    const pointerIsSettling = Math.abs(pointerTargetX - pointerX) > 0.08 || Math.abs(pointerTargetY - pointerY) > 0.08;
    if (pointerIsSettling) scheduleOrbUpdate();
  }

  function handlePointer(event) {
    if (!finePointer.matches || reduceMotion.matches || window.scrollY > window.innerHeight * 1.8) {
      pointerTargetX = 0;
      pointerTargetY = 0;
      ringSystem?.clearPointer();
      scheduleOrbUpdate();
      return;
    }
    pointerTargetX = ((event.clientX / window.innerWidth) - 0.5) * 4;
    pointerTargetY = ((event.clientY / window.innerHeight) - 0.5) * 3;
    ringSystem?.pointerMove(event);
    scheduleOrbUpdate();
  }

  window.addEventListener("pointermove", handlePointer, { passive: true });
  window.addEventListener("pointerleave", () => {
    pointerTargetX = 0;
    pointerTargetY = 0;
    ringSystem?.clearPointer();
    scheduleOrbUpdate();
  });
  window.addEventListener("scroll", () => {
    if (window.scrollY > window.innerHeight * 1.8) ringSystem?.clearPointer();
    scheduleOrbUpdate();
    syncParticleActivity();
  }, { passive: true });
  window.addEventListener("resize", () => {
    ringSystem?.resize();
    scheduleOrbUpdate();
    syncParticleActivity();
  }, { passive: true });
  finePointer.addEventListener?.("change", () => ringSystem?.clearPointer());
  scheduleOrbUpdate();
  syncParticleActivity();

  function syncMotionPreference() {
    if (reduceMotion.matches) {
      ringSystem?.resetMotion();
      syncParticleActivity();
    } else {
      ringSystem?.resetMotion();
      syncParticleActivity();
    }
  }
  reduceMotion.addEventListener?.("change", syncMotionPreference);
  syncMotionPreference();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      ringSystem?.clearPointer();
    }
    syncParticleActivity();
  });

  const copyButton = document.querySelector("#copy-brief");
  const copyStatus = document.querySelector("#copy-status");
  const outreach = "你好，我想加入 KOSX AI Growth Partners。我的方向是____，目前擅长____，希望寻找____类型的合作。这里是我的作品/项目链接：____。";

  copyButton?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(outreach);
      copyStatus.textContent = "联系文案已复制，可以直接补充你的信息。";
      copyButton.textContent = "已复制";
      window.setTimeout(() => { copyButton.textContent = "复制联系文案"; }, 1800);
    } catch {
      copyStatus.textContent = "复制失败，请手动复制：" + outreach;
    }
  });

  window.addEventListener("beforeunload", () => {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(particleRaf);
    ringSystem?.destroy();
  });
  setActiveSection("signal");
})();
