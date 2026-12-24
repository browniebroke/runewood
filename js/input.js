// Touch pad, touch buttons, keyboard and gamepad, all merged into one set of eight buttons.
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  KeyZ: 'b', KeyJ: 'b', KeyX: 'a', KeyK: 'a', Space: 'a', Enter: 'start', Escape: 'start', ShiftLeft: 'select', ShiftRight: 'select', KeyC: 'select' };
const DIR = ['up', 'down', 'left', 'right'];

export class Input {
  constructor(root, onGesture) {
    this.src = { key: new Set(), pad: new Set(), btn: new Map(), gp: new Set() };
    this.was = new Set(); this.queue = new Set(); this.root = root;
    addEventListener('keydown', e => { const k = KEYS[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.closest?.('button') && (e.code === 'Space' || e.code === 'Enter')) return; e.preventDefault(); onGesture(); this.src.key.add(k); this.change(); });
    addEventListener('keyup', e => { this.src.key.delete(KEYS[e.code]); this.change(); });
    const clear = () => { this.src.key.clear(); this.src.pad.clear(); this.src.btn.clear(); this.change(); };
    addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);

    // The pad works from the angle of the thumb, so sliding between directions is smooth.
    const pad = root.querySelector('.pad'); let id = null;
    const aim = e => {
      const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, s = this.src.pad;
      s.clear();
      if (Math.hypot(x, y) > r.width * .09) {
        const o = Math.round(Math.atan2(y, x) / (Math.PI / 4)) & 7;
        if ([7, 0, 1].includes(o)) s.add('right'); if ([1, 2, 3].includes(o)) s.add('down'); if ([3, 4, 5].includes(o)) s.add('left'); if ([5, 6, 7].includes(o)) s.add('up');
      }
      this.change();
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; pad.setPointerCapture(id); navigator.vibrate?.(8); onGesture(); aim(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === id) aim(e); });
    const off = e => { if (e.pointerId === id) { id = null; this.src.pad.clear(); this.change(); } };
    pad.addEventListener('pointerup', off); pad.addEventListener('pointercancel', off); pad.addEventListener('lostpointercapture', off);

    for (const b of root.querySelectorAll('[data-btn]')) {
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); navigator.vibrate?.(8); onGesture(); this.src.btn.set(e.pointerId, b.dataset.btn); this.change(); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, e => { this.src.btn.delete(e.pointerId); this.change(); });
      // keyboard or screen reader activation arrives as a click with no pointer
      b.addEventListener('click', e => { if (e.detail === 0) { onGesture(); this.queue.add(b.dataset.btn); } });
    }
    // Audio on iOS only unlocks on the end of a touch.
    addEventListener('pointerup', onGesture);
    // Stop iOS zooming, scrolling and text selection while mashing buttons.
    root.addEventListener('touchstart', e => { if (!e.target.closest('.opts')) e.preventDefault(); }, { passive: false });
    for (const t of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
  }
  held() { return new Set([...this.src.key, ...this.src.pad, ...this.src.btn.values(), ...this.src.gp]); }
  change() {
    const now = this.held();
    for (const k of now) if (!this.was.has(k)) this.queue.add(k); // remembered, so a quick tap is never lost
    this.was = now;
    for (const b of this.root.querySelectorAll('[data-btn]')) b.classList.toggle('on', now.has(b.dataset.btn));
    const pad = this.root.querySelector('.pad'); for (const d of DIR) pad.classList.toggle(d, now.has(d));
  }
  poll() {
    const gp = [...(navigator.getGamepads?.() || [])].find(Boolean);
    if (gp) {
      const on = i => gp.buttons[i]?.pressed, [x, y] = gp.axes, s = new Set();
      if (on(12) || y < -.4) s.add('up'); if (on(13) || y > .4) s.add('down'); if (on(14) || x < -.4) s.add('left'); if (on(15) || x > .4) s.add('right');
      if (on(0)) s.add('a'); if (on(1) || on(2)) s.add('b'); if (on(9)) s.add('start'); if (on(8) || on(3)) s.add('select');
      if ([...s].join() !== [...this.src.gp].join()) { this.src.gp = s; this.change(); }
    }
    const held = {}; for (const k of this.was) held[k] = 1;
    return held;
  }
  take() { const q = this.queue; this.queue = new Set(); return q; }
}
