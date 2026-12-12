// Injected into every page by record.mjs: fake cursor, click ripple, full-screen slide layer.
(() => {
  if (window.__mc || window.top !== window) return;
  const mk = () => {
    const css = document.createElement("style");
    css.textContent = `
      #mc-cursor{position:fixed;left:0;top:0;width:34px;height:34px;z-index:2147483646;pointer-events:none;opacity:0;
        filter:drop-shadow(0 2px 3px rgba(0,0,0,.45));transition:opacity .25s}
      #mc-ripple{position:fixed;left:0;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;z-index:2147483645;
        pointer-events:none;border:3px solid #b0211b;opacity:0}
      #mc-slide{position:fixed;inset:0;z-index:2147483000;border:0;width:100vw;height:100vh;background:#f4eedf;opacity:0;
        transition:opacity .4s ease;pointer-events:none}`;
    document.documentElement.appendChild(css);
    const cur = document.createElement("div");
    cur.id = "mc-cursor";
    cur.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34"><path d="M3 2 L3 19 L7.6 14.8 L10.6 21.5 L13.4 20.2 L10.5 13.6 L16.8 13.4 Z" fill="#fff" stroke="#1b2130" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    const rip = document.createElement("div");
    rip.id = "mc-ripple";
    const fr = document.createElement("iframe");
    fr.id = "mc-slide";
    document.documentElement.append(fr, cur, rip);
    return { cur, rip, fr };
  };
  let els = null, x = -100, y = -100;
  const ensure = () => (els ||= mk());
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  window.__mc = {
    moveTo(tx, ty, ms) {
      const { cur } = ensure();
      cur.style.opacity = "1";
      if (x < 0) { x = tx - 160; y = ty + 90; }
      const sx = x, sy = y, bend = Math.min(60, Math.hypot(tx - sx, ty - sy) * 0.12);
      return new Promise((res) => {
        const t0 = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / ms), e = ease(t);
          x = sx + (tx - sx) * e;
          y = sy + (ty - sy) * e - Math.sin(Math.PI * e) * bend;
          cur.style.transform = `translate(${x - 4}px,${y - 3}px)`;
          t < 1 ? requestAnimationFrame(step) : res(true);
        };
        requestAnimationFrame(step);
      });
    },
    ripple() {
      const { rip } = ensure();
      rip.style.left = x + "px"; rip.style.top = y + "px";
      rip.animate([{ transform: "scale(.4)", opacity: 0.9 }, { transform: "scale(3.2)", opacity: 0 }], { duration: 550, easing: "ease-out" });
    },
    slide(url) {
      const { fr, cur } = ensure();
      if (url) { fr.src = url; cur.style.opacity = "0"; fr.style.opacity = "0"; fr.onload = () => requestAnimationFrame(() => (fr.style.opacity = "1")); }
      else { fr.style.opacity = "0"; }
      return new Promise((r) => setTimeout(r, 50));
    },
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", ensure) : ensure();
})();
