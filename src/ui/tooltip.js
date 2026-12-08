// Подсказка при наведении для всех элементов с data-tip (графики)
export function setupTooltip(root) {
  const tip = document.createElement('div');
  tip.className = 'tooltip';
  tip.hidden = true;
  document.body.append(tip);
  root.addEventListener('mousemove', e => {
    const el = e.target.closest?.('[data-tip]');
    if (!el) { tip.hidden = true; return; }
    tip.textContent = el.getAttribute('data-tip');
    tip.hidden = false;
    const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8);
    tip.style.transform = `translate(${x}px, ${e.clientY - tip.offsetHeight - 12}px)`;
  });
  root.addEventListener('mouseleave', () => { tip.hidden = true; });
}
