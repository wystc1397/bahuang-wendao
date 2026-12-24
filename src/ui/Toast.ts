let stackEl: HTMLDivElement | null = null;

export function showToast(msg: string, duration = 2400): void {
  if (!stackEl) {
    stackEl = document.createElement('div');
    stackEl.className = 'toast-stack';
    document.body.appendChild(stackEl);
  }
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  stackEl.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, duration);
}
