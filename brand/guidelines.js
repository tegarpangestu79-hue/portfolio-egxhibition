// Brand guideline viewer: reveal on scroll, active section + page counter, keyboard nav, lightbox.
(() => {
  document.documentElement.classList.add('js');
  const pages = Array.from(document.querySelectorAll('.gl-page'));
  const chips = Array.from(document.querySelectorAll('.gl-nav a'));
  const count = document.querySelector('.gl-count');
  const total = pages.length;
  let current = 0;

  // ---- reveal
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  pages.forEach(p => io.observe(p));

  // ---- which page is in view
  const pick = () => {
    const mid = window.innerHeight * 0.45;
    let best = 0, bestD = Infinity;
    pages.forEach((p, i) => { const r = p.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
    current = best;
    if (count) count.textContent = String(best + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
    const sec = pages[best].closest('.gl-section');
    chips.forEach(c => c.classList.toggle('is-active', sec && c.getAttribute('href') === '#' + sec.id));
  };
  let ticking = false;
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { pick(); ticking = false; }); } }, { passive: true });
  pick();

  // ---- lightbox
  const lb = document.createElement('div');
  lb.className = 'gl-lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-labelledby', 'gl-caption');
  lb.inert = true;
  lb.innerHTML = '<div class="gl-lb-artwork"><img alt=""></div><button class="gl-lb-close" aria-label="Tutup">✕</button><button class="gl-lb-prev" aria-label="Sebelumnya">←</button><button class="gl-lb-next" aria-label="Berikutnya">→</button><div class="gl-lb-cap"></div>';
  document.body.appendChild(lb);
  const lbArtwork = lb.querySelector('.gl-lb-artwork');
  const lbImg = lb.querySelector('img'), lbCap = lb.querySelector('.gl-lb-cap');
  lbCap.id = 'gl-caption';
  let trigger;
  let open = -1;
  const show = (i) => {
    if (open === -1) {
      trigger = pages[i].querySelector('.gl-frame');
      lb.inert = false;
      lb.querySelector('.gl-lb-close').focus({ preventScroll: true });
    }
    open = (i + total) % total;
    const page = pages[open];
    const board = page.querySelector('[data-gl-board]');
    if (board) {
      lbArtwork.replaceChildren(board.cloneNode(true));
    } else {
      const img = page.querySelector('.gl-frame > img');
      lbImg.src = img.dataset.full || img.currentSrc || img.src;
      lbImg.alt = img.alt;
      const mockups = Array.from(page.querySelectorAll('.gl-page-mockup'), mockup => mockup.cloneNode(true));
      lbArtwork.replaceChildren(lbImg, ...mockups);
    }
    lbCap.textContent = page.querySelector('figcaption').textContent;
    lb.classList.add('is-open');
  };
  const close = () => {
    lb.classList.remove('is-open');
    lb.inert = true;
    open = -1;
    trigger?.focus({ preventScroll: true });
  };
  pages.forEach((p, i) => p.querySelector('.gl-frame').addEventListener('click', () => show(i)));
  lb.querySelector('.gl-lb-close').addEventListener('click', close);
  lb.querySelector('.gl-lb-prev').addEventListener('click', (e) => { e.stopPropagation(); show(open - 1); });
  lb.querySelector('.gl-lb-next').addEventListener('click', (e) => { e.stopPropagation(); show(open + 1); });
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });

  // ---- keyboard: ←/→ in the lightbox, j/k or PageUp/PageDown between pages otherwise
  window.addEventListener('keydown', (e) => {
    if (open >= 0) {
      if (e.key === 'Tab') {
        e.preventDefault();
        const controls = Array.from(lb.querySelectorAll('button'));
        const next = controls.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
        controls[(next + controls.length) % controls.length].focus();
      }
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(open + 1);
      if (e.key === 'ArrowLeft') show(open - 1);
      return;
    }
    const go = (i) => pages[Math.max(0, Math.min(total - 1, i))].scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (e.key === 'j' || e.key === 'ArrowDown' && e.altKey) { e.preventDefault(); go(current + 1); }
    if (e.key === 'k' || e.key === 'ArrowUp' && e.altKey) { e.preventDefault(); go(current - 1); }
  });

  // ---- soft exit when going back to the portfolio
  window.addEventListener('pageshow', () => document.body.classList.remove('gl-leaving'));
  document.querySelectorAll('a[data-leave]').forEach(a => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    document.body.classList.add('gl-leaving');
    setTimeout(() => { window.location.href = a.href; }, 320);
  }));
})();
