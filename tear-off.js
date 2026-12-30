/* Tear-off 1.0 | MIT | (c) 2026 Cagri Yildirim | github.com/ucagriyildirim/tear-off
   A paper flyer with strips people can really tear off.
   <tear-off strips="8" label="Ada 555 01 42" value="ada@example.com">Any content</tear-off> */
(() => {
  if (customElements.get('tear-off')) return;
  const N = 8, calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ragged = (base, amp) => { const p = []; for (let i = 0; i <= 9; i++) p.push([i / 9 * 100, base + (Math.random() - .5) * 2 * amp]); return p; };
  const live = new Set(); let raf = 0, last = 0;
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  function tick(now) {
    raf = 0; const dt = clamp((now - last) / 1000, .004, .05); last = now; let go = false;
    for (const h of live) go = h._step(now / 1000, dt) || go;
    if (go) wake();
  }
  let ac;
  function rip() {
    try {
      ac ||= new AudioContext(); ac.resume(); const len = .2, b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); let g = 0;
      for (let i = 0; i < d.length; i++) { if (i % 90 === 0) g = Math.random() < .55 ? Math.random() : .15; d[i] = (Math.random() * 2 - 1) * g * Math.sin(Math.PI * i / d.length); }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = .7; v.gain.value = .35;
      s.connect(f).connect(v).connect(ac.destination); s.start();
    } catch {}
  }
  const CSS = `:host{display:block;position:relative;--paper:#fff;--strip:150px;color:#1c1a1a}
  .sheet{background:var(--paper);position:relative}
  .body{padding:var(--pad,26px 24px 20px)}
  .row{display:flex;height:var(--strip);margin-top:-1px;perspective:700px}
  .cell{flex:1;position:relative;min-width:0}
  .stub{position:absolute;inset:0 0 auto;height:14px;background:var(--paper);display:none}
  .cell.gone .stub{display:block}
  button{all:unset;position:absolute;inset:0;cursor:grab;touch-action:none;transform-style:preserve-3d;transform-origin:50% 0;will-change:transform;-webkit-user-select:none;user-select:none}
  button:active{cursor:grabbing}button:focus-visible{outline:3px solid currentColor;outline-offset:3px}
  .cell.gone button{pointer-events:none}
  .s{position:absolute;left:0;top:100%;width:100%;height:100%;transform-origin:50% 0;transform-style:preserve-3d}
  button>.s{top:0;height:${100 / N}%}
  .f{position:absolute;inset:0 0 -1.5px;overflow:hidden;background:var(--paper);box-shadow:inset 1px 0 #0003,inset -1px 0 #0001}
  .t{position:absolute;left:0;width:100%;height:calc(var(--strip));display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;font:var(--strip-font,700 15px/1.15 system-ui,sans-serif);text-align:center;white-space:pre-line}
  .d{position:absolute;inset:0}
  ::slotted(*){max-width:100%}`;
  const pull = s => clamp((Math.max(0, s.dy) + Math.abs(s.dx) * .55 + Math.max(0, -s.dy) * .4) / 78, 0, 1);
  class TearOff extends HTMLElement {
    static observedAttributes = ['strips', 'label', 'taken'];
    constructor() {
      super(); this.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style><div class="sheet"><div class="body"><slot></slot></div></div><div class="row"></div>`;
      this._row = this.shadowRoot.querySelector('.row'); this._s = [];
      this._io = new IntersectionObserver(([e]) => { e.isIntersecting ? live.add(this) : live.delete(this); wake(); });
    }
    connectedCallback() { this._ready = true; this.reset(); this._io.observe(this); }
    disconnectedCallback() { this._io.unobserve(this); live.delete(this); }
    attributeChangedCallback() { if (this._ready) this.reset(); }
    get left() { return this._s.filter(s => !s.gone).length; }
    /** Put up a fresh sheet. */
    reset() {
      const n = clamp(+this.getAttribute('strips') || 8, 1, 20), taken = (this.getAttribute('taken') || '').split(',').filter(Boolean).map(Number), label = this.getAttribute('label') || '';
      this._row.textContent = ''; this._s = [];
      for (let i = 0; i < n; i++) {
        const cell = document.createElement('div'); cell.className = 'cell';
        const stub = document.createElement('div'); stub.className = 'stub';
        stub.style.clipPath = `polygon(0 0,100% 0,${ragged(55, 38).reverse().map(p => `${p[0]}% ${p[1]}%`)})`;
        const btn = document.createElement('button'); btn.type = 'button'; btn.setAttribute('aria-label', 'Tear off: ' + label.replace(/\s+/g, ' ').trim());
        const sl = []; let host = btn;
        for (let k = 0; k < N; k++) {
          const s = document.createElement('div'); s.className = 's'; s.innerHTML = '<div class="f"><div class="t"></div><div class="d"></div></div>';
          const t = s.querySelector('.t'); t.textContent = label; t.style.top = `calc(var(--strip) * ${-k / N})`; host.append(s); host = s; sl.push({ el: s, d: s.querySelector('.d') });
        }
        cell.append(stub, btn); this._row.append(cell);
        const st = { i, cell, btn, sl, ph: Math.random() * 6, p: 0, dx: 0, dy: 0, x: 0, y: 0, vx: 0, vy: 0, rz: 0, ry: 0, curl: 3, mode: 'hang', gone: false };
        this._s.push(st); this._bind(st);
        if (taken.includes(i + 1)) { st.gone = true; st.mode = 'done'; cell.classList.add('gone'); btn.remove(); }
      }
      wake();
    }
    _bind(s) {
      let sx, sy, moved;
      s.btn.onpointerenter = () => { s.hover = true; wake(); }; s.btn.onpointerleave = () => { s.hover = false; };
      s.btn.onpointerdown = e => { if (s.mode !== 'hang') return; s.btn.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; moved = false; s.mode = 'pull'; s.held = true; s.cell.style.zIndex = 2; this.style.zIndex = 9; wake(); };
      s.btn.onpointermove = e => { if (!s.held) return; s.dx = e.clientX - sx; s.dy = e.clientY - sy; if (Math.hypot(s.dx, s.dy) > 6) moved = true; wake(); };
      s.btn.onpointerup = s.btn.onpointercancel = e => {
        if (!s.held) return; s.held = false;
        if (s.mode === 'pull' && e.type === 'pointerup' && pull(s) > .93) this._off(s);
        if (s.mode === 'pull') { s.dx = s.dy = 0; s.mode = 'hang'; }
        if (s.mode === 'free') { this._give(s); }
        s.skip = moved;
        wake();
      };
      s.btn.onclick = () => { if (s.skip || s.mode !== 'hang') { s.skip = false; return; } s.auto = 0; s.mode = 'auto'; s.cell.style.zIndex = 2; this.style.zIndex = 9; this._give(s); wake(); };
    }
    _give(s) {
      const v = this.getAttribute('value') ?? this.getAttribute('label') ?? '';
      if (v && !this.hasAttribute('nocopy')) navigator.clipboard?.writeText(v).catch(() => {});
      this.dispatchEvent(new CustomEvent('take', { bubbles: true, detail: { index: s.i, value: v } }));
    }
    _off(s) {
      s.gone = true; s.mode = 'free'; s.cell.classList.add('gone'); s.y = s.dy; s.x = s.dx;
      s.sl[0].el.firstChild.style.clipPath = `polygon(${ragged(20, 18).map(p => `${p[0]}% ${p[1]}%`)},100% 100%,0 100%)`;
      if (!this.hasAttribute('quiet')) rip();
      this.dispatchEvent(new CustomEvent('tear', { bubbles: true, detail: { index: s.i, left: this.left } }));
    }
    _step(t, dt) {
      let go = !calm.matches; const k = 1 - Math.exp(-dt * 14);
      for (const s of this._s) {
        if (s.mode === 'done') continue;
        let curl = 2.6 + Math.sin(t * 1.3 + s.ph + s.i * .5) * 1.5, tr = '';
        if (calm.matches) curl = 2.6;
        if (s.mode === 'auto') { go = true; s.auto += dt / .32; s.dx = 10 * (s.i % 2 ? 1 : -1) * s.auto; s.dy = 74 * s.auto; }
        if (s.mode === 'hang' || s.mode === 'pull' || s.mode === 'auto') {
          const goal = s.mode === 'hang' ? 0 : pull(s);
          s.p += (goal - s.p) * (s.mode === 'auto' ? 1 : 1 - Math.exp(-dt * 24)); if (Math.abs(goal - s.p) > .002) go = true;
          if (s.p > .93 && s.mode !== 'hang') { this._off(s); go = true; }
          else {
            const side = s.dx >= 0 ? 1 : -1; if (s.p > .02 && !s.side) s.side = side; if (s.p < .02) s.side = 0;
            const sd = s.side || side; curl += s.hover ? 4 : 0; curl += s.p * (s.dy < 0 ? 16 : -3);
            s.btn.style.transformOrigin = `${sd > 0 ? 100 : 0}% 0`; s.rz = -sd * s.p * 20; tr = `translateY(${s.p * 5}px) rotateZ(${s.rz}deg)`;
          }
        }
        if (s.mode === 'free') {
          go = true; const ox = s.x, oy = s.y;
          if (s.held) { s.x += (s.dx - s.x) * k; s.y += (s.dy - s.y) * k; s.vx = (s.x - ox) / dt; s.vy = (s.y - oy) / dt; s.rz += (clamp(-s.vx * .05, -40, 40) - s.rz) * k; curl += clamp(-s.vy * .02, -12, 12); s.t0 = t; }
          else {
            s.t0 ??= t; const a = t - s.t0; s.vy += (300 - s.vy) * Math.min(1, dt * 3); s.vx += (Math.cos(a * 4.2 + s.ph) * 170 - s.vx) * Math.min(1, dt * 4);
            s.x += s.vx * dt; s.y += s.vy * dt; s.rz += (Math.sin(a * 4.2 + s.ph) * 34 - s.rz) * k * .5; s.ry = Math.sin(a * 2.6) * 55; curl += Math.sin(a * 5) * 7;
            const o = calm.matches ? 0 : clamp(1 - (a - 1.5) / .5, 0, 1); s.btn.style.opacity = o; if (!o) { s.mode = 'done'; const had = this.shadowRoot.activeElement === s.btn; s.btn.remove(); if (had) this._s.find(q => !q.gone)?.btn.focus(); if (!this._s.some(q => q.held || q.mode === 'free' || q.mode === 'auto')) this.style.zIndex = ''; if (!this.left && !this._s.some(q => q.mode !== 'done')) this.dispatchEvent(new CustomEvent('empty', { bubbles: true })); continue; }
          }
          s.btn.style.transformOrigin = '50% 30%'; tr = `translate3d(${s.x}px,${s.y}px,40px) rotateZ(${s.rz}deg) rotateY(${s.ry}deg)`;
        }
        s.curl += (curl - s.curl) * k; s.btn.style.transform = tr;
        let sum = 0, was = 0; s.sl.forEach((q, j) => { const a = s.curl * (.35 + j * .2); sum += a; q.el.style.transform = `rotateX(${a.toFixed(2)}deg)`; const o = clamp(Math.abs(Math.sin(sum * .01745)) * .3, 0, .4); q.d.style.background = `linear-gradient(rgba(0,0,0,${was.toFixed(3)}),rgba(0,0,0,${o.toFixed(3)}))`; was = o; });
      }
      return go;
    }
  }
  customElements.define('tear-off', TearOff);
})();
