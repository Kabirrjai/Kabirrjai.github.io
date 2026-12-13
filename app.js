(() => {
  'use strict';

  const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  const toFaDigits = (val) => String(val).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
  const pad2 = (n) => toFaDigits(String(Math.max(0, Math.floor(n))).padStart(2, '0'));
  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICONS = {
    lightbulb: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>',
    code: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    mic: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    waveform: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h2"/><path d="M6 8v8"/><path d="M10 4v16"/><path d="M14 7v10"/><path d="M18 9v6"/><path d="M22 12h-2"/></svg>',
    captions: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M7 15h4"/><path d="M15 15h2"/><path d="M7 11h2"/><path d="M13 11h4"/></svg>',
    smartphone: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="3"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>',
    check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    chevron: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
  };

  let CONFIG = null;
  let activeCategory = 'all';
  let countdownTimer = null;

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function getActiveMode() {
    const params = new URLSearchParams(window.location.search);
    const qMode = params.get('mode');
    if (qMode === 'waitlist' || qMode === 'sale') return qMode;
    return CONFIG.MODE === 'sale' ? 'sale' : 'waitlist';
  }

  function buildWordAnimatedTitle(before, accent, after) {
    let idx = 0;
    const wrapWords = (text, extraClass = '') =>
      text
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => {
          const delay = (idx++ * 0.065).toFixed(2);
          return `<span class="hero-word ${extraClass}" style="animation-delay:${delay}s">${w}</span>`;
        })
        .join(' ');

    return `${wrapWords(before)}<br />${wrapWords(accent, 'accent-leila')} ${wrapWords(after)}`;
  }

  function handlePrimaryAction(source) {
    const mode = getActiveMode();
    if (mode === 'waitlist') {
      const wl = CONFIG.modes.waitlist;
      if (wl.waitlistActionType === 'link' && wl.waitlistExternalLink && !wl.waitlistExternalLink.startsWith('[')) {
        window.open(wl.waitlistExternalLink, '_blank', 'noopener,noreferrer');
      } else {
        openWaitlistModal();
      }
      return;
    }

    const url = CONFIG.modes.sale.checkoutUrl;
    if (url && !url.startsWith('[')) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (source !== 'pricing') {
      document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      showToast('لینک درگاه پرداخت را در content.json (بخش modes.sale.checkoutUrl) قرار دهید.');
    }
  }

  /* Scroll Progress Bar + Timeline Spine Fill + Mobile Sticky CTA */
  function setupScrollMotion() {
    const progressEl = document.getElementById('scrollProgress');
    const timelineWrap = document.getElementById('timelineWrap');
    const timelineProgress = document.getElementById('timelineProgress');
    const hero = document.getElementById('hero');
    const mobileBar = document.getElementById('mobileStickyCta');

    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (progressEl && docHeight > 0) {
        progressEl.style.width = `${Math.min(100, Math.max(0, (scrollTop / docHeight) * 100))}%`;
      }

      if (timelineWrap && timelineProgress) {
        const rect = timelineWrap.getBoundingClientRect();
        const vh = window.innerHeight;
        const pct = Math.min(100, Math.max(0, ((vh * 0.65 - rect.top) / Math.max(1, rect.height)) * 100));
        timelineProgress.style.height = `${pct}%`;
      }

      if (hero && mobileBar) {
        if (hero.getBoundingClientRect().bottom < 80) {
          mobileBar.classList.add('visible');
        } else {
          mobileBar.classList.remove('visible');
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function startCountdown() {
    const targetMs = new Date(CONFIG.presaleEndDate).getTime();
    const topCd = document.getElementById('topBarCountdown');
    const topLabel = document.getElementById('topBarLabel');
    const priceCd = document.getElementById('pricingCountdown');

    const tick = () => {
      const diff = targetMs - Date.now();
      if (Number.isNaN(targetMs) || diff <= 0) {
        if (topCd) {
          topCd.textContent = CONFIG.topBar.expiredText;
          topCd.className = 'countdown-expired';
        }
        if (topLabel) topLabel.style.display = 'none';
        if (priceCd) priceCd.textContent = CONFIG.topBar.expiredText;
        clearInterval(countdownTimer);
        return;
      }

      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      const formatted = `${pad2(days)}:${pad2(hours)}:${pad2(mins)}:${pad2(secs)}`;

      if (topCd) topCd.textContent = formatted;
      if (priceCd) priceCd.textContent = formatted;
    };

    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function renderHero() {
    const modeCfg = CONFIG.modes[getActiveMode()];
    document.getElementById('topBarLabel').textContent = CONFIG.topBar.countdownLabel;
    document.getElementById('heroBadge').textContent = CONFIG.hero.badge;
    document.getElementById('heroTitle').innerHTML = buildWordAnimatedTitle(
      CONFIG.hero.headlineBefore,
      CONFIG.hero.headlineAccent,
      CONFIG.hero.headlineAfter
    );
    document.getElementById('heroSubtitle').textContent = CONFIG.hero.subtitle;
    document.getElementById('heroCtaBtn').textContent = modeCfg.heroCta;
    document.getElementById('heroSubNote').textContent = CONFIG.hero.subNote;

    const reelsWrap = document.getElementById('heroReels');
    reelsWrap.innerHTML = CONFIG.hero.videos
      .map((v, i) => {
        const mediaHtml = v.src
          ? `<video class="reel-media" autoplay muted loop playsinline preload="metadata" poster="${v.poster}"><source src="${v.src}" type="video/mp4" /></video>`
          : `<img class="reel-media" src="${v.poster}" alt="${v.title}" loading="${i < 2 ? 'eager' : 'lazy'}" />`;
        return `
          <button type="button" class="reel-card" data-hero-idx="${i}" aria-label="پخش ${v.title}">
            ${mediaHtml}
            <div class="reel-overlay">
              <span class="reel-tag">${v.tag}</span>
              <span class="reel-title">${v.title}</span>
            </div>
          </button>`;
      })
      .join('');

    reelsWrap.querySelectorAll('[data-hero-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = CONFIG.hero.videos[Number(btn.dataset.heroIdx)];
        openLightbox({
          title: item.title,
          categoryLabel: item.tag,
          poster: item.poster,
          video: item.src,
          desc: 'نمونه خروجی عمودی ۹:۱۶ ساخته‌شده با سیستم دوره‌ی موشن دیزاین.'
        });
      });
    });
  }

  function renderFeatures() {
    document.getElementById('featuresEyebrow').textContent = CONFIG.features.eyebrow;
    document.getElementById('featuresTitle').innerHTML =
      `${CONFIG.features.titleBefore}<span class="accent-leila">${CONFIG.features.titleAccent}</span>`;

    document.getElementById('featuresGrid').innerHTML = CONFIG.features.items
      .map(
        (f, i) => `
        <article class="glass-card feature-card reveal" style="transition-delay:${(i * 0.05).toFixed(2)}s">
          <div class="feature-icon" aria-hidden="true">${ICONS[f.icon] || ICONS.code}</div>
          <h3>${f.title}</h3>
          <p>${f.desc}</p>
        </article>`
      )
      .join('');
  }

  function renderGallery() {
    document.getElementById('galleryEyebrow').textContent = CONFIG.gallery.eyebrow;
    document.getElementById('galleryTitle').innerHTML =
      `${CONFIG.gallery.titleBefore}<span class="accent-leila">${CONFIG.gallery.titleAccent}</span>`;
    document.getElementById('gallerySub').textContent = CONFIG.gallery.subtitle;

    const filterWrap = document.getElementById('galleryFilters');
    filterWrap.innerHTML = CONFIG.gallery.categories
      .map(
        (cat) => `
        <button type="button" role="tab" aria-selected="${cat.id === activeCategory}" class="filter-btn ${cat.id === activeCategory ? 'active' : ''}" data-cat="${cat.id}">
          ${cat.label}
        </button>`
      )
      .join('');

    filterWrap.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        renderGallery();
      });
    });

    const filtered =
      activeCategory === 'all'
        ? CONFIG.gallery.items
        : CONFIG.gallery.items.filter((i) => i.category === activeCategory);

    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = filtered
      .map((item, i) => {
        const mediaHtml = item.video
          ? `<video class="reel-media lazy-video" muted loop playsinline preload="none" poster="${item.poster}" data-src="${item.video}"></video>`
          : `<img class="reel-media" src="${item.poster}" alt="${item.title}" loading="lazy" />`;

        return `
          <button type="button" class="gallery-card" style="animation-delay:${(i * 0.04).toFixed(2)}s" data-gid="${item.id}" aria-label="مشاهده ${item.title}">
            ${mediaHtml}
            <div class="gallery-play-badge" aria-hidden="true">${ICONS.play}</div>
            <div class="reel-overlay">
              <span class="reel-tag">${item.categoryLabel}</span>
              <span class="reel-title">${item.title}</span>
            </div>
          </button>`;
      })
      .join('');

    grid.querySelectorAll('[data-gid]').forEach((card) => {
      const item = CONFIG.gallery.items.find((x) => x.id === card.dataset.gid);
      const vid = card.querySelector('video');

      if (vid) {
        const startPreview = () => {
          if (!vid.src && vid.dataset.src) vid.src = vid.dataset.src;
          vid.play().catch(() => {});
        };
        const stopPreview = () => {
          vid.pause();
          vid.currentTime = 0;
        };
        card.addEventListener('mouseenter', startPreview);
        card.addEventListener('mouseleave', stopPreview);
        card.addEventListener('touchstart', startPreview, { passive: true });
      }

      card.addEventListener('click', () => openLightbox(item));
    });
  }

  function renderTimeline() {
    document.getElementById('timelineEyebrow').textContent = CONFIG.timeline.eyebrow;
    document.getElementById('timelineTitle').innerHTML =
      `${CONFIG.timeline.titleBefore}<span class="accent-leila">${CONFIG.timeline.titleAccent}</span>`;

    document.getElementById('timelineList').innerHTML = CONFIG.timeline.steps
      .map(
        (s) => `
        <article class="glass-card step-card reveal">
          <div class="step-num">${toFaDigits(s.num)}</div>
          <div>
            <div class="step-top">
              <h3 class="step-title">${s.title}</h3>
              <span class="step-duration">${toFaDigits(s.duration)}</span>
            </div>
            <p class="step-desc">${s.desc}</p>
            <div class="prompt-chip">
              <span class="prompt-chip-label">تو می‌نویسی:</span>
              <span class="prompt-chip-text">«${s.prompt}»</span>
            </div>
          </div>
        </article>`
      )
      .join('');
  }

  function renderValueStack() {
    document.getElementById('stackEyebrow').textContent = CONFIG.valueStack.eyebrow;
    document.getElementById('stackTitle').innerHTML =
      `${CONFIG.valueStack.titleBefore}<span class="accent-leila">${CONFIG.valueStack.titleAccent}</span>`;

    document.getElementById('stackList').innerHTML = CONFIG.valueStack.items
      .map((item, i) => {
        const numericMatch = String(item.value).match(/^\d+$/);
        const counterAttr = numericMatch ? `data-count-target="${numericMatch[0]}"` : '';
        return `
          <article class="glass-card stack-item reveal" style="transition-delay:${(i * 0.04).toFixed(2)}s">
            <div class="stack-num" ${counterAttr}>${toFaDigits(item.value)}</div>
            <div>
              <h3>${item.title}</h3>
              <p>${item.desc}</p>
            </div>
          </article>`;
      })
      .join('');
  }

  function renderPricing() {
    const modeCfg = CONFIG.modes[getActiveMode()];
    const p = CONFIG.pricing;

    document.getElementById('pricingEyebrow').textContent = p.eyebrow;
    document.getElementById('pricingTitle').textContent = p.title;
    document.getElementById('pricingCapacity').textContent = toFaDigits(p.capacityBadge);
    document.getElementById('pricingOriginal').textContent = toFaDigits(p.originalPrice);
    document.getElementById('pricingSale').textContent = toFaDigits(p.salePrice);
    document.getElementById('pricingCurrency').textContent = p.currency;
    document.getElementById('pricingCtaBtn').textContent = modeCfg.pricingCta;
    document.getElementById('pricingNote').textContent = p.note;

    document.getElementById('pricingChecks').innerHTML = p.checks
      .map(
        (c) => `
        <li>
          <span class="check-icon" aria-hidden="true">${ICONS.check}</span>
          <span>${toFaDigits(c)}</span>
        </li>`
      )
      .join('');
  }

  function renderInstructor() {
    const inst = CONFIG.instructor;
    const avatar = document.getElementById('instructorAvatar');
    avatar.innerHTML = inst.photo
      ? `<img src="${inst.photo}" alt="${inst.name}" loading="lazy" />`
      : `<span>${inst.photoPlaceholder}</span><span style="font-size:11px;color:var(--muted);margin-top:6px;">عکس مدرس در content.json</span>`;

    document.getElementById('instructorEyebrow').textContent = inst.eyebrow;
    document.getElementById('instructorName').textContent = inst.name;
    document.getElementById('instructorRole').textContent = inst.role;
    document.getElementById('instructorBio').innerHTML = inst.bio.map((line) => `<p style="margin:0;">${line}</p>`).join('');

    const followersEl = document.getElementById('instructorFollowers');
    if (/^\d+$/.test(String(inst.followersCount))) {
      followersEl.dataset.countTarget = inst.followersCount;
    }
    followersEl.textContent = toFaDigits(inst.followersCount);
    document.getElementById('instructorFollowersLabel').textContent = inst.followersLabel;

    const igLink = document.getElementById('instructorIgLink');
    igLink.href = CONFIG.brand.instagramUrl;
    igLink.textContent = `@${CONFIG.brand.instagramHandle}`;

    document.getElementById('testimonialsTitle').textContent = inst.testimonialsTitle;
    document.getElementById('testimonialsPlaceholder').textContent = inst.testimonialsPlaceholder;

    const tGrid = document.getElementById('testimonialsGrid');
    if (inst.testimonials && inst.testimonials.length > 0) {
      tGrid.innerHTML = inst.testimonials
        .map((src, i) => `<img src="${src}" alt="نظر شاگرد ${toFaDigits(i + 1)}" style="border-radius:12px;border:1px solid var(--line);width:100%;" loading="lazy" />`)
        .join('');
    } else {
      tGrid.innerHTML = [1, 2, 3]
        .map((n) => `<div class="testimonial-slot">جای اسکرین‌شات نظر شاگرد ${toFaDigits(n)}</div>`)
        .join('');
    }
  }

  function renderFaq() {
    document.getElementById('faqEyebrow').textContent = CONFIG.faq.eyebrow;
    document.getElementById('faqTitle').innerHTML =
      `${CONFIG.faq.titleBefore}<span class="accent-leila">${CONFIG.faq.titleAccent}</span>`;

    const list = document.getElementById('faqList');
    list.innerHTML = CONFIG.faq.items
      .map(
        (item, i) => `
        <div class="glass-card faq-item ${i === 0 ? 'open' : ''}">
          <button type="button" class="faq-trigger" aria-expanded="${i === 0}">
            <span>${item.q}</span>
            <span class="faq-chevron" aria-hidden="true">${ICONS.chevron}</span>
          </button>
          <div class="faq-body">
            <div class="faq-body-inner">${item.a}</div>
          </div>
        </div>`
      )
      .join('');

    list.querySelectorAll('.faq-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const isOpen = item.classList.contains('open');
        list.querySelectorAll('.faq-item').forEach((el) => {
          el.classList.remove('open');
          el.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  function renderFinalAndFooter() {
    const modeCfg = CONFIG.modes[getActiveMode()];
    document.getElementById('finalCtaTitle').innerHTML =
      `${CONFIG.finalCta.titleBefore}<span class="accent-leila">${CONFIG.finalCta.titleAccent}</span>`;
    document.getElementById('finalCtaSub').textContent = CONFIG.finalCta.subtitle;
    document.getElementById('finalCtaBtn').textContent = modeCfg.finalCta;
    document.getElementById('mobileStickyBtn').textContent = modeCfg.mobileStickyCta;
    document.getElementById('siteFooter').textContent = CONFIG.footer.text;
  }

  /* Lightbox */
  function openLightbox(item) {
    const wrap = document.getElementById('lightboxMediaWrap');
    if (item.video) {
      wrap.innerHTML = `<video controls autoplay playsinline poster="${item.poster}" style="width:100%;height:100%;object-fit:cover;"><source src="${item.video}" type="video/mp4" /></video>`;
    } else {
      wrap.innerHTML = `<img src="${item.poster}" alt="${item.title}" style="width:100%;height:100%;object-fit:cover;" /><div style="position:absolute;bottom:12px;inset-inline:12px;padding:8px 12px;border-radius:10px;background:rgba(10,9,13,0.82);border:1px solid var(--line);font-size:12px;color:var(--orange-hi);text-align:center;">مسیر فایل MP4 این سبک را در content.json اضافه کن تا با صدا پخش شود.</div>`;
    }
    document.getElementById('lightboxTag').textContent = item.categoryLabel;
    document.getElementById('lightboxTitle').textContent = item.title;
    document.getElementById('lightboxDesc').textContent = item.desc;
    document.getElementById('lightboxModal').classList.add('open');
  }

  function closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    const vid = modal.querySelector('video');
    if (vid) vid.pause();
    modal.classList.remove('open');
  }

  /* Waitlist Modal */
  function openWaitlistModal() {
    const wl = CONFIG.modes.waitlist;
    document.getElementById('waitlistModalTitle').textContent = wl.modalTitle;
    document.getElementById('waitlistModalSub').textContent = wl.modalSubtitle;
    document.getElementById('waitlistFormView').style.display = 'block';
    document.getElementById('waitlistSuccessView').style.display = 'none';
    document.getElementById('waitlistError').style.display = 'none';
    document.getElementById('waitlistModal').classList.add('open');
  }

  function closeWaitlistModal() {
    document.getElementById('waitlistModal').classList.remove('open');
  }

  /* Scroll Reveal & Number Counters */
  function setupObservers() {
    const reveals = document.querySelectorAll('.reveal');
    if (prefersReduced() || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('in-view'));
      return;
    }

    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    reveals.forEach((el) => revealObs.observe(el));

    const counterEls = document.querySelectorAll('[data-count-target]');
    const counterObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number(el.dataset.countTarget);
          const start = performance.now();
          const duration = 900;
          const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = toFaDigits(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          counterObs.unobserve(el);
        });
      },
      { threshold: 0.4 }
    );
    counterEls.forEach((el) => counterObs.observe(el));
  }

  function wireEvents() {
    document.getElementById('heroCtaBtn').addEventListener('click', () => handlePrimaryAction('hero'));
    document.getElementById('pricingCtaBtn').addEventListener('click', () => handlePrimaryAction('pricing'));
    document.getElementById('finalCtaBtn').addEventListener('click', () => handlePrimaryAction('final'));
    document.getElementById('mobileStickyBtn').addEventListener('click', () => handlePrimaryAction('sticky'));

    document.getElementById('closeLightboxBtn').addEventListener('click', closeLightbox);
    document.getElementById('lightboxModal').addEventListener('click', (e) => {
      if (e.target.id === 'lightboxModal') closeLightbox();
    });

    document.getElementById('closeWaitlistBtn').addEventListener('click', closeWaitlistModal);
    document.getElementById('waitlistDoneBtn').addEventListener('click', closeWaitlistModal);
    document.getElementById('waitlistModal').addEventListener('click', (e) => {
      if (e.target.id === 'waitlistModal') closeWaitlistModal();
    });

    document.getElementById('waitlistForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('wlName').value.trim();
      const phone = document.getElementById('wlPhone').value.trim();
      const ig = document.getElementById('wlIg').value.trim();
      const err = document.getElementById('waitlistError');

      if (!name || phone.length < 10 || !ig) {
        err.textContent = 'لطفاً نام، شماره‌ی معتبر و آیدی اینستاگرام رو کامل وارد کن.';
        err.style.display = 'block';
        return;
      }

      err.style.display = 'none';
      try {
        const list = JSON.parse(localStorage.getItem('md_waitlist') || '[]');
        list.push({ name, phone, ig, at: new Date().toISOString() });
        localStorage.setItem('md_waitlist', JSON.stringify(list));
      } catch (_) {}

      document.getElementById('waitlistSuccessMsg').textContent =
        `${name} عزیز، به محض باز شدن پیش‌فروش به آیدی ${ig} و شماره‌ی ${toFaDigits(phone)} اطلاع می‌دیم.`;
      document.getElementById('waitlistFormView').style.display = 'none';
      document.getElementById('waitlistSuccessView').style.display = 'block';
      showToast('ثبت‌نام در لیست انتظار انجام شد');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closeWaitlistModal();
      }
    });
  }

  async function init() {
    try {
      if (window.__INLINE_CONFIG__) {
        CONFIG = window.__INLINE_CONFIG__;
      } else {
        const res = await fetch('content.json');
        CONFIG = await res.json();
      }
    } catch (_) {
      showToast('خطا در بارگذاری content.json');
      return;
    }

    renderHero();
    renderFeatures();
    renderGallery();
    renderTimeline();
    renderValueStack();
    renderPricing();
    renderInstructor();
    renderFaq();
    renderFinalAndFooter();
    startCountdown();
    wireEvents();
    setupObservers();
    setupScrollMotion();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
