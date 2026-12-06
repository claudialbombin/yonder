/*
 * Website behaviour: language switch, the live breathing demo, highlighting
 * the download for the visitor's system, and gentle reveal on scroll.
 */
(() => {
  const STORAGE_KEY = 'yonder-lang';
  const LANGS = ['en', 'es'];
  const dict = window.TRANSLATIONS;
  const root = document.documentElement;
  root.classList.add('js');

  // ---------------------------------------------------------------------
  // Operating system detection
  // ---------------------------------------------------------------------

  function detectOs() {
    const ua = navigator.userAgent || '';
    const platform =
      (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    const text = `${platform} ${ua}`.toLowerCase();
    if (/iphone|ipad|ipod|android/.test(text)) return null;
    if (/mac/.test(text)) return 'mac';
    if (/win/.test(text)) return 'windows';
    if (/linux|x11|cros/.test(text)) return 'linux';
    return null;
  }

  const os = detectOs();
  const OS_NAMES = { mac: 'macOS', windows: 'Windows', linux: 'Linux' };

  function highlightDownload() {
    if (!os) return;
    const card = document.querySelector(`.download-card[data-os="${os}"]`);
    if (!card) return;
    card.classList.add('is-recommended');
    const primary = card.querySelector('.button-primary');
    const hero = document.getElementById('hero-download');
    if (primary && hero) hero.href = primary.href;
  }

  // ---------------------------------------------------------------------
  // Breathing demo
  // ---------------------------------------------------------------------

  let breathing = null;

  function phaseLabels(lang) {
    const t = dict[lang];
    return [t.phase_in, t.phase_hold, t.phase_out, t.phase_hold];
  }

  function startBreathing(lang) {
    const container = document.getElementById('breathing');
    if (!container || !window.BoxBreathing) return;
    const { BoxBreathing } = window.BoxBreathing;
    breathing = new BoxBreathing(container, {
      labelEl: document.getElementById('phase-label'),
      labels: phaseLabels(lang),
    });
    breathing.start();
  }

  // ---------------------------------------------------------------------
  // Translations
  // ---------------------------------------------------------------------

  function initialLang() {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      saved = null;
    }
    return LANGS.includes(saved) ? saved : 'en';
  }

  function applyLang(lang) {
    const t = dict[lang];
    root.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const value = t[el.dataset.i18n];
      if (typeof value === 'string') el.replaceChildren(value);
    });

    document.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (attr && typeof t[key] === 'string') el.setAttribute(attr, t[key]);
      });
    });

    const heroLabel = document.getElementById('hero-download-label');
    if (heroLabel && os) heroLabel.replaceChildren(t.hero_download.replace('{os}', OS_NAMES[os]));

    if (breathing) breathing.setLabels(phaseLabels(lang));

    document.querySelectorAll('.lang [data-lang]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    });
  }

  function switchLang(lang) {
    if (!LANGS.includes(lang) || lang === root.lang) return;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (error) {
      // Private browsing may refuse storage; the switch still works.
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      applyLang(lang);
      return;
    }
    document.body.classList.add('is-switching');
    setTimeout(() => {
      applyLang(lang);
      document.body.classList.remove('is-switching');
    }, 300);
  }

  document.querySelectorAll('.lang [data-lang]').forEach((button) => {
    button.addEventListener('click', () => switchLang(button.dataset.lang));
  });

  // ---------------------------------------------------------------------
  // Scroll effects
  // ---------------------------------------------------------------------

  function revealOnScroll() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    items.forEach((el) => observer.observe(el));
  }

  const header = document.querySelector('.site-header');
  window.addEventListener(
    'scroll',
    () => header.classList.toggle('is-scrolled', window.scrollY > 8),
    { passive: true },
  );

  // ---------------------------------------------------------------------
  // Way back to the personal site
  // ---------------------------------------------------------------------

  // The personal site only links here from its Yonder project page, so a
  // visitor arriving from that origin (outside /yonder/) came from there.
  // The link back then returns to that page instead of the home page.
  const HOME_ORIGIN = 'https://claudialbombin.github.io';
  const HOME_URL = `${HOME_ORIGIN}/#`;
  const PROJECT_URL = `${HOME_ORIGIN}/#/works/yonder`;
  const SEEN_KEY = 'yonder-seen-project-page';

  function cameFromProjectPage() {
    try {
      const ref = new URL(document.referrer);
      return ref.origin === HOME_ORIGIN && !ref.pathname.startsWith('/yonder');
    } catch (error) {
      return false;
    }
  }

  function linkHome() {
    let seen = cameFromProjectPage();
    try {
      if (seen) localStorage.setItem(SEEN_KEY, '1');
      else seen = localStorage.getItem(SEEN_KEY) === '1';
    } catch (error) {
      // Without storage, only the current visit's referrer counts.
    }
    const target = seen ? PROJECT_URL : HOME_URL;
    document.querySelectorAll(`a[href="${HOME_ORIGIN}/"]`).forEach((a) => {
      a.setAttribute('href', target);
    });
  }

  // ---------------------------------------------------------------------

  linkHome();
  const lang = initialLang();
  highlightDownload();
  startBreathing(lang);
  applyLang(lang);
  revealOnScroll();
})();
