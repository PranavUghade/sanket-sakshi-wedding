'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initCoverSection();
  initAudioControls();
  initTempleAndInvitationFlow();
  initCountdownSection();
  initEventsSection();
  initPhotosSection();
  initBlessingsSection();
  initClosingSection();
});

/* ==========================================================================
   AUDIO CONTROLS (BACKGROUND MUSIC + MUTE BUTTON)
   ========================================================================== */
const audioState = {
  el: null,
  toggleBtn: null,
  started: false
};

function initAudioControls() {
  audioState.el = document.getElementById('bg-music');
  audioState.toggleBtn = document.getElementById('audio-toggle');

  if (!audioState.el || !audioState.toggleBtn) return;

  audioState.el.volume = 0.65;

  audioState.toggleBtn.addEventListener('click', () => {
    if (!audioState.el) return;
    audioState.el.muted = !audioState.el.muted;
    syncAudioButtonUI();
  });
}

function startBackgroundMusic() {
  if (!audioState.el) return;

  audioState.toggleBtn.hidden = false;
  audioState.el.muted = false;

  const playPromise = audioState.el.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        audioState.started = true;
        syncAudioButtonUI();
      })
      .catch(() => {
        // Fallback if browser blocks playback unexpectedly
        audioState.el.muted = true;
        syncAudioButtonUI();
      });
  }
}

function syncAudioButtonUI() {
  if (!audioState.el || !audioState.toggleBtn) return;
  const isMuted = audioState.el.muted || audioState.el.paused;
  audioState.toggleBtn.classList.toggle('is-muted', isMuted);
  audioState.toggleBtn.setAttribute('aria-pressed', String(isMuted));
  audioState.toggleBtn.setAttribute(
    'aria-label',
    isMuted ? 'Unmute background music' : 'Mute background music'
  );
}

/* ==========================================================================
   SECTION 1: COVER PAGE OVERLAY & SPARKLE POWDER EFFECT
   ========================================================================== */
function initCoverSection() {
  const coverOverlay = document.getElementById('cover-overlay');
  const tapLogoBtn = document.getElementById('cover-tap-logo');
  const mainPage = document.getElementById('main-page');
  const canvas = document.getElementById('cover-sparkles');

  if (!coverOverlay || !tapLogoBtn || !mainPage) return;

  const stopSparkles = initSparkleCanvas(canvas);
  let hasEntered = false;

  tapLogoBtn.addEventListener('click', () => {
    if (hasEntered) return;
    hasEntered = true;

    startBackgroundMusic();
    activateTempleIntro();
    coverOverlay.classList.add('is-exiting');
    mainPage.setAttribute('aria-hidden', 'false');

    let finished = false;
    const finishExit = () => {
      if (finished) return;
      finished = true;
      coverOverlay.classList.add('is-hidden');
      coverOverlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('cover-active');
      stopSparkles();
      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.refresh();
      }
    };

    coverOverlay.addEventListener('transitionend', finishExit, { once: true });
    // Safety fallback in case transitionend is skipped (e.g., reduced motion)
    window.setTimeout(finishExit, 1050);
  });
}

function initSparkleCanvas(canvas) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return () => {};

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let active = true;

  const palette = [
    '255, 224, 138', // warm gold shimmer
    '246, 196, 83',  // rich gold powder
    '255, 245, 220', // soft ivory sparkle
    '212, 148, 86'   // antique bronze glitter
  ];

  const particles = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticle(isBurst) {
    const centerX = width * 0.5;
    const centerY = height * 0.42;

    if (isBurst) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 2.6;
      const radiusOffset = Math.random() * Math.min(width, height) * 0.24;
      return {
        x: centerX + Math.cos(angle) * radiusOffset,
        y: centerY + Math.sin(angle) * radiusOffset * 0.75,
        vx: Math.cos(angle) * speed * 0.65,
        vy: Math.sin(angle) * speed * 0.5 - 0.35,
        size: 1.2 + Math.random() * 2.6,
        alpha: 0.75 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.04 + Math.random() * 0.06,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0,
        maxLife: 110 + Math.random() * 90,
        isBurst: true
      };
    }

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: -0.18 - Math.random() * 0.42,
      size: 1 + Math.random() * 2.2,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.025 + Math.random() * 0.045,
      color: palette[Math.floor(Math.random() * palette.length)],
      life: 0,
      maxLife: Infinity,
      isBurst: false
    };
  }

  resize();

  const ambientCount = Math.min(65, Math.max(36, Math.floor((width * height) / 22000)));
  const burstCount = 75;

  for (let i = 0; i < burstCount; i += 1) {
    particles.push(createParticle(true));
  }
  for (let i = 0; i < ambientCount; i += 1) {
    particles.push(createParticle(false));
  }

  function drawStarGlow(p, currentAlpha) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.1, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color}, ${currentAlpha * 0.25})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${p.color}, ${currentAlpha})`;
    ctx.fill();
  }

  function tick() {
    if (!active) return;

    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.phase += p.twinkleSpeed;
      p.life += 1;

      if (p.isBurst) {
        p.vx *= 0.985;
        p.vy *= 0.985;
        const fadeOut = Math.max(0, 1 - p.life / p.maxLife);
        const twinkle = 0.65 + 0.35 * Math.sin(p.phase);
        drawStarGlow(p, p.alpha * fadeOut * twinkle);

        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
        }
      } else {
        if (p.y < -12) p.y = height + 12;
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(p.phase));
        drawStarGlow(p, p.alpha * twinkle);
      }
    }

    rafId = window.requestAnimationFrame(tick);
  }

  window.addEventListener('resize', resize);
  rafId = window.requestAnimationFrame(tick);

  return () => {
    active = false;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
    }
    window.removeEventListener('resize', resize);
  };
}

/* ==========================================================================
   SECTION 2 & 3: TEMPLE DOORWAY ZOOM -> FOOT IN TEMPLE -> INVITATION CARD
   ========================================================================== */
function activateTempleIntro() {
  const video = document.getElementById('temple-bg-video');
  const coupleNames = document.getElementById('temple-couple-names');

  if (video) {
    const playAttempt = video.play();
    if (playAttempt && typeof playAttempt.catch === 'function') {
      playAttempt.catch(() => {});
    }
  }

  if (coupleNames) {
    window.setTimeout(() => {
      window.requestAnimationFrame(() => {
        coupleNames.classList.add('is-revealed');
      });
    }, 240);
  }
}

function initTempleAndInvitationFlow() {
  const flow = document.getElementById('temple-invitation-flow');
  const stage = flow ? flow.querySelector('.temple-invitation-stage') : null;
  const templeSection = document.getElementById('temple-section');
  const coupleNames = document.getElementById('temple-couple-names');
  const templeWrapper = templeSection ? templeSection.querySelector('.temple-image-wrapper') : null;
  const templeImg = document.getElementById('temple-image');
  const invStack = document.getElementById('invitation-stack');
  const footLayer = document.getElementById('invitation-foot-layer');
  const footImg = document.getElementById('invitation-foot-image');
  const card = document.getElementById('invitation-card');

  if (
    !flow ||
    !stage ||
    !templeSection ||
    !coupleNames ||
    !templeWrapper ||
    !templeImg ||
    !invStack ||
    !footLayer ||
    !footImg ||
    !card
  ) {
    return;
  }
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const bgVideo = document.getElementById('temple-bg-video');

  const layoutMedia = () => {
    const vh = window.innerHeight;
    const templeH = templeWrapper.offsetHeight;
    if (templeH) {
      if (templeH > vh * 0.9) {
        templeWrapper.style.top = `${Math.round(vh * 0.08)}px`;
        templeWrapper.style.bottom = 'auto';
      } else {
        templeWrapper.style.top = 'auto';
        templeWrapper.style.bottom = '0px';
      }
    }
  };

  layoutMedia();

  if (!templeImg.complete) {
    templeImg.addEventListener('load', () => {
      layoutMedia();
      ScrollTrigger.refresh();
    }, { once: true });
  }

  if (!footImg.complete) {
    footImg.addEventListener('load', () => {
      ScrollTrigger.refresh();
    }, { once: true });
  }

  ScrollTrigger.addEventListener('refreshInit', layoutMedia);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    coupleNames.classList.add('is-revealed');
    gsap.set(templeSection, { opacity: 0 });
    gsap.set(footLayer, { opacity: 0 });
    gsap.set(card, { opacity: 1 });
    return;
  }

  // Initial states:
  // - Only footLayer scales out from doorway center (50vw, 50vh) to avoid scaling the tall stack
  // - Invitation card sits directly below foot-in-temple, hidden until user scrolls further
  gsap.set(invStack, { y: 0, force3D: true });
  gsap.set(footLayer, { scale: 0.08, opacity: 0, force3D: true });
  gsap.set(card, { opacity: 0 });

  let videoPausedByScroll = false;

  const syncVideoWithScroll = (progress) => {
    if (!bgVideo || document.body.classList.contains('cover-active')) return;
    if (progress > 0.49 && !videoPausedByScroll) {
      videoPausedByScroll = true;
      bgVideo.pause();
    } else if (progress <= 0.49 && videoPausedByScroll) {
      videoPausedByScroll = false;
      const p = bgVideo.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  };

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: flow,
      start: 'top top',
      end: () => {
        const vh = window.innerHeight;
        const templeScroll = templeWrapper.offsetHeight > vh ? vh * 1.9 : vh * 1.45;
        const stackH = invStack.offsetHeight || vh * 2;
        const stackScroll = Math.max(vh * 1.4, stackH - vh + vh * 0.45);
        return `+=${Math.round(templeScroll + vh * 0.6 + stackScroll)}`;
      },
      pin: stage,
      scrub: 0.55,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => syncVideoWithScroll(self.progress),
      onLeave: () => syncVideoWithScroll(1),
      onEnterBack: () => syncVideoWithScroll(0.95)
    }
  });

  // 1) 0.00 -> 0.30: Couple names tuck behind temple while temple pans & zooms into doorway
  tl.to(
    coupleNames,
    {
      y: () => Math.round(window.innerHeight * 0.44),
      scale: 0.86,
      ease: 'sine.inOut',
      duration: 0.24
    },
    0
  );

  tl.to(
    coupleNames,
    {
      opacity: 0,
      ease: 'power1.in',
      duration: 0.12
    },
    0.15
  );

  tl.to(
    templeWrapper,
    {
      scale: () => (templeWrapper.offsetHeight > window.innerHeight ? 3.9 : 5.6),
      y: () => {
        const vh = window.innerHeight;
        const imgH = templeWrapper.offsetHeight || vh;
        const doorwayScreenY = templeWrapper.offsetTop + imgH * 0.755;
        return Math.round(vh * 0.5 - doorwayScreenY);
      },
      ease: 'power1.inOut',
      duration: 0.3
    },
    0
  );

  // 2) 0.30 -> 0.33: Brief breath at the Mahaboddhi Temple doorway

  // 3) 0.33 -> 0.46: Foot-in-temple opens directly out of doorway upward to full side-to-side fit
  tl.to(
    footLayer,
    {
      opacity: 1,
      ease: 'power1.out',
      duration: 0.06
    },
    0.33
  );

  tl.to(
    footLayer,
    {
      scale: 1,
      ease: 'power2.out',
      duration: 0.13
    },
    0.33
  );

  // Fade out temple layer once foot-in-temple finishes opening
  tl.to(
    templeSection,
    {
      opacity: 0,
      ease: 'none',
      duration: 0.05
    },
    0.44
  );

  // 4) 0.46 -> 0.94: Scroll continuously upward through foot-in-temple into the full-width Invitation Card directly below it
  tl.to(
    invStack,
    {
      y: () => {
        const vh = window.innerHeight;
        const footH = footLayer.offsetHeight || vh;
        const cardH = card.offsetHeight || vh;
        return cardH >= vh
          ? -Math.round(footH + cardH - vh)
          : -Math.round(footH - (vh - cardH) * 0.5);
      },
      ease: 'none',
      duration: 0.48
    },
    0.46
  );

  // Reveal Invitation Card right as scroll brings it up below foot-in-temple, while foot-in-temple dissolves
  tl.to(
    card,
    {
      opacity: 1,
      ease: 'power1.out',
      duration: 0.14
    },
    0.48
  );

  tl.to(
    footLayer,
    {
      opacity: 0,
      ease: 'sine.inOut',
      duration: 0.16
    },
    0.58
  );

  // 5) 0.94 -> 1.00: Brief resting pause at end of the Invitation Card
  tl.to(invStack, { duration: 0.06 }, 0.94);
}

/* ==========================================================================
   SECTION 4: COUNTDOWN SECTION (GOLDEN SCRATCH CARD + LIVE TIMER)
   ========================================================================== */
function initCountdownSection() {
  const section = document.getElementById('countdown-section');
  const particleCanvas = document.getElementById('scratch-particles');
  const canvas = document.getElementById('scratch-canvas');
  const frame = document.getElementById('scratch-card-frame');
  const prompt = document.getElementById('scratch-prompt');
  const revealWrap = document.getElementById('countdown-reveal-wrap');
  const daysEl = document.getElementById('cd-days');
  const hoursEl = document.getElementById('cd-hours');
  const minutesEl = document.getElementById('cd-minutes');
  const secondsEl = document.getElementById('cd-seconds');

  if (!section || !canvas || !frame || !revealWrap || !daysEl || !hoursEl || !minutesEl || !secondsEl) {
    return;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const dustEmitter = createScratchDustEmitter(section, particleCanvas);
  const targetTimestamp = new Date('2026-12-27T17:30:00+05:30').getTime();
  let isDrawing = false;
  let isUnlocked = false;
  let lastPoint = null;
  let checkQueued = false;
  let timerId = null;

  function padTwo(value) {
    return String(Math.max(0, value)).padStart(2, '0');
  }

  function updateCountdownDisplay() {
    const diff = Math.max(0, targetTimestamp - Date.now());
    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    daysEl.textContent = padTwo(days);
    hoursEl.textContent = padTwo(hours);
    minutesEl.textContent = padTwo(minutes);
    secondsEl.textContent = padTwo(seconds);
  }

  function unlockCountdown() {
    if (isUnlocked) return;
    isUnlocked = true;
    isDrawing = false;

    canvas.classList.add('is-cleared');
    if (prompt) {
      prompt.textContent = 'The Wedding Day';
      prompt.classList.add('is-hidden');
    }

    updateCountdownDisplay();
    if (!timerId) {
      timerId = window.setInterval(updateCountdownDisplay, 1000);
    }

    revealWrap.classList.add('is-unlocked');
    revealWrap.setAttribute('aria-hidden', 'false');

    if (typeof ScrollTrigger !== 'undefined') {
      window.setTimeout(() => ScrollTrigger.refresh(), 900);
    }
  }

  function drawMetallicGoldLayer() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Brushed metallic gold foil gradient
    const goldGrad = ctx.createLinearGradient(0, 0, width, height);
    goldGrad.addColorStop(0, '#a87738');
    goldGrad.addColorStop(0.22, '#f2d484');
    goldGrad.addColorStop(0.48, '#c89444');
    goldGrad.addColorStop(0.72, '#fae29e');
    goldGrad.addColorStop(1, '#916745');
    ctx.fillStyle = goldGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle diagonal metallic sheen bands
    ctx.save();
    for (let x = -height; x < width + height; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height * 0.6, height);
      ctx.strokeStyle = 'rgba(255, 250, 224, 0.09)';
      ctx.lineWidth = 8;
      ctx.stroke();
    }
    ctx.restore();

    // Fine gold glitter flecks
    for (let i = 0; i < 160; i += 1) {
      const fx = Math.random() * width;
      const fy = Math.random() * height;
      const r = 0.5 + Math.random() * 1.1;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255, 250, 225, 0.35)' : 'rgba(110, 68, 22, 0.2)';
      ctx.fill();
    }

    // Inner ornamental frame
    ctx.strokeStyle = 'rgba(83, 46, 16, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(10, 10, width - 20, height - 20);

    // Engraved prompt on gold foil
    ctx.fillStyle = 'rgba(72, 39, 14, 0.85)';
    ctx.font = `600 ${Math.round(Math.max(15, width * 0.048))}px "Playfair Display", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Scratch Here', width / 2, height / 2);
  }

  function getCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  }

  function scratchAt(point) {
    const radius = Math.max(20, Math.round(canvas.clientWidth * 0.065));
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = radius * 2;

    if (lastPoint) {
      ctx.beginPath();
      ctx.moveTo(lastPoint.x, lastPoint.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    dustEmitter.spawnFromScratch(canvas, point.x, point.y);
    lastPoint = point;
  }

  function evaluateScratchedRatio() {
    checkQueued = false;
    if (isUnlocked) return;

    const { width, height } = canvas;
    if (!width || !height) return;

    const pixels = ctx.getImageData(0, 0, width, height).data;
    const stride = 16;
    let totalSampled = 0;
    let cleared = 0;

    for (let y = 0; y < height; y += stride) {
      for (let x = 0; x < width; x += stride) {
        const alphaIndex = (y * width + x) * 4 + 3;
        totalSampled += 1;
        if (pixels[alphaIndex] < 128) {
          cleared += 1;
        }
      }
    }

    if (totalSampled > 0 && cleared / totalSampled >= 0.45) {
      unlockCountdown();
    }
  }

  function queueScratchCheck() {
    if (checkQueued || isUnlocked) return;
    checkQueued = true;
    window.setTimeout(evaluateScratchedRatio, 100);
  }

  drawMetallicGoldLayer();
  frame.classList.add('is-ready');

  canvas.addEventListener('pointerdown', (event) => {
    if (isUnlocked) return;
    isDrawing = true;
    canvas.setPointerCapture(event.pointerId);
    lastPoint = null;
    scratchAt(getCanvasCoords(event));
    queueScratchCheck();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!isDrawing || isUnlocked) return;
    scratchAt(getCanvasCoords(event));
    queueScratchCheck();
  });

  const endScratch = (event) => {
    if (!isDrawing) return;
    isDrawing = false;
    lastPoint = null;
    if (canvas.hasPointerCapture && canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    evaluateScratchedRatio();
  };

  canvas.addEventListener('pointerup', endScratch);
  canvas.addEventListener('pointercancel', endScratch);

  let lastWidth = frame.clientWidth;
  window.addEventListener('resize', () => {
    dustEmitter.resize();
    if (isUnlocked) return;
    if (Math.abs(frame.clientWidth - lastWidth) > 4) {
      lastWidth = frame.clientWidth;
      drawMetallicGoldLayer();
      frame.classList.add('is-ready');
    }
  });
}

function createScratchDustEmitter(container, canvas) {
  if (!container || !canvas) {
    return { spawnFromScratch: () => {}, resize: () => {} };
  }
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    return { spawnFromScratch: () => {}, resize: () => {} };
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { spawnFromScratch: () => {}, resize: () => {} };
  }

  const goldColors = [
    '244, 212, 130',
    '250, 226, 158',
    '212, 162, 83',
    '184, 135, 70',
    '255, 245, 206'
  ];

  const particles = [];
  let width = 0;
  let height = 0;
  let rafId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = container.clientWidth || window.innerWidth;
    height = container.clientHeight || 420;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.life += 1;

      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      if (alpha <= 0 || p.y > height + 12) {
        particles.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, ${alpha * 0.22})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
      ctx.fill();
    }

    if (particles.length > 0) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      rafId = null;
      ctx.clearRect(0, 0, width, height);
    }
  }

  function spawnFromScratch(sourceCanvas, localX, localY) {
    if (!width || !height) resize();
    const containerRect = container.getBoundingClientRect();
    const sourceRect = sourceCanvas.getBoundingClientRect();
    const originX = sourceRect.left - containerRect.left + localX;
    const originY = sourceRect.top - containerRect.top + localY;

    const count = 6;
    for (let i = 0; i < count; i += 1) {
      if (particles.length > 260) break;
      particles.push({
        x: originX + (Math.random() - 0.5) * 14,
        y: originY + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 2.8,
        vy: -0.6 + Math.random() * 1.6,
        gravity: 0.13 + Math.random() * 0.08,
        size: 1.1 + Math.random() * 2.1,
        color: goldColors[Math.floor(Math.random() * goldColors.length)],
        life: 0,
        maxLife: 38 + Math.random() * 26
      });
    }

    if (rafId === null) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  resize();

  return { spawnFromScratch, resize };
}

/* ==========================================================================
   SECTION 5: EVENTS SECTION & SIDE SELECTION POPUP
   ========================================================================== */
function initEventsSection() {
  const section = document.getElementById('events-section');
  const popup = document.getElementById('side-popup');
  const haldiImage = document.getElementById('haldi-image');
  const haldiDate = document.getElementById('haldi-date');
  const haldiTime = document.getElementById('haldi-time');
  const haldiVenue = document.getElementById('haldi-venue');
  const haldiMapLink = document.getElementById('haldi-map-link');

  if (!section || !popup || !haldiImage || !haldiDate || !haldiTime || !haldiVenue || !haldiMapLink) {
    return;
  }

  const haldiBySide = {
    bride: {
      image: 'assets/images/events/haldi-bride.jpg',
      alt: "Bride's Haldi Ceremony",
      date: '25th Dec 2026',
      time: '5:30 PM',
      venue: 'Shagun Banquet Hall, Plot No. 125, 126, 127, Behind Shabari Hotel, New Panvel East',
      mapUrl:
        'https://www.google.com/maps/place/Shagun+Banquet+Hall/@18.9988624,73.1138355,671m/data=!3m2!1e3!4b1!4m6!3m5!1s0x3be7e97c35ad76d1:0x4b6f5d8537d0a5d9!8m2!3d18.9988624!4d73.1164104!16s%2Fg%2F11h4cl5jj8?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D'
    },
    groom: {
      image: 'assets/images/events/haldi-groom.jpg',
      alt: "Groom's Haldi Ceremony",
      date: '25th Dec 2026',
      time: '6:30 PM',
      venue: 'Planet Highlands, near Matoshri Nagar, Neral (East)',
      mapUrl:
        'https://www.google.com/maps/place/Planet+Highland/@19.021802,73.3212825,671m/data=!3m2!1e3!4b1!4m6!3m5!1s0x3be7f131dc0d8845:0x306bd81fd701b319!8m2!3d19.021802!4d73.3238574!16s%2Fg%2F11hzjxvtvr?entry=ttu&g_ep=EgoyMDI2MTEyMy4wIKXMDSoASAFQAw%3D%3D'
    }
  };

  let sideSelected = false;

  function applySide(side) {
    const details = haldiBySide[side];
    if (!details) return;

    haldiImage.src = details.image;
    haldiImage.alt = details.alt;
    haldiDate.textContent = details.date;
    haldiTime.textContent = details.time;
    haldiVenue.textContent = details.venue;
    haldiMapLink.href = details.mapUrl;

    sideSelected = true;
    popup.classList.remove('is-open');
    popup.setAttribute('aria-hidden', 'true');
  }

  popup.querySelectorAll('.side-option-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applySide(btn.getAttribute('data-side'));
    });
  });

  function openPopup() {
    if (sideSelected || document.body.classList.contains('cover-active')) return;
    popup.classList.add('is-open');
    popup.setAttribute('aria-hidden', 'false');
    const firstBtn = popup.querySelector('.side-option-btn');
    if (firstBtn) firstBtn.focus();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !sideSelected && !document.body.classList.contains('cover-active')) {
            openPopup();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -25% 0px' }
    );
    observer.observe(section);
  }
}

/* ==========================================================================
   SECTION 6: PHOTOS SECTION (CLOTHESLINE SWIPE + TATA SIERRA DRIVE)
   ========================================================================== */
function initPhotosSection() {
  const section = document.getElementById('photos-section');
  const viewport = document.getElementById('clothesline-viewport');
  const items = Array.from(document.querySelectorAll('.hanging-photo-item'));
  const roadStage = document.getElementById('car-road-stage');
  const roadTrack = document.getElementById('road-track');
  const dustCanvas = document.getElementById('car-dust-canvas');
  const carWrap = document.getElementById('sierra-car-wrap');
  const rearWheel = document.getElementById('car-wheel-rear');
  const frontWheel = document.getElementById('car-wheel-front');

  if (!section || !viewport || !items.length || !roadStage || !roadTrack || !dustCanvas || !carWrap) {
    return;
  }

  const total = items.length;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Carousel state
  const state = {
    virtualIndex: 0,
    swingAngle: 0
  };
  let settledTarget = 0;
  let lastCenterIdx = 0;
  let activeTween = null;
  let swingTween = null;

  let cachedCardWidth = items[0] ? items[0].offsetWidth : 220;
  let cachedSlotGap = Math.max(cachedCardWidth * 1.15, Math.min(window.innerWidth * 0.48, cachedCardWidth * 1.38));

  function updateCarouselMetrics() {
    cachedCardWidth = items[0] ? items[0].offsetWidth : 220;
    cachedSlotGap = Math.max(cachedCardWidth * 1.15, Math.min(window.innerWidth * 0.48, cachedCardWidth * 1.38));
  }

  function renderCarousel() {
    const centerIdx = ((Math.round(state.virtualIndex) % total) + total) % total;
    const centerChanged = centerIdx !== lastCenterIdx;
    if (centerChanged) lastCenterIdx = centerIdx;

    items.forEach((item, i) => {
      let rel = ((i - state.virtualIndex) % total + total) % total;
      if (rel > total / 2) rel -= total;

      const absRel = Math.abs(rel);
      const x = rel * cachedSlotGap - cachedCardWidth * 0.5;
      const y = Math.pow(absRel, 1.35) * 10;
      const scale = Math.max(0.76, 1 - absRel * 0.15);
      const opacity = absRel > 2.35 ? 0 : Math.max(0, 1 - Math.max(0, absRel - 1.35) * 0.9);
      const zIndex = Math.round(10 - absRel * 3);
      const tilt = state.swingAngle * Math.max(0.35, 1 - absRel * 0.28);

      item.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${tilt.toFixed(2)}deg)`;
      item.style.opacity = opacity.toFixed(3);
      item.style.zIndex = String(zIndex);
      item.style.pointerEvents = opacity > 0.15 ? 'auto' : 'none';

      if (centerChanged || !item.dataset.initBlur) {
        item.dataset.initBlur = '1';
        item.classList.toggle('is-center', i === centerIdx);
      }
    });
  }

  // Forward-only Tata Sierra road, wheel spin, jump & dust engine
  const dustCtx = dustCanvas.getContext('2d');
  const dustParticles = [];
  let roadX = 0;
  let loopWidth = 0;
  let wheelAngle = 0;
  const baseSpeed = 105;
  let boostSpeed = 0;
  let targetCarX = 0;
  let renderCarX = 0;
  let isSectionVisible = false;
  let lastTime = 0;
  let photoRafId = null;

  let carMetrics = { left: 0, top: 0, width: 220, height: 145, maxForward: 120 };

  function updateCarMetrics() {
    carMetrics = {
      left: carWrap.offsetLeft,
      top: carWrap.offsetTop,
      width: carWrap.offsetWidth || 220,
      height: carWrap.offsetHeight || 145,
      maxForward: Math.max(0, (roadStage.clientWidth || window.innerWidth) - carWrap.offsetLeft - (carWrap.offsetWidth || 220) - 16)
    };
  }

  function buildRoadTiles() {
    roadTrack.innerHTML = '';
    const stageH = roadStage.clientHeight || 220;
    const tileW = Math.max(240, Math.round(stageH * (612 / 391)));
    const pairWidth = tileW * 2;
    const pairsNeeded = Math.max(2, Math.ceil((window.innerWidth * 2) / pairWidth) + 1);

    for (let p = 0; p < pairsNeeded; p += 1) {
      const normal = document.createElement('img');
      normal.src = 'assets/images/photos/road.png';
      normal.alt = '';
      normal.className = 'road-tile';
      normal.style.width = `${tileW}px`;
      normal.draggable = false;

      const mirrored = document.createElement('img');
      mirrored.src = 'assets/images/photos/road.png';
      mirrored.alt = '';
      mirrored.className = 'road-tile road-tile--mirrored';
      mirrored.style.width = `${tileW}px`;
      mirrored.draggable = false;

      roadTrack.appendChild(normal);
      roadTrack.appendChild(mirrored);
    }

    loopWidth = pairWidth;
    roadX = roadX % loopWidth;
  }

  function resizeDustCanvas() {
    if (!dustCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = roadStage.clientWidth || window.innerWidth;
    const h = roadStage.clientHeight || 220;
    dustCanvas.width = Math.floor(w * dpr);
    dustCanvas.height = Math.floor(h * dpr);
    dustCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnTyreDust(count) {
    if (prefersReducedMotion || !dustCtx) return;
    const carX = carMetrics.left + Math.min(renderCarX, carMetrics.maxForward);
    const carY = carMetrics.top;
    const carW = carMetrics.width;
    const carH = carMetrics.height;

    const wheelPoints = [
      { x: carX + carW * 0.19, y: carY + carH * 0.84 },
      { x: carX + carW * 0.77, y: carY + carH * 0.84 }
    ];

    const dustPalette = [
      '214, 198, 178',
      '190, 170, 148',
      '165, 148, 130',
      '228, 216, 200'
    ];

    for (let i = 0; i < count; i += 1) {
      if (dustParticles.length > 160) break;
      const wheel = wheelPoints[i % 2];
      dustParticles.push({
        x: wheel.x + (Math.random() - 0.5) * 14,
        y: wheel.y + (Math.random() - 0.5) * 6,
        vx: -(2.2 + Math.random() * 4.2),
        vy: -(0.5 + Math.random() * 1.9),
        size: 3 + Math.random() * 6.5,
        growth: 0.16 + Math.random() * 0.18,
        alpha: 0.48 + Math.random() * 0.34,
        color: dustPalette[Math.floor(Math.random() * dustPalette.length)],
        life: 0,
        maxLife: 26 + Math.random() * 18
      });
    }
  }

  function triggerCarForwardBoost() {
    // Always accelerates forward smoothly (never jumps, never moves backward) on any swipe
    boostSpeed = 620;
    targetCarX = Math.min(targetCarX + 14, Math.max(24, carMetrics.maxForward * 0.65));
    spawnTyreDust(30);
  }

  function stepAnimation(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    if (!prefersReducedMotion && isSectionVisible) {
      boostSpeed *= Math.pow(0.06, dt);
      if (boostSpeed < 1) boostSpeed = 0;

      const currentSpeed = baseSpeed + boostSpeed;
      roadX -= currentSpeed * dt;
      if (loopWidth > 0 && roadX <= -loopWidth) {
        roadX += loopWidth;
      }
      roadTrack.style.transform = `translate3d(${roadX.toFixed(1)}px, 0, 0)`;

      // Spin both wheels smoothly forward in sync with road speed
      wheelAngle = (wheelAngle + currentSpeed * dt * 1.3) % 360;
      const wheelTransform = `translate(-50%, -50%) rotate(${wheelAngle.toFixed(1)}deg)`;
      if (rearWheel) rearWheel.style.transform = wheelTransform;
      if (frontWheel) frontWheel.style.transform = wheelTransform;

      // Smooth forward motion planted on the road (no vertical jumping)
      renderCarX += (targetCarX - renderCarX) * (1 - Math.pow(0.02, dt));
      const clampedX = Math.min(renderCarX, carMetrics.maxForward);
      carWrap.style.transform = `translate3d(${clampedX.toFixed(1)}px, 0, 0)`;

      // Ambient subtle tyre dust while cruising
      if (Math.random() < 0.16) {
        spawnTyreDust(1);
      }

      if (dustCtx && dustParticles.length > 0) {
        const w = roadStage.clientWidth;
        const h = roadStage.clientHeight;
        dustCtx.clearRect(0, 0, w, h);

        for (let i = dustParticles.length - 1; i >= 0; i -= 1) {
          const p = dustParticles[i];
          p.x += p.vx - (boostSpeed * dt * 0.35);
          p.y += p.vy;
          p.vy += 0.035;
          p.size += p.growth;
          p.life += 1;

          const lifeAlpha = Math.max(0, 1 - p.life / p.maxLife) * p.alpha;
          if (lifeAlpha <= 0.01) {
            dustParticles.splice(i, 1);
            continue;
          }

          dustCtx.beginPath();
          dustCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          dustCtx.fillStyle = `rgba(${p.color}, ${lifeAlpha.toFixed(3)})`;
          dustCtx.fill();
        }
      } else if (dustCtx) {
        dustCtx.clearRect(0, 0, roadStage.clientWidth, roadStage.clientHeight);
      }

      photoRafId = window.requestAnimationFrame(stepAnimation);
    } else {
      photoRafId = null;
    }
  }

  function animateToTarget(target, velocityBoost, shouldBoostCar) {
    const dir = target > state.virtualIndex ? -1 : 1;
    const jhatkaTilt = dir * Math.min(9.5, 5.5 + velocityBoost * 2.5);

    if (activeTween) activeTween.kill();
    if (swingTween) swingTween.kill();

    if (typeof gsap !== 'undefined' && !prefersReducedMotion) {
      activeTween = gsap.to(state, {
        virtualIndex: target,
        duration: 0.48,
        ease: 'back.out(1.45)',
        onUpdate: renderCarousel,
        onComplete: () => {
          const wrapped = ((target % total) + total) % total;
          state.virtualIndex = wrapped;
          settledTarget = wrapped;
          renderCarousel();
        }
      });

      state.swingAngle = jhatkaTilt;
      swingTween = gsap.to(state, {
        swingAngle: 0,
        duration: 0.72,
        ease: 'elastic.out(1.15, 0.42)',
        onUpdate: renderCarousel
      });
    } else {
      const wrapped = ((target % total) + total) % total;
      state.virtualIndex = wrapped;
      settledTarget = wrapped;
      state.swingAngle = 0;
      renderCarousel();
    }

    if (shouldBoostCar) {
      triggerCarForwardBoost();
    }
  }

  function snapToStep(delta, velocityBoost) {
    settledTarget += delta;
    animateToTarget(settledTarget, velocityBoost || 0.8, true);
  }

  // Swipe / Pointer drag handling (supports touch swipe, mouse drag, and rapid flicks)
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let baseVirtual = 0;
  let lastMoveX = 0;
  let lastMoveTime = 0;
  let velocityX = 0;
  let isHorizontalSwipe = false;
  let hasDragged = false;

  viewport.addEventListener('dragstart', (event) => event.preventDefault());

  viewport.addEventListener('pointerdown', (event) => {
    if (activePointerId !== null) return;
    if (event.pointerType === 'mouse') {
      event.preventDefault();
    }
    activePointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    lastMoveX = event.clientX;
    lastMoveTime = performance.now();
    velocityX = 0;
    isHorizontalSwipe = event.pointerType === 'mouse';
    hasDragged = false;
    baseVirtual = state.virtualIndex;
    if (activeTween) activeTween.kill();
    if (swingTween) swingTween.kill();
  });

  viewport.addEventListener('pointermove', (event) => {
    if (event.pointerId !== activePointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!isHorizontalSwipe) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx) + 2) {
        activePointerId = null;
        return;
      }
      isHorizontalSwipe = true;
    }

    if (!hasDragged && Math.abs(dx) > 6) {
      hasDragged = true;
      if (viewport.setPointerCapture) {
        viewport.setPointerCapture(event.pointerId);
      }
    }

    const now = performance.now();
    const dt = Math.max(8, now - lastMoveTime);
    velocityX = (event.clientX - lastMoveX) / dt;
    lastMoveX = event.clientX;
    lastMoveTime = now;

    state.virtualIndex = baseVirtual - dx / cachedSlotGap;
    state.swingAngle = Math.max(-8, Math.min(8, velocityX * 5.2));
    renderCarousel();
  });

  const endSwipe = (event) => {
    if (event.pointerId !== activePointerId) return;
    activePointerId = null;
    if (viewport.hasPointerCapture && viewport.hasPointerCapture(event.pointerId)) {
      viewport.releasePointerCapture(event.pointerId);
    }

    if (!isHorizontalSwipe) return;

    const dx = event.clientX - startX;
    if (!hasDragged && Math.abs(dx) < 8) {
      // Plain click/tap — let the item click handler handle side photo clicks
      return;
    }

    const draggedSlots = state.virtualIndex - baseVirtual;
    const isFlick = Math.abs(dx) >= 24 || Math.abs(velocityX) >= 0.18;

    if (Math.abs(draggedSlots) >= 0.55) {
      settledTarget = Math.round(state.virtualIndex);
      animateToTarget(settledTarget, Math.abs(velocityX), true);
    } else if (isFlick) {
      const step = dx < 0 || velocityX < -0.18 ? 1 : -1;
      settledTarget += step;
      animateToTarget(settledTarget, Math.abs(velocityX), true);
    } else {
      animateToTarget(settledTarget, 0.2, false);
    }
  };

  viewport.addEventListener('pointerup', endSwipe);
  viewport.addEventListener('pointercancel', endSwipe);

  // Two-finger trackpad horizontal swipe support
  let lastWheelSnap = 0;
  viewport.addEventListener(
    'wheel',
    (event) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && Math.abs(event.deltaX) > 20) {
        event.preventDefault();
        const now = performance.now();
        if (now - lastWheelSnap < 320) return;
        lastWheelSnap = now;
        snapToStep(event.deltaX > 0 ? 1 : -1, 0.85);
      }
    },
    { passive: false }
  );

  // Clicking an adjacent blurred photo snaps it to center with jhatka + car jump/boost
  items.forEach((item, index) => {
    item.addEventListener('click', () => {
      if (hasDragged) return;
      const currentWrap = ((settledTarget % total) + total) % total;
      let rel = ((index - currentWrap) % total + total) % total;
      if (rel > total / 2) rel -= total;
      if (rel !== 0) {
        snapToStep(rel > 0 ? 1 : -1, 0.8);
      }
    });
  });

  updateCarouselMetrics();
  updateCarMetrics();
  buildRoadTiles();
  resizeDustCanvas();
  renderCarousel();

  function startCarLoop() {
    if (prefersReducedMotion || photoRafId !== null) return;
    lastTime = 0;
    photoRafId = window.requestAnimationFrame(stepAnimation);
  }

  function stopCarLoop() {
    if (photoRafId !== null) {
      window.cancelAnimationFrame(photoRafId);
      photoRafId = null;
    }
  }

  if ('IntersectionObserver' in window) {
    const visObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isSectionVisible = entry.isIntersecting;
          if (isSectionVisible) {
            startCarLoop();
          } else {
            stopCarLoop();
          }
        });
      },
      { threshold: 0.02 }
    );
    visObserver.observe(section);
  } else {
    isSectionVisible = true;
    startCarLoop();
  }

  window.addEventListener('resize', () => {
    updateCarouselMetrics();
    updateCarMetrics();
    buildRoadTiles();
    resizeDustCanvas();
    renderCarousel();
  });
}

/* ==========================================================================
   SECTION 8: BLESSING WALL & GOOGLE SHEETS INTEGRATION
   ========================================================================== */
const BLESSINGS_API_URL =
  'https://script.google.com/macros/s/AKfycbyixF-rN1Vd0kkzFNi2BlhIJm3mGNai3PUFl86IdapRT46lVowgEnm8zYDs0TeZhJwbfg/exec';

function initBlessingsSection() {
  const listEl = document.getElementById('blessings-list');
  const toggleBtn = document.getElementById('give-blessing-btn');
  const formEl = document.getElementById('blessing-form');
  const nameInput = document.getElementById('blessing-name');
  const relationSelect = document.getElementById('blessing-relation');
  const textArea = document.getElementById('blessing-text');
  const charCountEl = document.getElementById('blessing-char-count');
  const feedbackEl = document.getElementById('blessing-form-feedback');
  const wallStatusEl = document.getElementById('blessing-wall-status');
  const sendBtn = document.getElementById('blessing-send-btn');

  if (
    !listEl ||
    !toggleBtn ||
    !formEl ||
    !nameInput ||
    !relationSelect ||
    !textArea ||
    !charCountEl ||
    !feedbackEl ||
    !wallStatusEl ||
    !sendBtn
  ) {
    return;
  }

  const MAX_CHARS = 300;
  const ALLOWED_RELATIONS = ['Family', 'Friend', 'Relative'];
  let isSubmitting = false;

  async function fetchWithTimeout(url, options, timeoutMs) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const fetchOpts = controller ? Object.assign({}, options, { signal: controller.signal }) : options;
      return await fetch(url, fetchOpts);
    } finally {
      if (timer !== null) window.clearTimeout(timer);
    }
  }

  function renderBlessings(items) {
    listEl.innerHTML = '';

    if (!Array.isArray(items) || items.length === 0) {
      listEl.hidden = true;
      return;
    }

    listEl.hidden = false;

    items.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      const card = document.createElement('article');
      card.className = 'blessing-card';

      const topRow = document.createElement('div');
      topRow.className = 'blessing-card-top';

      const rawRelation = String(entry.relation || '').trim();
      const safeRelation = ALLOWED_RELATIONS.indexOf(rawRelation) !== -1 ? rawRelation : 'Family';

      const badge = document.createElement('span');
      badge.className = 'blessing-relation-badge';
      badge.textContent = safeRelation;

      const time = document.createElement('span');
      time.className = 'blessing-timestamp';
      time.textContent = String(entry.timestamp || '').slice(0, 48);

      topRow.appendChild(badge);
      topRow.appendChild(time);

      const body = document.createElement('p');
      body.className = 'blessing-message';
      body.textContent = String(entry.blessing || '').slice(0, MAX_CHARS);

      const author = document.createElement('p');
      author.className = 'blessing-author';
      author.textContent = `\u2014 ${String(entry.name || 'Well-wisher').slice(0, 80)}`;

      card.appendChild(topRow);
      card.appendChild(body);
      card.appendChild(author);

      listEl.appendChild(card);
    });
  }

  async function fetchApprovedBlessings() {
    try {
      const response = await fetchWithTimeout(BLESSINGS_API_URL, { method: 'GET' }, 15000);
      const rawText = await response.text();
      const data = JSON.parse(rawText);
      if (data && data.ok) {
        renderBlessings(data.blessings);
      } else {
        renderBlessings([]);
      }
    } catch (err) {
      renderBlessings([]);
    }
  }

  function updateRemainingCount() {
    if (textArea.value.length > MAX_CHARS) {
      textArea.value = textArea.value.slice(0, MAX_CHARS);
    }
    const remaining = MAX_CHARS - textArea.value.length;
    charCountEl.textContent = `${remaining} character${remaining === 1 ? '' : 's'} remaining`;
    charCountEl.classList.toggle('is-low', remaining <= 30);
  }

  toggleBtn.addEventListener('click', () => {
    const isHidden = formEl.hidden;
    formEl.hidden = !isHidden;
    toggleBtn.setAttribute('aria-expanded', String(isHidden));
    wallStatusEl.textContent = '';
    feedbackEl.textContent = '';
    feedbackEl.classList.remove('is-error');
    if (isHidden) {
      nameInput.focus();
    }
  });

  textArea.addEventListener('input', updateRemainingCount);
  updateRemainingCount();

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    feedbackEl.textContent = '';
    feedbackEl.classList.remove('is-error');

    const name = nameInput.value.trim();
    const relation = relationSelect.value.trim();
    const blessing = textArea.value.trim();

    if (!name) {
      feedbackEl.textContent = 'Please enter your name.';
      feedbackEl.classList.add('is-error');
      nameInput.focus();
      return;
    }
    if (!relation) {
      feedbackEl.textContent = 'Please select your relation.';
      feedbackEl.classList.add('is-error');
      relationSelect.focus();
      return;
    }
    if (!blessing) {
      feedbackEl.textContent = 'Please write your blessing.';
      feedbackEl.classList.add('is-error');
      textArea.focus();
      return;
    }
    if (blessing.length > MAX_CHARS) {
      feedbackEl.textContent = `Blessing must be ${MAX_CHARS} characters or fewer.`;
      feedbackEl.classList.add('is-error');
      textArea.focus();
      return;
    }

    if (isSubmitting) return;
    isSubmitting = true;
    sendBtn.disabled = true;
    sendBtn.textContent = 'Sending...';

    try {
      const response = await fetchWithTimeout(
        BLESSINGS_API_URL,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'text/plain;charset=utf-8'
          },
          body: JSON.stringify({ name, relation, blessing })
        },
        15000
      );

      const rawText = await response.text();
      let result = null;
      try {
        result = JSON.parse(rawText);
      } catch (parseErr) {
        throw new Error('Blessing service is temporarily unavailable. Please try again.');
      }
      if (!result || !result.ok) {
        throw new Error((result && result.error) || 'Could not send blessing.');
      }

      formEl.reset();
      updateRemainingCount();
      formEl.hidden = true;
      toggleBtn.setAttribute('aria-expanded', 'false');
      wallStatusEl.textContent =
        result.message || 'Thank you! Your blessing has been submitted for approval.';
    } catch (err) {
      const isTimeout = err && err.name === 'AbortError';
      feedbackEl.textContent = isTimeout
        ? 'Request timed out. Please try again.'
        : (err && err.message) || 'Something went wrong while sending. Please try again.';
      feedbackEl.classList.add('is-error');
    } finally {
      isSubmitting = false;
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send';
    }
  });

  fetchApprovedBlessings();
}

/* ==========================================================================
   SECTION 9: THANK YOU, CONTACT & SHARE SECTION
   ========================================================================== */
function initClosingSection() {
  const shareBtn = document.getElementById('share-site-btn');
  const copyBtn = document.getElementById('copy-link-btn');
  const statusEl = document.getElementById('share-copy-status');

  const SHARE_TITLE = 'Sanket & Sakshi — Wedding Invitation';
  const SHARE_TEXT =
    'You are cordially invited to the wedding of Sanket & Sakshi! Check out the full details here';
  const currentUrl = window.location.href;

  // Populate absolute URLs dynamically for current host
  const ogUrlMeta = document.querySelector('meta[property="og:url"]');
  if (ogUrlMeta) ogUrlMeta.setAttribute('content', currentUrl);

  const absBannerUrl = new URL('assets/images/closing/couple-banner.jpg', currentUrl).href;
  const ogImgMeta = document.querySelector('meta[property="og:image"]');
  const twImgMeta = document.querySelector('meta[name="twitter:image"]');
  if (ogImgMeta) ogImgMeta.setAttribute('content', absBannerUrl);
  if (twImgMeta) twImgMeta.setAttribute('content', absBannerUrl);

  let statusTimer = null;

  function showStatus(message) {
    if (!statusEl) return;
    statusEl.textContent = message;
    if (statusTimer) window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      statusEl.textContent = '';
    }, 2600);
  }

  async function copyWebsiteUrl() {
    const urlToCopy = window.location.href;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(urlToCopy);
        showStatus('Copied');
        return true;
      }
    } catch (err) {
      // Fallback below
    }

    const tempInput = document.createElement('input');
    tempInput.value = urlToCopy;
    tempInput.setAttribute('readonly', '');
    tempInput.style.position = 'fixed';
    tempInput.style.opacity = '0';
    document.body.appendChild(tempInput);
    tempInput.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (err) {
      copied = false;
    }
    document.body.removeChild(tempInput);
    showStatus(copied ? 'Copied' : 'Copy failed — please copy from address bar');
    return copied;
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      copyWebsiteUrl();
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', async () => {
      const shareUrl = window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({
            title: SHARE_TITLE,
            text: SHARE_TEXT,
            url: shareUrl
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      // Clean fallback when Web Share API is unavailable (e.g., desktop browsers)
      const waShareUrl = `https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${shareUrl}`)}`;
      window.open(waShareUrl, '_blank', 'noopener,noreferrer');
      copyWebsiteUrl();
    });
  }
}
