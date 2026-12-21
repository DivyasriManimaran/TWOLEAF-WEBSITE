// Two Leaf Engineering — shared front-end behavior
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- page loader ---------- */
  const loader = document.getElementById('pageLoader');
  if (loader) {
    // The homepage carries the full "logo + company name" intro splash
    // (class="splash"). It holds for 1.5 seconds on a fresh visit, then
    // stays quick for the rest of the browsing session so navigating
    // back to Home later doesn't force the wait again.
    const isSplash = loader.classList.contains('splash');
    const introAlreadyShown = isSplash && sessionStorage.getItem('tlIntroShown') === '1';
    const holdMs = (isSplash && !introAlreadyShown) ? 1500 : 250;
    // measured from when the page started loading, so the splash is visible
    // for ~1.5s in total (not 1.5s *after* a slow load finishes)
    const minDelay = () => Math.max(0, holdMs - performance.now());

    let dismissed = false;
    function hideLoader(){
      if (dismissed) return;
      dismissed = true;
      loader.classList.add('hidden');
      if (isSplash) sessionStorage.setItem('tlIntroShown', '1');
    }
    window.addEventListener('load', () => setTimeout(hideLoader, minDelay()));
    // fallback in case 'load' already fired before this script ran
    setTimeout(hideLoader, holdMs + 800);
  }

  /* ---------- clients strip: two lanes, tap a logo to pause / tap again to run ---------- */
  const clientsMarquee = document.getElementById('clientsMarquee');
  if (clientsMarquee) {
    const hintText = clientsMarquee.querySelector('.hint-text');

    // Build each lane: repeat its logos until one set is wider than the strip,
    // then duplicate that set so translateX(-50%) loops with no visible jump.
    clientsMarquee.querySelectorAll('.clients-track').forEach((track) => {
      const originals = Array.from(track.children);
      const need = clientsMarquee.clientWidth * 1.2;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const setWidth = () => originals.reduce((w, el) => w + el.offsetWidth + gap, 0);
      let setItems = originals.slice();
      let width = setWidth();
      while (width && width < need) {
        originals.forEach((el) => setItems.push(el.cloneNode(true)));
        width += setWidth();
      }
      setItems.slice(originals.length).forEach((el) => track.appendChild(el));
      const all = Array.from(track.children);
      all.forEach((el) => {
        const copy = el.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.tabIndex = -1;
        track.appendChild(copy);
      });
      // Medium, constant speed (~110px per second) whatever the number of logos
      const loopWidth = track.scrollWidth / 2;
      if (loopWidth) track.style.animationDuration = Math.max(15, loopWidth / 110) + 's';
    });

    function setPaused(paused, activeLogo){
      clientsMarquee.classList.toggle('is-paused', paused);
      clientsMarquee.querySelectorAll('.client-logo.is-active').forEach((el) => {
        el.classList.remove('is-active');
        el.setAttribute('aria-pressed', 'false');
      });
      if (paused && activeLogo) {
        activeLogo.classList.add('is-active');
        activeLogo.setAttribute('aria-pressed', 'true');
      }
      if (hintText) hintText.innerHTML = paused
        ? 'Paused &middot; tap again to resume'
        : 'Tap any logo to pause &middot; tap again to resume';
    }

    clientsMarquee.addEventListener('click', (e) => {
      const logo = e.target.closest('.client-logo');
      if (!logo) return;
      const paused = clientsMarquee.classList.contains('is-paused');
      // Tap while running -> freeze and spotlight that logo.
      // Tap while frozen  -> resume (tapping a different logo just resumes too).
      setPaused(!paused, logo);
    });
  }

  /* ---------- open services.html#section directly on that service ---------- */
  if (location.hash.length > 1) {
    const goToHash = () => {
      let target = null;
      try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
      if (target) target.scrollIntoView({ behavior: 'auto', block: 'start' });
    };
    window.addEventListener('load', () => setTimeout(goToHash, 350));
    setTimeout(goToHash, 700);
  }

  /* ---------- scroll progress bar ---------- */
  const progress = document.getElementById('scrollProgress');
  function updateProgress(){
    if (!progress) return;
    const h = document.documentElement;
    const scrolled = (h.scrollTop) / (h.scrollHeight - h.clientHeight) * 100;
    progress.style.width = (isFinite(scrolled) ? scrolled : 0) + '%';
  }

  /* ---------- header shrink + back-to-top visibility ---------- */
  const header = document.querySelector('header.site-header');
  const backToTop = document.getElementById('backToTop');
  function onScroll(){
    const y = window.scrollY;
    if (header) header.classList.toggle('shrink', y > 40);
    if (backToTop) backToTop.classList.toggle('show', y > 500);
    updateProgress();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backToTop) {
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* ---------- mobile nav ---------- */
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('nav.nav-links');
  const navOverlay = document.querySelector('.nav-overlay');
  function closeMenu(){
    navLinks && navLinks.classList.remove('open');
    navOverlay && navOverlay.classList.remove('show');
  }
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      navLinks.classList.toggle('open');
      navOverlay && navOverlay.classList.toggle('show');
    });
  }
  navOverlay && navOverlay.addEventListener('click', closeMenu);
  navLinks && navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

  /* ---------- active nav link ---------- */
  const current = (location.pathname.split('/').pop() || 'index.html');
  document.querySelectorAll('nav.nav-links a[href]').forEach(a => {
    const href = a.getAttribute('href');
    if (href === current || (current === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });

  /* ---------- fade-up reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in'));
  }

  /* ---------- animated counters ---------- */
  const counters = document.querySelectorAll('[data-count]');
  if (counters.length) {
    const runCounter = (el) => {
      const target = parseInt(el.getAttribute('data-count'), 10) || 0;
      const suffix = el.getAttribute('data-suffix') || '';
      const duration = 1400;
      const start = performance.now();
      function tick(now){
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(eased * target) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const cio = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) { runCounter(entry.target); cio.unobserve(entry.target); }
        });
      }, { threshold: 0.6 });
      counters.forEach(el => cio.observe(el));
    } else {
      counters.forEach(runCounter);
    }
  }

  /* ---------- photo carousels (service "animation" panels) ---------- */
  document.querySelectorAll('.carousel').forEach((carousel) => {
    const slides = Array.from(carousel.querySelectorAll('.slide'));
    const dotsWrap = carousel.querySelector('.carousel-dots');
    if (!slides.length) return;
    let idx = 0;
    let timer = null;

    if (dotsWrap) {
      slides.forEach((_, i) => {
        const b = document.createElement('button');
        if (i === 0) b.classList.add('active');
        b.setAttribute('aria-label', 'Show photo ' + (i + 1));
        b.addEventListener('click', () => show(i, true));
        dotsWrap.appendChild(b);
      });
    }

    function show(next, userTriggered){
      slides[idx].classList.remove('active');
      if (dotsWrap) dotsWrap.children[idx].classList.remove('active');
      idx = (next + slides.length) % slides.length;
      slides[idx].classList.add('active');
      if (dotsWrap) dotsWrap.children[idx].classList.add('active');
      if (userTriggered) restart();
    }
    function advance(){ show(idx + 1); }
    function restart(){
      if (timer) clearInterval(timer);
      timer = setInterval(advance, 2000); // 2s per photo, synced with the CSS Ken Burns animation
    }
    restart();
    carousel.addEventListener('mouseenter', () => timer && clearInterval(timer));
    carousel.addEventListener('mouseleave', restart);
  });

  /* ---------- contact form (EmailJS) ---------- */
  // Replace these three values with your EmailJS credentials from
  // https://dashboard.emailjs.com/
  const EMAILJS_PUBLIC_KEY = 'TCFaDGuwafb3_KvON';
  const EMAILJS_SERVICE_ID = 'service_egqa058';
  const EMAILJS_TEMPLATE_ID = 'template_laamd1z';

  const form = document.getElementById('contactForm');
  if (form) {
    const statusEl = document.getElementById('formStatus');
    const submitBtn = document.getElementById('submitBtn');
    const emailjsReady =
      typeof emailjs !== 'undefined' &&
      EMAILJS_PUBLIC_KEY !== 'YOUR_PUBLIC_KEY' &&
      EMAILJS_SERVICE_ID !== 'YOUR_SERVICE_ID' &&
      EMAILJS_TEMPLATE_ID !== 'YOUR_TEMPLATE_ID';

    if (emailjsReady) {
      emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      submitBtn.disabled = true;
      statusEl.className = '';
      statusEl.textContent = 'Sending...';

      const payload = {
        name: document.getElementById('name').value.trim(),
        company: document.getElementById('company').value.trim(),
        email: document.getElementById('email').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        message: document.getElementById('message').value.trim()
      };

      // Best-effort: also save a copy to the site's own database via the
      // backend. This never blocks the email below — if the backend/API
      // isn't reachable (e.g. static hosting with no server running),
      // the enquiry still gets emailed directly.
      fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => {});

      // Send enquiry email via EmailJS
      try {
        if (!emailjsReady) {
          throw new Error('EmailJS credentials are not configured yet.');
        }

        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
          name: payload.name,
          company: payload.company || '-',
          email: payload.email,
          phone: payload.phone || '-',
          message: payload.message,
          to_email: 'twoleafengineering@gmail.com'
        });

        statusEl.className = 'ok';
        statusEl.textContent = 'Enquiry sent, we will get back to you shortly.';
        form.reset();
      } catch (err) {
        statusEl.className = 'err';
        statusEl.textContent = 'Could not send right now. Please email twoleafengineering@gmail.com directly.';
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  /* ---------- certificate lightbox (click to enlarge) ---------- */
  const lightbox = document.getElementById('lightbox');
  if (lightbox) {
    const lightboxImg = lightbox.querySelector('img');
    const lightboxClose = lightbox.querySelector('.lightbox-close');
    function openLightbox(src, alt){
      lightboxImg.src = src;
      lightboxImg.alt = alt || '';
      lightbox.classList.add('show');
      document.body.style.overflow = 'hidden';
    }
    function closeLightbox(){
      lightbox.classList.remove('show');
      document.body.style.overflow = '';
    }
    document.querySelectorAll('.cert-media').forEach((media) => {
      const img = media.querySelector('img');
      if (!img) return;
      media.addEventListener('click', () => openLightbox(img.src, img.alt));
    });
    lightboxClose && lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });
  }

  /* ---------- footer year ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
