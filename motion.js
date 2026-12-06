const instrument = document.getElementById('unicode-instrument');
const toggle = document.getElementById('motion-toggle');
const label = document.getElementById('motion-label');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let paused = false;
let inView = true;

function sync() {
  const disabled = preference.matches;
  const stopped = paused || disabled;
  instrument.dataset.motion = !stopped && inView && !document.hidden ? 'playing' : 'paused';
  toggle.disabled = disabled;
  toggle.setAttribute('aria-pressed', String(stopped));
  toggle.setAttribute('aria-label', disabled ? 'ئاز ھەرىكەت' : stopped ? 'ھەرىكەتنى قوزغىتىش' : 'ھەرىكەتنى توختىتىش');
  toggle.firstElementChild.classList.toggle('ic-play', stopped);
  toggle.firstElementChild.classList.toggle('ic-pause', !stopped);
  label.textContent = disabled ? 'ئاز ھەرىكەت' : stopped ? 'قوزغىتىش' : 'توختىتىش';
}
toggle.addEventListener('click', () => { paused = !paused; sync(); });
document.addEventListener('visibilitychange', sync);
preference.addEventListener('change', sync);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; sync(); }, { threshold: 0.03 });
  observer.observe(instrument);
} else {
  const update = () => { const box = instrument.getBoundingClientRect(); inView = box.bottom > 0 && box.top < innerHeight; sync(); };
  addEventListener('scroll', update, { passive: true }); addEventListener('resize', update, { passive: true }); update();
}
sync();
