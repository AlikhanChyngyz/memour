"use client";

import { useEffect, useRef } from "react";

/*
 * Full-screen dot grid behind the auth pages. The dots react to the mouse the
 * same way the landing page's glyph grid does: a short trail of small ripples
 * drags them along behind the cursor, wobbles them, brightens them a little,
 * and lets them settle. Numbers match components/landing/glyph-story.tsx.
 */

const GAP = 12; // px between dots
const CELL = 7; // about one glyph cell on the landing page, so ripples match in size
const R = 6 * CELL; // ripple radius
const MAX_SHIFT = 4 * CELL;
const TRAIL = 32;
const DOT = "255,247,236"; // cream

type Point = { x: number; y: number; vx: number; vy: number; life: number };

export function DotGrid() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0, h = 0;
    let dots: Float32Array = new Float32Array(0); // x, y pairs
    let still = true; // nothing to animate: skip redraws

    const drawStatic = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(${DOT},0.16)`;
      ctx.beginPath();
      for (let i = 0; i < dots.length; i += 2) {
        ctx.moveTo(dots[i] + 0.75, dots[i + 1]);
        ctx.arc(dots[i], dots[i + 1], 0.75, 0, 6.283);
      }
      ctx.fill();
    };

    const size = () => {
      const dpr = devicePixelRatio || 1;
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const pts: number[] = [];
      for (let y = GAP / 2; y < h; y += GAP) for (let x = GAP / 2; x < w; x += GAP) pts.push(x, y);
      dots = new Float32Array(pts);
      drawStatic();
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);

    // the trail: eased pointer, one point per frame while moving, each fading over ~half a second
    const trail: Point[] = [];
    const m = { x: 0, y: 0, tx: 0, ty: 0, on: false, fresh: true };
    const onMove = (e: PointerEvent) => {
      m.tx = e.clientX;
      m.ty = e.clientY;
      if (m.fresh) { m.x = m.tx; m.y = m.ty; m.fresh = false; }
      m.on = true;
    };
    const onLeave = () => { m.on = false; m.fresh = true; };
    if (!reduceMotion) {
      addEventListener("pointermove", onMove);
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      for (const p of trail) p.life = Math.max(0, p.life - 0.035);
      while (trail.length && trail[0].life <= 0) trail.shift();
      if (m.on) {
        const nx = m.x + (m.tx - m.x) * 0.45, ny = m.y + (m.ty - m.y) * 0.45;
        const vx = nx - m.x, vy = ny - m.y;
        m.x = nx; m.y = ny;
        const speed = Math.hypot(vx, vy);
        if (speed >= 0.3) {
          const k = Math.min(1, 24 / speed);
          trail.push({ x: nx, y: ny, vx: vx * k, vy: vy * k, life: 1 });
          if (trail.length > TRAIL) trail.shift();
        }
      }
      if (!trail.length) {
        if (!still) { drawStatic(); still = true; }
        return;
      }
      still = false;

      // only dots near the trail move; everything else is drawn in one batch
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of trail) {
        x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
      }
      const pad = 3 * R;
      x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;

      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = `rgba(${DOT},0.16)`;
      ctx.beginPath();
      const moving: number[] = [];
      for (let i = 0; i < dots.length; i += 2) {
        const dx0 = dots[i], dy0 = dots[i + 1];
        if (dx0 < x0 || dx0 > x1 || dy0 < y0 || dy0 > y1) {
          ctx.moveTo(dx0 + 0.75, dy0);
          ctx.arc(dx0, dy0, 0.75, 0, 6.283);
        } else moving.push(i);
      }
      ctx.fill();

      for (const i of moving) {
        const px = dots[i], py = dots[i + 1];
        let dx = 0, dy = 0, glow = 0;
        for (const p of trail) {
          const ex = px - p.x, ey = py - p.y, rr = ex * ex + ey * ey;
          if (rr > 9 * R * R) continue;
          const f = Math.exp(-rr / (R * R)) * p.life * p.life;
          if (f < 0.002) continue;
          const r = Math.sqrt(rr) || 1;
          const wobble = Math.sin((r / CELL) * 1.1 - t * 7) * f * CELL * 0.9;
          dx += p.vx * f * 0.9 - (ex / r) * wobble; // dragged along, wobbling
          dy += p.vy * f * 0.9 - (ey / r) * wobble;
          glow += f;
        }
        const len = Math.hypot(dx, dy);
        if (len > MAX_SHIFT) { dx *= MAX_SHIFT / len; dy *= MAX_SHIFT / len; }
        glow = Math.min(glow, 1);
        ctx.fillStyle = `rgba(${DOT},${0.16 + 0.5 * glow})`;
        ctx.beginPath();
        ctx.arc(px + dx, py + dy, 0.75 + 0.6 * glow, 0, 6.283);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="fixed inset-0 -z-10 block size-full" />;
}
