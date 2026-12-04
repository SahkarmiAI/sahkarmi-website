// Privacy and terms pages: the theme toggle, contents that follow your reading, and the year
const root = document.documentElement, theme = document.getElementById('theme');
const isDark = () => root.dataset.theme === 'dark';
theme.setAttribute('aria-pressed', isDark());
theme.onclick = () => {
  const t = isDark() ? 'light' : 'dark';
  root.dataset.theme = t;
  theme.setAttribute('aria-pressed', t === 'dark');
  try { localStorage.setItem('sahkarmi-theme', t); } catch (e) {}
};
document.getElementById('year').textContent = new Date().getFullYear();

const toc = document.querySelector('.toc');
if (matchMedia('(max-width: 960px)').matches) toc.open = false; // on phones the contents start folded above the text
const links = [...toc.querySelectorAll('a')];
const io = new IntersectionObserver(seen => seen.forEach(s => s.isIntersecting && links.forEach(a => {
  const on = a.hash === '#' + s.target.id; // the section at the top of the screen
  a.classList.toggle('on', on);
  if (on && toc.scrollHeight > toc.clientHeight) toc.scrollTo({ top: a.offsetTop - toc.clientHeight / 2 }); // short screens: keep it in view
})), { rootMargin: '-15% 0px -75% 0px' });
links.forEach(a => io.observe(document.querySelector(a.hash)));
