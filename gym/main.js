/* ==========================================================================
   LOHA CrossFit & MMA — interactions and motion
   - Header state and mobile menu work on their own.
   - GSAP loads after the first paint (so it never delays the hero photo).
   - The hero intro plays first; ScrollTrigger loads after it and drives the
     scroll reveals, image masks, band parallax and the ticker.
   - Respects prefers-reduced-motion, never blocks native scroll, and keeps
     all content visible if a script fails to load.
   ========================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = reduceQuery.matches;

  if (prefersReduced) root.classList.remove('will-animate');
  reduceQuery.addEventListener('change', () => {
    prefersReduced = reduceQuery.matches;
    if (prefersReduced) root.classList.remove('will-animate');
  });

  /* ------------------------------------------------------------------------
     Header state
     ------------------------------------------------------------------------ */
  const header = document.getElementById('site-header');
  if (header) {
    const setHeaderState = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    setHeaderState();
    window.addEventListener('scroll', setHeaderState, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */
  const body = document.body;
  const menu = document.getElementById('mobile-menu');
  const menuToggle = document.querySelector('.menu-toggle');
  const logo = document.querySelector('.logo');
  const headerCta = document.querySelector('.header-cta');
  let menuOpen = false;

  if (menu && menuToggle) {
    const menuLinks = Array.from(menu.querySelectorAll('a'));
    const desktopQuery = window.matchMedia('(min-width: 1024px)');

    const focusableInMenu = () => {
      const list = [menuToggle];
      if (logo) list.push(logo);
      if (headerCta) list.push(headerCta);
      list.push(...menuLinks);
      return list.filter((el) => el && !el.hasAttribute('disabled'));
    };

    const openMenu = () => {
      menuOpen = true;
      menu.classList.add('is-open');
      menu.removeAttribute('inert');
      menu.setAttribute('aria-hidden', 'false');
      menuToggle.setAttribute('aria-expanded', 'true');
      menuToggle.setAttribute('aria-label', 'Close menu');
      body.classList.add('menu-open');
      window.setTimeout(() => {
        if (menuOpen && menuLinks[0]) menuLinks[0].focus({ preventScroll: true });
      }, 180);
    };

    const closeMenu = (returnFocus) => {
      if (!menuOpen) return;
      menuOpen = false;
      menu.classList.remove('is-open');
      menu.setAttribute('inert', '');
      menu.setAttribute('aria-hidden', 'true');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open menu');
      body.classList.remove('menu-open');
      if (returnFocus) menuToggle.focus({ preventScroll: true });
    };

    menuToggle.addEventListener('click', () => (menuOpen ? closeMenu(true) : openMenu()));

    menuLinks.forEach((link) => {
      link.addEventListener('click', () => closeMenu(false));
    });

    if (logo) logo.addEventListener('click', () => closeMenu(false));
    if (headerCta) headerCta.addEventListener('click', () => closeMenu(false));

    document.addEventListener('keydown', (event) => {
      if (!menuOpen) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusables = focusableInMenu();
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!focusables.includes(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    });

    const handleDesktop = (event) => {
      if (event.matches) closeMenu(false);
    };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', handleDesktop);
    else if (desktopQuery.addListener) desktopQuery.addListener(handleDesktop);
  }

  /* ------------------------------------------------------------------------
     Motion bootstrap
     ------------------------------------------------------------------------ */
  if (prefersReduced) return;

  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });

  const fail = () => root.classList.remove('will-animate');

  // Two frames after the load event guarantee the first view has been painted
  // (hero title and photo) before any motion script is fetched or evaluated.
  const afterFirstPaint = (fn) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => window.setTimeout(fn, 120));
    });
  };

  const bootMotion = () => {
    loadScript('assets/vendor/gsap.min.js')
      .then(() => {
        const heroDone = startHero();
        return heroDone.then(() => loadScript('assets/vendor/ScrollTrigger.min.js'));
      })
      .then(() => startScroll())
      .catch(fail);
  };

  if (document.readyState === 'complete') afterFirstPaint(bootMotion);
  else window.addEventListener('load', () => afterFirstPaint(bootMotion), { once: true });

  /* Hero intro — GSAP core only ------------------------------------------- */
  function startHero() {
    if (typeof window.gsap === 'undefined') {
      fail();
      return Promise.resolve();
    }
    const gsap = window.gsap;
    const hero = document.querySelector('.hero');
    if (!hero) {
      root.classList.remove('will-animate');
      return Promise.resolve();
    }

    const heroLines = gsap.utils.toArray('.hero__title .line > span');
    const heroFades = gsap.utils.toArray('.hero [data-hero="fade"]');
    const heroImg = hero.querySelector('.hero__figure img');

    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        root.classList.remove('will-animate');
        resolve();
      };

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: finish });

      if (heroLines.length) {
        gsap.set(heroLines, { y: 0, yPercent: 112 });
        tl.to(heroLines, { yPercent: 0, duration: 1.05, ease: 'power4.out', stagger: 0.1 }, 0.05);
      }
      if (heroImg) {
        tl.fromTo(heroImg, { scale: 1.08 }, { scale: 1, duration: 1.4, ease: 'power2.out' }, 0.05);
      }
      if (heroFades.length) {
        tl.fromTo(heroFades, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'power2.out' }, 0.35);
      }

      // Fallback in case a background tab or a stalled ticker pauses the timeline.
      window.setTimeout(() => {
        if (!settled) {
          tl.progress(1);
          finish();
        }
      }, 2600);
    });
  }

  /* Scroll motion — GSAP + ScrollTrigger ----------------------------------- */
  function startScroll() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
      fail();
      return;
    }
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({ overwrite: 'auto' });

    const vh = window.innerHeight;
    const alreadyInView = (el) => {
      const first = typeof el.getBoundingClientRect === 'function' ? el : el[0];
      return !!first && first.getBoundingClientRect().top < vh * 0.9;
    };

    // On-screen elements play straight away; everything below is set and
    // released as it reaches the viewport.
    const revealOnScroll = ({ el, trigger, from, to, onStart }) => {
      if (alreadyInView(el)) {
        if (onStart) onStart();
        gsap.set(el, from);
        gsap.to(el, { ...to, onComplete: () => gsap.set(el, { clearProps: 'transform,opacity,visibility,clipPath' }) });
        return;
      }
      gsap.set(el, from);
      ScrollTrigger.create({
        trigger: trigger || el,
        start: 'top 88%',
        once: true,
        onEnter: () => {
          if (onStart) onStart();
          gsap.to(el, { ...to, onComplete: () => gsap.set(el, { clearProps: 'transform,opacity,visibility,clipPath' }) });
        }
      });
    };

    // Line-by-line mask reveals for the big headings.
    gsap.utils.toArray('.lines').forEach((heading) => {
      if (heading.closest('.hero')) return;
      const lines = heading.querySelectorAll('.line > span');
      if (!lines.length) return;
      revealOnScroll({
        el: lines,
        trigger: heading,
        from: { yPercent: 112 },
        to: { yPercent: 0, duration: 1.05, ease: 'power4.out', stagger: 0.09 }
      });
    });

    // Soft fades for supporting copy and cards.
    gsap.utils.toArray('[data-reveal]').forEach((el) => {
      if (el.closest('.hero')) return;
      revealOnScroll({ el, from: { autoAlpha: 0, y: 20 }, to: { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' } });
    });

    gsap.utils.toArray('[data-reveal-group]').forEach((group) => {
      if (group.closest('.hero')) return;
      const children = Array.from(group.children);
      if (!children.length) return;
      revealOnScroll({
        el: children,
        trigger: group,
        from: { autoAlpha: 0, y: 18 },
        to: { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.1 }
      });
    });

    // Photo masks: clip-path opens from the bottom edge.
    gsap.utils.toArray('[data-mask]').forEach((el) => {
      revealOnScroll({
        el,
        from: { clipPath: 'inset(0 0 100% 0)' },
        to: { clipPath: 'inset(0 0 0% 0)', duration: 1.05, ease: 'power3.out' }
      });
    });

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray('[data-parallax]').forEach((el) => {
        const amount = Math.min(Math.abs(parseFloat(el.dataset.parallax) || 5), 6);
        const holder = el.closest('figure') || el.parentElement;
        gsap.fromTo(el,
          { yPercent: -amount, scale: 1.14 },
          {
            yPercent: amount,
            scale: 1.14,
            ease: 'none',
            scrollTrigger: { trigger: holder, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
          }
        );
      });

      const ghost = document.querySelector('.hero__ghost');
      if (ghost) {
        gsap.fromTo(ghost,
          { yPercent: 10 },
          {
            yPercent: -6,
            ease: 'none',
            scrollTrigger: { trigger: ghost.closest('.hero'), start: 'top top', end: 'bottom top', scrub: 0.7 }
          }
        );
      }
    });

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const marquee = document.querySelector('.marquee');
      const track = document.querySelector('.marquee__track');
      if (!marquee || !track) return;

      const tween = gsap.to(track, { xPercent: -50, duration: 36, ease: 'none', repeat: -1 });
      const slow = () => tween.timeScale(0.3);
      const normal = () => tween.timeScale(1);
      marquee.addEventListener('pointerenter', slow);
      marquee.addEventListener('pointerleave', normal);

      return () => {
        marquee.removeEventListener('pointerenter', slow);
        marquee.removeEventListener('pointerleave', normal);
        tween.kill();
      };
    });

    const refresh = () => ScrollTrigger.refresh();
    refresh();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.setTimeout(refresh, 60)).catch(() => {});
    }
    window.setTimeout(refresh, 400);
  }
})();
