const viewer = document.getElementById('viewer');
const figure = viewer.querySelector('figure');
const stage = document.getElementById('stage');

function show(card) {
  const { video, poster, image, title } = card.dataset;
  const media = document.createElement(video ? 'video' : 'img');
  if (video) {
    Object.assign(media, { src: video, poster, controls: true, playsInline: true });
    media.setAttribute('aria-label', title);
  } else {
    media.src = image;
    media.alt = card.querySelector('img').alt;
  }
  figure.classList.toggle('long', 'long' in card.dataset);
  figure.querySelector('figcaption').textContent = title;
  stage.replaceChildren(media);
  viewer.showModal();
  viewer.scrollTop = 0;
  if (video) media.play().catch(() => {});
}

document.querySelectorAll('[data-video], [data-image]').forEach((card) => {
  card.addEventListener('click', () => show(card));
});
viewer.querySelector('.x').addEventListener('click', () => closeViewer());
// Emptying the stage also stops a playing reel.
viewer.addEventListener('close', () => stage.replaceChildren());

const bars = document.querySelectorAll('.bar');
const readout = document.getElementById('readout');
bars.forEach((bar) => {
  const pick = () => {
    bars.forEach((b) => b.classList.toggle('on', b === bar));
    readout.textContent = bar.getAttribute('aria-label');
  };
  ['mouseenter', 'focus', 'click'].forEach((type) => bar.addEventListener(type, pick));
});

// Motion: everything below is progressive. Without JS, or with reduced
// motion, the page shows its final state.
const motion = matchMedia('(prefers-reduced-motion: no-preference)').matches;

const progress = document.querySelector('.prog');
const setProgress = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty('--p', max > 0 ? Math.min(scrollY / max, 1) : 0);
};
addEventListener('scroll', setProgress, { passive: true });
addEventListener('resize', setProgress);
setProgress();

const navLinks = [...document.querySelectorAll('.nav a')];
const sectionSpy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle('on', a.hash === '#' + entry.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
navLinks.forEach((a) => {
  const target = document.querySelector(a.hash);
  if (target) sectionSpy.observe(target);
});

if (motion) {
  document.documentElement.classList.add('m');

  document.querySelectorAll('.sig path').forEach((path) => {
    path.style.setProperty('--len', Math.ceil(path.getTotalLength()));
  });
  document.querySelectorAll('.sw path').forEach((path) => path.setAttribute('pathLength', '1'));
  document.querySelectorAll('.note').forEach((note) => note.classList.add('w8'));
  document.querySelectorAll('.bar .fill').forEach((fill, i) => fill.style.setProperty('--i', i));

  const groups = ['.stats', '.svcs', '.goog ul', '.strip', '.rail', '.cols'];
  groups.forEach((sel) => document.querySelectorAll(sel).forEach((group) => {
    [...group.children].forEach((child, i) => {
      if (child.classList.contains('br')) return;
      child.classList.add('reveal');
      child.style.setProperty('--d', i % 6);
    });
  }));
  document.querySelectorAll('.job, .qa, .tools, .grph, .ab .ph, .lead').forEach((el) => el.classList.add('reveal'));

  const countUp = (el) => {
    const match = el.textContent.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    const [, before, num, after] = match;
    const end = parseFloat(num);
    const decimals = (num.split('.')[1] || '').length;
    const start = performance.now();
    const run = (now) => {
      const t = Math.min((now - start) / 1400, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = before + (end * eased).toFixed(decimals) + after;
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  };

  const once = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      once.unobserve(el);
      if (el.matches('.sig')) el.classList.add('go');
      else if (el.dataset.note !== undefined) el.querySelector('.note').classList.add('in');
      else if (el.matches('.huge, .num, .pos')) countUp(el);
      else el.classList.add('in');
      if (el.matches('.fig')) el.querySelectorAll('.bars, .note').forEach((x) => x.classList.add('in'));
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('.sig, .huge, .num, .pos, .sw, .reveal, .fig').forEach((el) => once.observe(el));
  // A clipped note has no visible area, so watch its parent instead.
  document.querySelectorAll('.note').forEach((note) => {
    if (note.closest('.fig')) return;
    note.parentElement.dataset.note = '';
    once.observe(note.parentElement);
  });

  // Buttons lean a little toward the pointer.
  if (matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5) * 10 + 'px');
        btn.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5) * 8 + 'px');
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.removeProperty('--mx');
        btn.style.removeProperty('--my');
      });
    });
  }

  // Let the viewer fade out before it closes.
  viewer.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeViewer();
  });
}

function closeViewer() {
  if (!motion) return viewer.close();
  if (viewer.classList.contains('out')) return;
  viewer.classList.add('out');
  const done = () => {
    clearTimeout(timer);
    viewer.removeEventListener('animationend', done);
    viewer.classList.remove('out');
    viewer.close();
  };
  const timer = setTimeout(done, 400);
  viewer.addEventListener('animationend', done, { once: true });
}
