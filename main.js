/* Portfolio animations — GSAP + ScrollTrigger + Lenis
   Layer types (from the Figma layer map):
   intro   hero title/name/tagline, plays once on load
   float   decorative 3D objects, stickers, flowers: scroll parallax only
   reveal  photos, mockups, text blocks: slide up when scrolled into view
   pop     stickers and logos: bounce in
   title   big section titles: wipe up
   draw    the hand-drawn underline: draws left → right
   static  layers kept on top for correct stacking, no animation */
(() => {
  const canvas = document.getElementById('canvas');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const unit = () => canvas.clientWidth / 1435; // 1 design px in screen px
  const sectionScrollMargin = target => Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  const EYE = 'l038'; // the 3D eyeball in "PORT" — driven by eye.js
  window.addEventListener('pageshow', () => document.documentElement.classList.remove('leaving'));

  // The first eight descriptions are part of the artwork. Give phones a text
  // version in the same place, keyed to the original 1435 × 29660 frame.
  const reader = document.querySelector('.project-reader');
  if (reader?.showModal) {
    const panel = document.querySelector('.art-window--projects .art-panel');
    const projects = [
      {
        title: 'Kuman', y: 3890, height: 480, color: '#35080a', brand: true,
        overview: 'Kuman, short for Kue Mama Anti, is a home bakery selling traditional Indonesian snacks. Customers can put together a box for their event with help from Mama Anti.',
        brief: 'Capture Mama Anti’s warmth in a character illustration. Pair it with a playful logo inspired by vintage Japanese packaging to evoke the familiarity of homemade snacks.'
      },
      {
        title: 'Serabi Bu Tini', y: 5870, height: 485, color: '#19110b', brand: true,
        overview: 'Three generations in Purwokerto have grown up with Serabi Bu Tini. This research project gave the family business a consistent visual identity.',
        brief: 'Keep Bu Tini herself at the center of the identity. Combine the heritage of her serabi with a contemporary illustration style that customers can recognize across applications.'
      },
      {
        title: 'Zenith Academy', y: 8080, height: 487, color: '#141840', brand: true,
        overview: 'Zenith Academy helps university students and working professionals develop practical IT skills through training based on industry needs.',
        brief: 'Express progress and professional growth through a simple abstract mark. Explore a visual language for technology education beyond familiar symbols like books and graduation caps.'
      },
      {
        title: 'Swarakarya', y: 11688, height: 345, color: '#171719',
        overview: 'Swarakarya closed the 21st anniversary celebrations of Institut Teknologi Telkom Purwokerto. The event brought together cosplay, live music and sign language interpretation.',
        brief: 'Bring the cosplay theme to life with original illustrations for the stage, posters, tickets, digital invitations, animations and photo booth.'
      },
      {
        title: 'Pelepasan Angkatan 8 · SMAN 3 Cikampek', y: 14788, height: 348, color: '#291a13',
        overview: 'SMAN 3 Cikampek celebrated its eighth graduating class on May 28, 2024, with a ceremony inspired by the Indonesian archipelago.',
        brief: 'Carry the Nusantara theme from the entrance gate to the event banner, decorations and photo booth so the entire venue feels connected.'
      },
      {
        title: 'TC 26 Devs on Stage', y: 19383, height: 348, color: '#2f0b50',
        overview: 'Inspired by Tableau Conference, the event introduces product updates across Tableau, Tableau AI and MuleSoft through live presentations and demonstrations.',
        brief: 'Give the event a contemporary identity with restrained typography and simple compositions. Use subtle visual cues to suggest technological progress.'
      },
      {
        title: 'Indonesian Vizz Idol', y: 22565, height: 342, color: '#150332',
        overview: 'Zenith Academy’s national data analytics competition brings together university students from across Indonesia. I designed the visual identity for the final, including stage decorations, supporting materials and video assets.',
        brief: 'Turn the visual language of data into an event identity. Use charts, diagrams and numbers in clear compositions that connect the stage and screen graphics.'
      },
      {
        title: 'Bantu Daur × Egapngestu', y: 26385, height: 320, color: '#135527',
        overview: 'I collaborated with Bantu Daur, a community dedicated to recycling and waste management, to illustrate four recycling bins.',
        brief: 'Work with the existing bin shapes and make each category easy to identify. Distinct illustrations help people sort bottles, paper, plastic and mixed waste.'
      }
    ];
    for (const project of projects) {
      const button = document.createElement('button');
      button.type = 'button';
      button.lang = 'en';
      button.className = project.brand ? 'read-project read-project--brand' : 'read-project';
      button.style.top = (project.y / 29660 * 100) + '%';
      button.style.height = (project.height / 29660 * 100) + '%';
      button.style.setProperty('--shade', project.color);
      button.setAttribute('aria-haspopup', 'dialog');
      const label = document.createElement('span');
      label.textContent = 'Read overview ↗';
      button.append(project.title, label);
      button.addEventListener('click', () => {
        reader.querySelector('h2').textContent = project.title;
        const [overview, brief] = $$('p', reader);
        overview.textContent = project.overview;
        brief.textContent = project.brief;
        reader.showModal();
        reader.scrollTop = 0;
      });
      panel.append(button);
    }
    reader.addEventListener('click', event => {
      if (event.target !== reader) return;
      const { left, right, top, bottom } = reader.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) reader.close();
    });
    window.matchMedia('(max-width: 960px)').addEventListener('change', () => reader.close());
  }

  const dock = document.querySelector('.site-dock');
  if (dock) {
    const tray = dock.querySelector('.dock-tray');
    const toggle = dock.querySelector('.dock-toggle');
    const projectMenu = dock.querySelector('.dock-project-menu');
    const sections = $$('a[href^="#"]', dock).reverse().map(link => ({
      link,
      target: document.getElementById(link.hash.slice(1))
    })).filter(({ target }) => target);
    let activeLink;
    let frame;

    const scheduleSectionHighlight = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        const current = sections.find(({ target }) =>
          (atBottom && target.id === 'freelance') || target.getBoundingClientRect().top - sectionScrollMargin(target) <= 16
        )?.link;
        if (activeLink === current) return;
        activeLink?.removeAttribute('aria-current');
        current?.setAttribute('aria-current', 'location');
        activeLink = current;
      });
    };
    window.addEventListener('scroll', scheduleSectionHighlight, { passive: true });
    window.addEventListener('resize', scheduleSectionHighlight, { passive: true });
    scheduleSectionHighlight();

    const mobileDockOpen = () => toggle.getAttribute('aria-expanded') === 'true';
    const setMobileDock = open => {
      toggle.setAttribute('aria-expanded', String(open));
      if (!open) projectMenu.open = false;
    };
    toggle.addEventListener('click', () => setMobileDock(!mobileDockOpen()));
    dock.dataset.enhanced = '';
    toggle.hidden = false;

    document.addEventListener('click', event => {
      const outside = !dock.contains(event.target);
      const link = event.target.closest('.site-dock a');
      if (outside || link) {
        setMobileDock(false);
      } else if (!projectMenu.contains(event.target)) {
        projectMenu.open = false;
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (projectMenu.open) {
        projectMenu.open = false;
        projectMenu.querySelector('summary').focus();
      } else if (mobileDockOpen()) {
        setMobileDock(false);
        toggle.focus();
      }
    });

    const magnify = window.matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const items = $$('.dock-item', tray);
    const resetIcons = () => items.forEach(item => {
      item.style.removeProperty('--dock-scale');
      item.style.removeProperty('--dock-lift');
    });
    tray.addEventListener('pointermove', event => {
      if (!magnify.matches || event.pointerType === 'touch' || projectMenu.open) return;
      const strengths = items.map(item => {
        const bounds = item.getBoundingClientRect();
        const distance = Math.abs(event.clientX - bounds.left - bounds.width / 2);
        return Math.max(0, 1 - distance / 140) ** 2;
      });
      items.forEach((item, index) => {
        item.style.setProperty('--dock-scale', (1 + strengths[index] * .8).toFixed(3));
        item.style.setProperty('--dock-lift', `${(strengths[index] * 12).toFixed(2)}px`);
      });
    });
    tray.addEventListener('pointerleave', resetIcons);
    projectMenu.addEventListener('toggle', resetIcons);
  }

  const library = document.querySelector('.library');
  if (library) {
    const viewport = library.querySelector('.shelf-scroll');
    const books = $$('.book', library);
    // Remember the last position for the arrows, even when every book is closed.
    let index = Math.floor(books.length / 2);
    let featured = null;
    let touchPreview = null;

    const centerBook = (smooth = true) => {
      if (viewport.scrollWidth <= viewport.clientWidth) return;
      const book = books[index].getBoundingClientRect();
      const shelf = viewport.getBoundingClientRect();
      viewport.scrollBy({
        left: book.left + book.width / 2 - shelf.left - shelf.width / 2,
        behavior: smooth && !reduce ? 'smooth' : 'instant'
      });
    };
    const showBook = book => {
      if (featured === book) return;
      featured?.classList.remove('is-open');
      featured = book;
      if (!book) return;
      index = books.indexOf(book);
      featured.classList.add('is-open');
      if (reduce) centerBook(false);
    };
    const step = direction => {
      showBook(books[(index + direction + books.length) % books.length]);
    };
    const prev = library.querySelector('.shelf-prev');
    const next = library.querySelector('.shelf-next');
    prev.hidden = next.hidden = false;
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));

    for (const control of [...books, prev, next]) {
      control.addEventListener('pointerleave', event => {
        if (event.pointerType === 'mouse') showBook(null);
      });
      control.addEventListener('blur', () => {
        if (featured === control || !control.matches('.book')) showBook(null);
      });
    }
    document.addEventListener('pointerdown', event => {
      if (!event.target.closest('.library .book, .library button')) showBook(null);
    });

    for (const book of books) {
      book.addEventListener('pointermove', event => {
        if (event.pointerType === 'mouse' && featured !== book) showBook(book);
      });
      book.addEventListener('focus', () => showBook(book));
      book.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
        featured.focus({ preventScroll: true });
      });
      // Remember the spine before touch focus changes it. A swipe never activates a link.
      book.addEventListener('pointerdown', event => {
        touchPreview = event.pointerType !== 'mouse' && book !== featured ? book : null;
      });
      book.addEventListener('click', event => {
        if (touchPreview === book && event.detail > 0) {
          event.preventDefault();
          showBook(book);
        }
        touchPreview = null;
      });
      book.addEventListener('transitionend', event => {
        if (event.propertyName === 'width' && book === featured) centerBook();
      });
    }
    centerBook(false);
    window.addEventListener('resize', () => centerBook(false));
  }

  const socialRows = $$('.social-row');
  if (socialRows.length) {
    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
          target.classList.toggle('is-near-viewport', isIntersecting);
        });
      }, { rootMargin: '160px 0px' })
      : null;

    socialRows.forEach(row => {
      const track = row.querySelector('.social-track');
      const originals = track.firstElementChild;
      // A third strip keeps the viewport filled even when a row has just four cards.
      for (let i = 0; i < 2; i++) {
        const copy = originals.cloneNode(true);
        copy.classList.add('social-cards--copy');
        copy.setAttribute('aria-hidden', 'true');
        track.append(copy);
      }
      row.classList.add('has-loop');
      if (observer) observer.observe(row);
      else row.classList.add('is-near-viewport');
    });
  }

  const beezVideo = document.querySelector('.mascot-video video');
  if (beezVideo && !reduce && 'IntersectionObserver' in window) {
    const visibleRatio = 0.25;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < visibleRatio) return;
      observer.disconnect();
      beezVideo.play().catch(() => {});
    }, { threshold: visibleRatio });
    beezVideo.addEventListener('play', () => observer.disconnect(), { once: true });
    observer.observe(beezVideo);
  }

  const animationClips = $$('.animation-video[data-scroll-play]');
  if (animationClips.length && !reduce && 'IntersectionObserver' in window) {
    const visibleRatio = 0.25;
    const resumeInView = new WeakSet();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, intersectionRatio }) => {
        if (intersectionRatio >= visibleRatio) {
          if (resumeInView.delete(target)) target.play().catch(() => {});
        } else if (!target.paused) {
          resumeInView.add(target);
          target.pause();
        }
      });
    }, { threshold: visibleRatio });

    animationClips.forEach(clip => {
      resumeInView.add(clip);
      clip.addEventListener('play', () => resumeInView.delete(clip));
      observer.observe(clip);
    });
  }

  if (!window.gsap || reduce) {
    document.documentElement.classList.remove('js');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  // ---------- smooth scroll ----------
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // ---------- progress bar ----------
  gsap.to('.progress', {
    scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: 0.3 }
  });

  // deterministic pseudo-random per layer so motion feels hand-tuned, not jittery
  const rand = (seed) => { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); };
  const seedOf = el => parseInt(el.dataset.n.slice(1), 10) || 1;

  // ---------- hero intro ----------
  const intro = $$('.ly[data-intro]');
  const heroText = intro.filter(el => el.dataset.t === 'intro');
  const heroFloats = intro.filter(el => el.dataset.t !== 'intro');

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  tl.fromTo(heroText.filter(el => ['l099', 'l098'].includes(el.dataset.n)),
      { y: () => 70 * unit(), opacity: 0, filter: 'blur(14px)', scale: 0.92 },
      { y: 0, opacity: 1, filter: 'blur(0px)', scale: 1, duration: 1.4, stagger: 0.14, clearProps: 'filter' }, 0)
    .fromTo(heroText.filter(el => !['l099', 'l098'].includes(el.dataset.n)),
      { y: () => 20 * unit(), opacity: 0 },
      { y: 0, opacity: 1, duration: 1.1, stagger: 0.1 }, 0.55)
    .fromTo(heroFloats,
      { scale: 0, rotation: (i) => (i % 2 ? 25 : -25), opacity: 0 },
      { scale: 1, rotation: 0, opacity: 1, duration: 1.3, ease: 'back.out(1.8)', stagger: { each: 0.08, from: 'center' } }, 0.15);

  // start when hero images are decoded (max 2.5s wait)
  const heroImgs = intro.map(el => el.querySelector('img'));
  Promise.race([
    Promise.all(heroImgs.map(img => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()))),
    new Promise(r => setTimeout(r, 2500))
  ]).then(() => tl.play());

  // ---------- scroll parallax for every floating object (on .in, so it never fights the intro) ----------
  // No idle loop — objects only move while scrolling. The eye (l038) stays put: it's the "O" in PORT.
  $$('.ly[data-t="float"]').forEach(el => {
    if (el.dataset.n === EYE) return;
    const s = seedOf(el), inner = el.querySelector('.in');
    const hero = el.hasAttribute('data-intro');
    const depth = hero ? 30 + rand(s + 5) * 70 : 40 + rand(s + 5) * 90; // design px of travel
    gsap.fromTo(inner, { y: () => (hero ? 0 : depth) * unit() }, {
      y: () => -depth * unit(), ease: 'none',
      scrollTrigger: {
        trigger: hero ? canvas : el,
        start: hero ? 'top top' : 'top bottom',
        end: hero ? () => `+=${900 * unit()}` : 'bottom top',
        scrub: true, invalidateOnRefresh: true
      }
    });
  });

  // Limit stagger delays when a dock link skips several screens at once.
  gsap.set('.ly[data-t="reveal"]:not([data-intro])', { opacity: 0 });
  gsap.set('.ly[data-t="pop"]:not([data-intro])', { opacity: 0 });
  ScrollTrigger.batch('.ly[data-t="reveal"]:not([data-intro])', {
    batchMax: 4,
    start: 'top 90%',
    once: true,
    onEnter: batch => gsap.fromTo(batch,
      { y: () => 70 * unit(), opacity: 0, clipPath: 'inset(8% 4% 0% 4% round 2cqw)' },
      { y: 0, opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 0cqw)', duration: 1.15, ease: 'expo.out', stagger: 0.12, clearProps: 'clipPath' })
  });

  // ---------- pop (stickers / logos) ----------
  ScrollTrigger.batch('.ly[data-t="pop"]:not([data-intro])', {
    batchMax: 4,
    start: 'top 92%',
    once: true,
    onEnter: batch => gsap.fromTo(batch,
      { scale: 0.3, rotation: i => (i % 2 ? 18 : -18), opacity: 0 },
      { scale: 1, rotation: 0, opacity: 1, duration: 1.1, ease: 'back.out(2.2)', stagger: 0.12 })
  });

  // ---------- titles ----------
  $$('.ly[data-t="title"]').forEach(el => {
    gsap.fromTo(el,
      { clipPath: 'inset(0% 0% 100% 0%)', y: () => 40 * unit() },
      { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 1.2, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });

  // ---------- underline draw ----------
  $$('.ly[data-t="draw"]').forEach(el => {
    gsap.fromTo(el, { clipPath: 'inset(0% 100% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }, delay: 0.5 });
  });

  // soft fade out when opening a brand guideline page
  document.querySelectorAll('a[data-leave]').forEach(a => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    document.documentElement.classList.add('leaving');
    setTimeout(() => { window.location.href = a.href; }, 320);
  }));
  if (lenis) {
    const jumpToSection = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (!target) return;
      const top = target.getBoundingClientRect().top + window.scrollY - sectionScrollMargin(target);
      lenis.scrollTo(top, { immediate: true });
    };
    window.addEventListener('hashchange', jumpToSection);
    if (location.hash) requestAnimationFrame(jumpToSection);
  }

  // refresh positions once lazy images settle
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
