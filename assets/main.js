/* Site settings: fill these in before going live. Empty links stay hidden. */
const SITE = {
  contactEmail: 'ai@sahkarmi.ai', // also written in index.html's contact section
  formEndpoint: 'https://script.google.com/macros/s/AKfycbxk5FLjhs2GxeU6H1pHWdveUXPXt8BvPi7oVV7RxauWxfAQihfprSsI3z-4RI1vq0zAaA/exec', // Google Apps Script web app (apps-script/contact.gs); see README. Empty = the form points people to the email instead.
  bookingUrl: '',      // calendar booking page
  founderLinkedIn: ''
};

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const time = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const tell = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail })); // flow.js listens
const remeasure = () => window.ScrollTrigger?.refresh(true); // the page height changed: re-measure scroll effects once scrolling settles

// Theme toggle (the saved choice is applied in <head> before paint)
const theme = $('#theme'), isDark = () => document.documentElement.dataset.theme === 'dark';
theme.setAttribute('aria-pressed', isDark());
theme.onclick = () => {
  const t = isDark() ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
  theme.setAttribute('aria-pressed', t === 'dark');
  try { localStorage.setItem('sahkarmi-theme', t); } catch (e) {}
  tell('theme');
};

// Dark mode only: fine dust drifting up behind the page. Depth (z) sets each mote's size, speed and how far it shifts as you scroll.
{
  const cv = $('#dust'), ctx = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H, dots, raf = 0;
  const size = () => {
    const r = Math.min(devicePixelRatio, 2);
    if (innerWidth !== W) dots = Array.from({ length: Math.min(220, innerWidth * innerHeight / 6000 | 0) }, () => // re-seed only when the width changes, not when a phone's address bar moves
      ({ x: Math.random(), y: Math.random() * innerHeight, z: .3 + Math.random() * .7, t: Math.random() * 6.3, warm: Math.random() < .15 }));
    W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
  };
  const frame = () => {
    ctx.clearRect(0, 0, W, H);
    for (const d of dots) {
      if (!still) { d.y -= d.z * .15; d.t += .01; }
      const y = ((d.y - scrollY * d.z * .15) % (H + 20) + H + 20) % (H + 20) - 10;
      ctx.globalAlpha = d.z * (.55 + .3 * Math.sin(d.t));
      ctx.fillStyle = d.warm ? '#FFB070' : '#9CCBFF';
      ctx.beginPath(); ctx.arc(d.x * W + Math.sin(d.t) * 6 * d.z, y, d.z * 1.1, 0, 6.3); ctx.fill();
    }
    raf = still ? 0 : requestAnimationFrame(frame);
  };
  const run = () => { cancelAnimationFrame(raf); if (isDark() && !document.hidden) frame(); else ctx.clearRect(0, 0, W, H); };
  size(); run();
  addEventListener('resize', () => { size(); run(); });
  document.addEventListener('theme', run); document.addEventListener('visibilitychange', run);
}

// The note is written at 06:10 each day; before that, yesterday's note is the latest
const day = new Date();
if (day.getHours() * 60 + day.getMinutes() < 6 * 60 + 10) day.setDate(day.getDate() - 1);
$('#today').textContent = day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

// Pointing at a finding, or reading it, lights up its stream in the flow
let reading = null; // the finding in the middle of the screen (set by scroll, below)
$$('.finds li').forEach(li => ['pointerenter', 'focusin'].forEach(ev => li.addEventListener(ev, () => tell('spot', li.dataset.focus))));
$('.finds').addEventListener('pointerleave', () => tell('spot', reading));

// Slide to approve: a drag past 85% is a yes, a tap nudges the knob as a hint, and Enter or Space (a click with no pointer) approves
const knob = $('#yes'), slide = knob.parentElement;
const slideTo = (x, p, ease) => window.gsap && ease ? gsap.to(slide, { '--x': `${x}px`, '--p': p, duration: .45, ease })
  : (slide.style.setProperty('--x', `${x}px`), slide.style.setProperty('--p', p));
knob.onpointerdown = e => {
  const max = slide.clientWidth - knob.offsetWidth - 8, x0 = e.clientX;
  let x = 0;
  knob.setPointerCapture(e.pointerId);
  knob.onpointermove = m => { x = Math.max(0, Math.min(max, m.clientX - x0)); slideTo(x, x / max); };
  knob.onpointerup = knob.onpointercancel = () => {
    knob.onpointermove = knob.onpointerup = knob.onpointercancel = null;
    if (x > max * .85) { slideTo(max, 1); answer(true); }
    else if (x > 4) slideTo(0, 0, 'power3.out');
    else window.gsap?.timeline().to(slide, { '--x': '22px', '--p': .1, duration: .25, ease: 'power2.out' }).to(slide, { '--x': '0px', '--p': 0, duration: .5, ease: 'bounce.out' });
  };
};
knob.onclick = e => { if (!e.detail) answer(true); };

// Approve or not: the note answers, the figure turns mint, and the leak in the flow is redirected
const ask = $('#ask');
const answer = yes => {
  ask.classList.toggle('done', yes !== null);
  $('#spike').classList.toggle('approved', yes === true);
  $('#note').classList.toggle('approved-note', yes === true); // the total and the ask's dot turn to savings
  const [found, saved] = $('#sum').children; found.hidden = yes === true; saved.hidden = yes !== true;
  $('#said-yes').hidden = yes !== true;
  $('#said-no').hidden = yes !== false;
  $('.redo').hidden = yes === null;
  if (yes) $('#said-yes .now').textContent = time(new Date());
  if (yes !== null) $('#redo').focus(); // the pressed button is gone; keep keyboard users in place
  else slideTo(0, 0);
  tell('approved', yes === true);
  remeasure();
};
$('#no').onclick = () => answer(false);
$('#redo').onclick = () => { answer(null); $('#yes').focus(); };

// How much it does alone: a three-stop switch
const stops = $$('.track button'), levels = $$('.level');
stops.forEach((b, i) => b.onclick = () => {
  $('.track').style.setProperty('--i', i);
  stops.forEach((s, k) => s.setAttribute('aria-pressed', k === i));
  levels.forEach((l, k) => l.hidden = k !== i);
  remeasure();
});

// Worker tiles: a soft light follows the pointer
$$('.tiles').forEach(t => t.addEventListener('pointermove', e => t.querySelectorAll('li').forEach(li => {
  const r = li.getBoundingClientRect();
  li.style.setProperty('--mx', `${e.clientX - r.left}px`);
  li.style.setProperty('--my', `${e.clientY - r.top}px`);
})));

// Each list row lights its layer in the stack
const planes = [...$('.stack').children];
$$('.layers div').forEach((row, i) => ['pointerenter', 'pointerleave'].forEach(ev => row.addEventListener(ev, () => {
  const on = ev === 'pointerenter';
  row.classList.toggle('on', on);
  planes[i].classList.toggle('on', on);
})));

// Optional links
[['#booking', SITE.bookingUrl], ['#linkedin', SITE.founderLinkedIn]].forEach(([s, url]) => { if (url) { $(s).href = url; $(s).hidden = false; } });
$('#year').textContent = new Date().getFullYear();

// In-page links glide (in JS, not CSS scroll-behavior, which breaks ScrollTrigger's measuring and reload position)
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]:not([href="#"])'), to = a && $(a.hash);
  if (!to) return;
  e.preventDefault();
  to.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  history.pushState(null, '', a.hash === '#top' ? location.pathname + location.search : a.hash); // back to top leaves a clean URL
});

// Motion (GSAP). Everything is readable without it; reduced-motion users get the final state.
const reveal = () => document.documentElement.classList.remove('intro');
setTimeout(reveal, 2500); // never leave the hero hidden if fonts or scripts are slow
if (window.gsap) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  document.fonts.addEventListener('loadingdone', remeasure); // fonts arrive late and reflow the page
  document.addEventListener('toggle', () => setTimeout(remeasure, 400), true); // a finding or question opened or closed (it animates for .35s)
  const reads = []; // filled as they're made: one can fire while being created (a reload part-way down the page)
  $$('[data-focus]').forEach(el => reads.push(ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 45%', onToggle: self => {
    reading = (self.isActive ? self : reads.find(t => t.isActive))?.trigger.dataset.focus ?? null;
    tell('spot', reading);
  } })));
  const fine = matchMedia('(pointer: fine)').matches;
  const wide = () => innerWidth > 960; // the stack sits beside the text (and sticks) above this width
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    // One orchestrated entrance: the note's headline rises line by line
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 600))]).then(() => { // don't hold the headline for slow fonts
      const split = new SplitText('.hero h1', { type: 'lines', mask: 'lines' });
      reveal();
      gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => split.revert() }) // plain text again, so it re-wraps on resize
        .from(split.lines, { yPercent: 110, duration: 1.2, stagger: .09 })
        .from('.hero .context, .hero .date, .hero .sign, .hero .ctas, .hero .scan', { opacity: 0, y: 12, duration: .8, stagger: .08 }, .25);
    });
    // The knob shows once that it slides, as the ask comes into view
    ScrollTrigger.create({ trigger: '#ask', start: 'top 75%', once: true, onEnter: () => gsap.timeline({ delay: .4 })
      .to(slide, { '--x': '26px', '--p': .12, duration: .5, ease: 'power2.out' }).to(slide, { '--x': '0px', '--p': 0, duration: .7, ease: 'bounce.out' }) });
    // The dawn light behind the note drifts down a little slower than the page
    gsap.fromTo('.stage', { '--gy': '32%' }, { '--gy': '58%', ease: 'none', scrollTrigger: { trigger: '.note', start: 'top top', end: 'bottom top', scrub: .6 } });
    gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
    gsap.fromTo('.timeline', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 80%', end: 'bottom 50%', scrub: .6 } });
    // The stack opens only once it's fully on screen, and is fully open before it leaves. Wide: it tops the section and is
    // done 200px before it unsticks (at 640px = 6rem top + 34rem tall), so it holds open. Narrow: it ends the section, done mid-screen.
    // Measured from the heading beside it rather than the stack, whose position changes while it sticks.
    const built = $('#built'), stackEnd = () => $('#built h2').getBoundingClientRect().top - built.getBoundingClientRect().top + $('.stack').offsetHeight;
    gsap.fromTo('.stack', { '--spread': 0 }, { '--spread': 1, ease: 'none', scrollTrigger: { trigger: built,
      start: () => wide() ? `top+=${stackEnd()} bottom` : 'bottom bottom', end: () => wide() ? 'bottom 840px' : 'bottom 55%', scrub: .4 } });
    // Technologies drift in two rows, opposite ways; scrolling quickens them, pointing at them slows them to a stop
    const belt = $('.belt'), drift = [];
    document.fonts.ready.then(() => { // measure once the text has its final width
      belt.classList.add('moving');
      [...belt.children].forEach((ul, i) => {
        const set = [...ul.children], w = ul.scrollWidth; // one set, trailing gap included
        while (ul.scrollWidth < w + screen.width) set.forEach(li => ul.append(Object.assign(li.cloneNode(true), { ariaHidden: 'true' })));
        drift.push(gsap.fromTo(ul, { x: i ? -w : 0 }, { x: i ? 0 : -w, duration: w / 45, ease: 'none', repeat: -1 }));
      });
      gsap.from(belt.children, { opacity: 0, y: 24, duration: 1.2, stagger: .15, ease: 'expo.out', scrollTrigger: { trigger: belt, start: 'top 90%' } });
    });
    let held = false;
    const ease = to => drift.forEach(t => gsap.to(t, { timeScale: to, duration: .8, overwrite: true }));
    ScrollTrigger.create({ trigger: belt, start: 'top bottom', end: 'bottom top', onUpdate: s => {
      if (held) return;
      drift.forEach(t => t.timeScale(1 + Math.min(Math.abs(s.getVelocity()) / 300, 5)));
      ease(1);
    } });
    if (!fine) return;
    belt.addEventListener('pointerenter', () => { held = true; ease(0); });
    belt.addEventListener('pointerleave', () => { held = false; ease(1); });
    // Tiles tilt toward the pointer; the two main buttons lean in (kept to two, per the motion guide)
    $$('.tiles li').forEach(li => {
      const rx = gsap.quickTo(li, 'rotationX', { duration: .5, ease: 'power3' }), ry = gsap.quickTo(li, 'rotationY', { duration: .5, ease: 'power3' });
      li.addEventListener('pointermove', e => { const r = li.getBoundingClientRect(); rx(-((e.clientY - r.top) / r.height - .5) * 8); ry(((e.clientX - r.left) / r.width - .5) * 8); });
      li.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
    $$('.magnet').forEach(el => {
      const x = gsap.quickTo(el, 'x', { duration: .4, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: .4, ease: 'power3' });
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .3); y((e.clientY - r.top - r.height / 2) * .3); });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1, .4)' }));
    });
  });
} else reveal();

$('#form').onsubmit = async e => {
  e.preventDefault();
  const status = $('#status');
  if (!SITE.formEndpoint) return status.textContent = `The form isn't connected yet. Please email ${SITE.contactEmail}.`;
  const send = e.target.querySelector('[type=submit]');
  send.disabled = true;
  status.textContent = 'Sending…';
  try {
    // URL-encoded keeps it a "simple" cross-site request, which Apps Script accepts (no CORS preflight)
    const res = await fetch(SITE.formEndpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new URLSearchParams(new FormData(e.target)) });
    if (!(await res.json()).ok) throw 0;
    e.target.reset();
    status.textContent = "Thank you. We'll reply within one working day.";
  } catch {
    status.textContent = `Your message couldn't be sent. Please try again, or email ${SITE.contactEmail}.`;
  }
  send.disabled = false;
};
