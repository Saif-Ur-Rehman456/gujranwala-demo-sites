/* ==========================================================================
   Hayat Dental & Skin Clinic — interactions and motion
   Shared motion system with the Noor Studio page, adapted for the clinic.
   - Respects prefers-reduced-motion
   - Never blocks or hijacks native scroll
   - All content stays visible if GSAP fails to load
   ========================================================================== */
(function () {
  'use strict';

  const root = document.documentElement;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReduced = reduceQuery.matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (!hasGSAP || prefersReduced) root.classList.remove('will-animate');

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
     Before / after progress (native scroller on mobile, pinned on desktop)
     ------------------------------------------------------------------------ */
  const gallery = document.querySelector('.gallery');
  const galleryScroller = document.querySelector('.gallery__scroller');
  const galleryTrack = document.querySelector('.gallery__track');
  const galleryHint = document.querySelector('[data-gallery-hint]');
  const galleryBar = document.querySelector('[data-gallery-bar]');
  const galleryCount = document.querySelector('[data-gallery-count]');
  const looks = Array.from(document.querySelectorAll('.look'));
  const defaultHint = galleryHint ? galleryHint.textContent : '';
  const defaultRegionLabel = galleryScroller ? galleryScroller.getAttribute('aria-label') : '';
  let nativeRaf = 0;

  const clamp01 = (value) => Math.min(1, Math.max(0, value));

  const setGalleryProgress = (value) => {
    const p = clamp01(Number(value) || 0);
    if (galleryBar) galleryBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (galleryCount && looks.length) {
      const index = Math.round(p * (looks.length - 1)) + 1;
      galleryCount.textContent = String(index).padStart(2, '0');
    }
  };

  const updateNativeGallery = () => {
    if (!gallery || !galleryScroller) return;
    if (gallery.classList.contains('is-pinned')) return;
    const max = galleryScroller.scrollWidth - galleryScroller.clientWidth;
    setGalleryProgress(max > 0 ? galleryScroller.scrollLeft / max : 0);
  };

  if (galleryScroller) {
    galleryScroller.addEventListener('scroll', () => {
      window.cancelAnimationFrame(nativeRaf);
      nativeRaf = window.requestAnimationFrame(updateNativeGallery);
    }, { passive: true });
    window.addEventListener('resize', updateNativeGallery, { passive: true });
    updateNativeGallery();
  }

  /* ------------------------------------------------------------------------
     GSAP motion
     ------------------------------------------------------------------------ */
  if (!hasGSAP || prefersReduced) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ overwrite: 'auto' });

  /* Hero intro ------------------------------------------------------------- */
  const hero = document.querySelector('.hero');
  if (hero) {
    const heroLines = gsap.utils.toArray('.hero__title .line > span');
    const heroFades = gsap.utils.toArray('.hero [data-hero="fade"]');
    const heroImg = hero.querySelector('.hero__figure img');

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => root.classList.remove('will-animate')
    });

    if (heroLines.length) {
      gsap.set(heroLines, { y: 0, yPercent: 112 });
      tl.to(heroLines, { yPercent: 0, duration: 1.05, ease: 'power4.out', stagger: 0.1 }, 0.05);
    }
    if (heroImg) {
      tl.fromTo(heroImg, { scale: 1.06 }, { scale: 1, duration: 1.8, ease: 'power2.out' }, 0.05);
    }
    if (heroFades.length) {
      tl.fromTo(heroFades, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power2.out' }, 0.45);
    }
  }

  /* Scroll-triggered line reveals ----------------------------------------- */
  gsap.utils.toArray('.lines').forEach((heading) => {
    if (heading.closest('.hero')) return;
    const lines = heading.querySelectorAll('.line > span');
    if (!lines.length) return;
    gsap.set(lines, { yPercent: 112 });
    ScrollTrigger.create({
      trigger: heading,
      start: 'top 86%',
      once: true,
      onEnter: () => {
        gsap.to(lines, { yPercent: 0, duration: 1.05, ease: 'power4.out', stagger: 0.09 });
      }
    });
  });

  /* Scroll-triggered fades ------------------------------------------------- */
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    if (el.closest('.hero')) return;
    gsap.set(el, { autoAlpha: 0, y: 22 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' });
      }
    });
  });

  gsap.utils.toArray('[data-reveal-group]').forEach((group) => {
    const children = Array.from(group.children);
    if (!children.length) return;
    gsap.set(children, { autoAlpha: 0, y: 18 });
    ScrollTrigger.create({
      trigger: group,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        gsap.to(children, { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.1 });
      }
    });
  });

  /* Image mask reveals ------------------------------------------------------ */
  gsap.utils.toArray('[data-mask]').forEach((el) => {
    gsap.set(el, { clipPath: 'inset(0 0 100% 0)' });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        gsap.to(el, { clipPath: 'inset(0 0 0% 0)', duration: 1.05, ease: 'power3.out' });
      }
    });
  });

  /* Responsive motion: parallax, ticker, pinned before/after --------------- */
  const mm = gsap.matchMedia();

  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.utils.toArray('[data-parallax]').forEach((el) => {
      const amount = Math.min(Math.abs(parseFloat(el.dataset.parallax) || 4), 4.5);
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

    const ghost = document.querySelector('.interlude__ghost');
    if (ghost) {
      gsap.fromTo(ghost,
        { yPercent: 10 },
        {
          yPercent: -9,
          ease: 'none',
          scrollTrigger: {
            trigger: ghost.closest('.interlude'),
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7
          }
        }
      );
    }
  });

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const marquee = document.querySelector('.marquee');
    const track = document.querySelector('.marquee__track');
    if (!marquee || !track) return;

    const tween = gsap.to(track, { xPercent: -50, duration: 48, ease: 'none', repeat: -1 });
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

  mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
    if (!gallery || !galleryScroller || !galleryTrack || !looks.length) return;

    gallery.classList.add('is-pinned');
    galleryScroller.removeAttribute('tabindex');
    galleryScroller.setAttribute('aria-label', 'Before and after gallery. Keep scrolling to move sideways through the four sample pairs.');
    if (galleryHint) galleryHint.textContent = 'Keep scrolling — the pairs move sideways';

    const distance = () => Math.max(0, galleryTrack.scrollWidth - window.innerWidth);

    gsap.to(galleryTrack, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: gallery,
        start: 'top top',
        end: () => '+=' + Math.max(distance() + Math.round(window.innerHeight * 0.25), Math.round(window.innerHeight)),
        pin: true,
        scrub: 0.7,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => setGalleryProgress(self.progress),
        onRefresh: (self) => setGalleryProgress(self.progress)
      }
    });

    ScrollTrigger.refresh();

    return () => {
      gallery.classList.remove('is-pinned');
      galleryScroller.setAttribute('tabindex', '0');
      if (defaultRegionLabel) galleryScroller.setAttribute('aria-label', defaultRegionLabel);
      if (galleryHint) galleryHint.textContent = defaultHint;
      setGalleryProgress(0);
    };
  });

  /* Keep trigger positions accurate after fonts and on full load ----------- */
  const refresh = () => {
    ScrollTrigger.refresh();
    updateNativeGallery();
  };
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => window.setTimeout(refresh, 60)).catch(() => {});
  }
  window.addEventListener('load', () => window.setTimeout(refresh, 80), { once: true });

  reduceQuery.addEventListener('change', () => {
    prefersReduced = reduceQuery.matches;
    if (prefersReduced) root.classList.remove('will-animate');
  });
})();
