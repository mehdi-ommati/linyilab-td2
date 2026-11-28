(() => {
  const videos = [...document.querySelectorAll(".scene-video")];
  const scenes = [...document.querySelectorAll(".cinematic-scene")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ticking = false;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

  function updateCinematic() {
    ticking = false;
    if (reducedMotion) return;
    
    const vh = window.innerHeight || 1;
    
    scenes.forEach((scene, index) => {
      const video = videos[index];
      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
      
      // CRITICAL FIX 1: Force mute and inline playback for Safari/Chrome compatibility
      video.muted = true;
      video.playsInline = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');

      const rect = scene.getBoundingClientRect();
      const travel = Math.max(1, scene.offsetHeight - vh);
      const progress = clamp(-rect.top / travel, 0, 1);
      const target = progress * video.duration;
      
      // CRITICAL FIX 2: Only seek if we have enough buffered data (readyState 3 = HAVE_FUTURE_DATA)
      if (video.readyState >= 3) {
        const diff = target - video.currentTime;
        // CRITICAL FIX 3: Linear Interpolation (Lerp) for smooth gliding instead of choppy jumps
        if (Math.abs(diff) > 0.05) {
          try {
            video.currentTime += diff * 0.15; // 0.15 is the smoothing factor (lower = smoother but more delayed)
          } catch (_) {}
        }
      }
      
      // Smart preloading: only load heavily when the scene is near the viewport
      if (progress > 0.05 || rect.top < vh * 1.5) {
        video.preload = "auto";
      } else {
        video.preload = "metadata";
      }
    });
  }

  function requestUpdate() {
    if (!ticking) { 
      ticking = true; 
      requestAnimationFrame(updateCinematic); 
    }
  }

  videos.forEach(v => {
    v.pause();
    v.muted = true; // Ensure muted on load
    v.addEventListener("loadedmetadata", requestUpdate);
    v.addEventListener("canplay", requestUpdate); // New: triggers when enough data is ready
  });

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  window.addEventListener("load", requestUpdate);
  
  // Initial call
  requestUpdate();

  // --- LANGUAGE SWITCHING (Unchanged, works perfectly) ---
  let language = "en";
  const langButton = document.getElementById("languageToggle");
  function setLanguage(next) {
    language = next;
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
    document.querySelectorAll("[data-en][data-zh]").forEach(el => {
      el.innerHTML = el.dataset[next];
    });
    langButton.textContent = next === "en" ? "中文" : "EN";
    langButton.setAttribute("aria-label", next === "en" ? "Switch to Chinese" : "Switch to English");
  }
  if (langButton) {
    langButton.addEventListener("click", () => setLanguage(language === "en" ? "zh" : "en"));
  }

  // --- MOBILE MENU (Unchanged) ---
  const menuButton = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  if (menuButton && mobileNav) {
    menuButton.addEventListener("click", () => {
      const open = mobileNav.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", String(open));
    });
    mobileNav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
      mobileNav.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    }));
  }

  // --- CONTACT FORM (Unchanged) ---
  const form = document.getElementById("inquiryForm");
  const status = document.getElementById("formStatus");
  if (form && status) {
    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const subject = encodeURIComponent(`[Laboratory inquiry] ${data.get("type")}`);
      const body = encodeURIComponent(
        `Name: ${data.get("name")}\nEmail: ${data.get("email")}\nInstitution: ${data.get("institution") || "Not provided"}\nInquiry type: ${data.get("type")}\n\nMessage:\n${data.get("message")}`
      );
      status.textContent = language === "en"
        ? "Opening your email application. Please review and send the message there."
        : "正在打开您的邮件应用，请检查邮件内容并手动发送。";
      window.location.href = `mailto:mehdi_ommati@lyu.edu.cn?subject=${subject}&body=${body}`;
    });
  }
  
  document.getElementById("year").textContent = new Date().getFullYear();
})();