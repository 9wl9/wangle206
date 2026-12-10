/* 学号：24002120206 姓名：王乐 —— 首页灵感轮播脚本 日期：2026-12-02 */
(() => {
  const wangCarousel = document.querySelector("#wang-hero-carousel");
  if (!wangCarousel) return;

  const wangImage = wangCarousel.querySelector("[data-carousel-image]");
  const wangLabel = wangCarousel.querySelector("[data-carousel-label]");
  const wangDots = [...wangCarousel.querySelectorAll("[data-carousel-dot]")];
  const wangSlides = [
    { src: "images/photo-1018.jpg", alt: "阳光下的山林与湖泊，为设计提供自然配色灵感", label: "本周灵感 · 自然与留白" },
    { src: "images/photo-1015.jpg", alt: "山间步道与森林景色，适合户外活动视觉灵感", label: "户外企划 · 山野漫游" },
    { src: "images/photo-1016.jpg", alt: "湖面与远山构成宁静的社交媒体配色灵感", label: "慢生活 · 湖畔日记" },
  ];
  const wangReducedMotion = () => document.documentElement.dataset.wangReducedMotion === "true";
  let wangActiveSlide = 0;
  let wangAutoplayPaused = wangReducedMotion();
  let wangTimer;

  const wangShowSlide = (index) => {
    wangActiveSlide = (index + wangSlides.length) % wangSlides.length;
    const wangSlide = wangSlides[wangActiveSlide];
    const wangDisplay = () => {
      wangImage.src = wangSlide.src;
      wangImage.alt = wangSlide.alt;
      wangLabel.textContent = wangSlide.label;
      wangImage.style.opacity = "1";
    };
    if (wangReducedMotion()) {
      wangDisplay();
    } else {
      wangImage.style.opacity = "0.45";
      window.setTimeout(wangDisplay, 140);
    }
    wangDots.forEach((dot, dotIndex) => dot.setAttribute("aria-pressed", String(dotIndex === wangActiveSlide)));
  };
  const wangStopAutoplay = () => window.clearInterval(wangTimer);
  const wangStartAutoplay = () => {
    wangStopAutoplay();
    if (!wangAutoplayPaused && !document.hidden && !wangCarousel.matches(":hover") && !wangCarousel.contains(document.activeElement)) {
      wangTimer = window.setInterval(() => wangShowSlide(wangActiveSlide + 1), 5000);
    }
  };

  wangCarousel.querySelector("[data-carousel-prev]").addEventListener("click", () => { wangShowSlide(wangActiveSlide - 1); wangStartAutoplay(); });
  wangCarousel.querySelector("[data-carousel-next]").addEventListener("click", () => { wangShowSlide(wangActiveSlide + 1); wangStartAutoplay(); });
  wangDots.forEach((dot) => dot.addEventListener("click", () => { wangShowSlide(Number(dot.dataset.carouselDot)); wangStartAutoplay(); }));
  const wangAutoplayButton = wangCarousel.querySelector("[data-carousel-toggle]");
  const wangUpdateAutoplayButton = () => {
    wangAutoplayButton.setAttribute("aria-pressed", String(!wangAutoplayPaused));
    wangAutoplayButton.setAttribute("aria-label", wangAutoplayPaused ? "开启自动轮播" : "暂停自动轮播");
    wangAutoplayButton.textContent = wangAutoplayPaused ? "▶" : "Ⅱ";
  };
  wangAutoplayButton.addEventListener("click", () => {
    wangAutoplayPaused = !wangAutoplayPaused;
    wangUpdateAutoplayButton();
    wangStartAutoplay();
  });
  wangCarousel.addEventListener("mouseenter", wangStopAutoplay);
  wangCarousel.addEventListener("mouseleave", wangStartAutoplay);
  wangCarousel.addEventListener("focusin", wangStopAutoplay);
  wangCarousel.addEventListener("focusout", (event) => { if (!wangCarousel.contains(event.relatedTarget)) wangStartAutoplay(); });
  document.addEventListener("visibilitychange", () => document.hidden ? wangStopAutoplay() : wangStartAutoplay());
  window.addEventListener("wang-reduced-motion-change", () => {
    if (wangReducedMotion()) wangAutoplayPaused = true;
    wangUpdateAutoplayButton();
    wangStartAutoplay();
  });
  wangUpdateAutoplayButton();
  wangStartAutoplay();
})();
