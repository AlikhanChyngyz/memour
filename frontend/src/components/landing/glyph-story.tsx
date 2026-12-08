"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";

/*
 * The landing page's scroll story (docs/explorations/landing-glyph-grid, v4):
 * a 5 x 3 grid alternating album covers and photos, each drawn as flickering
 * characters in the image's own colours, with a small trailing wave under the
 * mouse. Scrolling down, it pixelates out to black from the bottom up, then the
 * images rise back from the bottom with the name in the centre.
 */

const COLS = 5, ROWS = 3, N = 56, RATE = 0.12, TRAIL = 32;
const GW = COLS * N, GH = ROWS * N; // character cells
const GLYPHS = "@#%&$*+=-:;!?/\\|()[]{}<>~^0123456789ABCDEFGHJKLMNPRSTUVXYZabdeghkmnpqrsuwxz";
const COVERS = [1, 2, 3, 4].map((i) => `/landing/cover${i}.jpg`);
const PICS = [1, 2, 3, 4, 5, 6].map((i) => `/landing/pic${i}.jpg`);
const SCREENS = 7; // the story is 7 screens tall

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
#define TRAIL ${TRAIL}
uniform vec2 uRes, uGrid, uOrigin;
uniform float uCell;
uniform vec4 uP[TRAIL];      // trail points: x, y, vx, vy (device px, px per frame)
uniform float uL[TRAIL];     // each point's remaining life, 1 -> 0
uniform float uTime, uProg, uIn, uDim;
uniform sampler2D uImg, uIdx, uAtlas;
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);

  // small ripples left behind the mouse: drag the characters along, wobble, relax
  float R = 6.0 * uCell;
  vec2 disp = vec2(0.0); float glow = 0.0;
  for (int i = 0; i < TRAIL; i++) {
    float life = uL[i];
    if (life <= 0.0) continue;
    vec2 d = p - uP[i].xy;
    float rr = dot(d, d);
    float f = exp(-rr / (R * R)) * life * life;
    if (f < 0.002) continue;
    float r = sqrt(rr);
    vec2 dir = r > 0.001 ? d / r : vec2(0.0);
    disp -= uP[i].zw * f * 0.9;
    disp += dir * sin(r / uCell * 1.1 - uTime * 7.0) * f * uCell * 0.9;
    glow += f;
  }
  float dl = length(disp), mx = 4.0 * uCell;
  if (dl > mx) disp *= mx / dl;
  vec2 q = p + disp;

  vec2 g = (q - uOrigin) / uCell;
  vec2 cell = clamp(floor(g), vec2(0.0), uGrid - 1.0);
  vec2 local = fract(g);

  // a ragged front rising from the bottom. Going out it leaves black behind,
  // coming back it leaves the images; blocks pass through a flat colour on the way
  float B = 7.0, BAND = 5.0;
  vec2 blk = floor(cell / B), nb = uGrid / B;
  float dd = uProg * (nb.y + BAND + 1.0) - (nb.y - 1.0 - blk.y + hash(blk) * BAND);
  bool isBlack = uIn > 0.5 ? dd <= 0.0 : dd >= 1.0;
  if (isBlack) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  if (dd > 0.0 && dd < 1.0) {
    vec2 bc = min(blk * B + floor(B * 0.5), uGrid - 1.0);
    o = vec4(texelFetch(uImg, ivec2(bc), 0).rgb * (1.0 - uDim), 1.0); return;
  }

  vec3 col = texelFetch(uImg, ivec2(cell), 0).rgb;
  float gi = floor(texelFetch(uIdx, ivec2(cell), 0).r * 255.0 + 0.5);
  vec2 slot = vec2(mod(gi, 16.0), floor(gi / 16.0));
  vec2 auv = (slot + local) / vec2(16.0, 8.0);
  vec2 gg = g / vec2(16.0, 8.0);
  float a = textureGrad(uAtlas, auv, dFdx(gg), dFdy(gg)).a;
  col *= 1.0 + 0.3 * min(glow, 1.0);
  o = vec4(col * a * (1.0 - uDim), 1.0);
}`;

const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export function GlyphStory() {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const blackRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current!, cv = canvasRef.current!;
    const gl = cv.getContext("webgl2", { antialias: false });
    if (!gl || gl.isContextLost()) return; // the black stage and the name still work without it
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      // Don't take the page down over a decorative effect; the stage just stays black.
      console.error("Glyph grid shader failed:", gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      res: U("uRes"), origin: U("uOrigin"), cell: U("uCell"), p: U("uP"), l: U("uL"),
      time: U("uTime"), prog: U("uProg"), inn: U("uIn"), dim: U("uDim"),
    };
    gl.uniform1i(U("uImg"), 0);
    gl.uniform1i(U("uIdx"), 1);
    gl.uniform1i(U("uAtlas"), 2);
    gl.uniform2f(U("uGrid"), GW, GH);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    const texture = (unit: number, minFilter: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, minFilter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };

    // which glyph each cell shows
    const idx = new Uint8Array(GW * GH).map(() => (Math.random() * GLYPHS.length) | 0);
    texture(1, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, GW, GH, 0, gl.RED, gl.UNSIGNED_BYTE, idx);

    let cancelled = false, raf = 0, ready = false;

    // glyph atlas, in the page's Geist Mono
    const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "monospace";
    const atlasReady = document.fonts.load(`500 64px ${mono}`).catch(() => {}).then(() => {
      const c = document.createElement("canvas");
      c.width = 1024; c.height = 512;
      const x = c.getContext("2d")!;
      x.fillStyle = "#fff";
      x.font = `500 64px ${mono}`;
      x.textAlign = "center";
      x.textBaseline = "middle";
      [...GLYPHS].forEach((ch, i) => x.fillText(ch, (i % 16) * 64 + 32, Math.floor(i / 16) * 64 + 35));
      texture(2, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
    });

    // image mosaic, one pixel per character cell: cover | pic | cover ..., next row flipped
    const load = (src: string) =>
      new Promise<HTMLImageElement | null>((r) => {
        const im = new Image();
        im.onload = () => r(im);
        im.onerror = () => r(null);
        im.src = src;
      });
    const mosaic = document.createElement("canvas");
    mosaic.width = GW; mosaic.height = GH;
    const mx = mosaic.getContext("2d")!;
    mx.imageSmoothingQuality = "high";
    let ci = 0, pi = 0;
    const jobs: Promise<void>[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let k = 0; k < COLS; k++) {
        const src = (r + k) % 2 === 0 ? COVERS[ci++ % COVERS.length] : PICS[(pi++ * 5) % PICS.length];
        jobs.push(load(src).then((im) => {
          if (!im) return;
          const s = Math.min(im.width, im.height);
          mx.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, k * N, r * N, N, N);
        }));
      }
    const mosaicReady = Promise.all(jobs).then(() => {
      texture(0, gl.NEAREST);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mosaic);
    });

    // size: square tiles that cover the screen, grid centred
    let dpr = 1;
    const layout = () => {
      dpr = devicePixelRatio || 1;
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      const tile = Math.max(cv.width / COLS, cv.height / ROWS);
      gl.uniform2f(u.res, cv.width, cv.height);
      gl.uniform1f(u.cell, tile / N);
      gl.uniform2f(u.origin, (cv.width - tile * COLS) / 2, (cv.height - tile * ROWS) / 2);
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(cv);

    // mouse trail
    const P = new Float32Array(TRAIL * 4), L = new Float32Array(TRAIL);
    const m = { x: 0, y: 0, tx: 0, ty: 0, on: false, fresh: true };
    let head = 0;
    const onMove = (e: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      m.tx = (e.clientX - b.left) * dpr;
      m.ty = (e.clientY - b.top) * dpr;
      if (m.fresh) { m.x = m.tx; m.y = m.ty; m.fresh = false; }
      m.on = true;
    };
    const onLeave = () => { m.on = false; m.fresh = true; };
    if (!reduceMotion) {
      addEventListener("pointermove", onMove);
      document.documentElement.addEventListener("pointerleave", onLeave);
    }
    const stepTrail = () => {
      for (let i = 0; i < TRAIL; i++) L[i] = Math.max(0, L[i] - 0.035);
      if (!m.on) return;
      const nx = m.x + (m.tx - m.x) * 0.45, ny = m.y + (m.ty - m.y) * 0.45;
      const vx = nx - m.x, vy = ny - m.y;
      m.x = nx; m.y = ny;
      const speed = Math.hypot(vx, vy);
      if (speed < 0.3 * dpr) return;
      const k = Math.min(1, (24 * dpr) / speed);
      P.set([nx, ny, vx * k, vy * k], head * 4);
      L[head] = 1;
      head = (head + 1) % TRAIL;
    };

    const flicker = () => {
      const n = Math.round(idx.length * RATE);
      for (let j = 0; j < n; j++) idx[(Math.random() * idx.length) | 0] = (Math.random() * GLYPHS.length) | 0;
      gl.activeTexture(gl.TEXTURE1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RED, gl.UNSIGNED_BYTE, idx);
    };

    // scroll: out (.12-.34), black (.34-.56), back in (.56-.78), name (.76-.86)
    const story = () => {
      const rect = track.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height - innerHeight)));
      const back = p >= 0.45;
      gl.uniform1f(u.prog, back ? seg(p, 0.56, 0.78) : seg(p, 0.12, 0.34));
      gl.uniform1f(u.inn, back ? 1 : 0);
      const nameP = seg(p, 0.76, 0.86);
      gl.uniform1f(u.dim, 0.35 * nameP);
      if (nameRef.current) {
        nameRef.current.style.opacity = String(nameP);
        nameRef.current.style.transform = `scale(${0.97 + 0.03 * nameP})`;
        nameRef.current.style.visibility = nameP > 0 ? "visible" : "hidden";
      }
      if (blackRef.current) blackRef.current.style.opacity = String(Math.min(seg(p, 0.36, 0.41), 1 - seg(p, 0.5, 0.55)));
      if (hintRef.current) hintRef.current.style.opacity = String(1 - seg(p, 0.02, 0.08));
    };

    let lastFlicker = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!ready) return;
      if (!reduceMotion && now - lastFlicker > 50) { flicker(); lastFlicker = now; }
      stepTrail();
      gl.uniform4fv(u.p, P);
      gl.uniform1fv(u.l, L);
      gl.uniform1f(u.time, now / 1000);
      story();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    Promise.all([atlasReady, mosaicReady]).then(() => {
      if (cancelled) return;
      ready = true;
    });
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={trackRef} style={{ height: `${SCREENS * 100}svh` }} className="relative bg-black">
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block size-full" />

        {/* The black screen: content to come */}
        <div ref={blackRef} className="pointer-events-none absolute inset-0 opacity-0" />

        <div
          ref={nameRef}
          className="invisible absolute inset-0 flex flex-col items-center justify-center gap-8 opacity-0"
        >
          {/* The page's h1 is in the header; this is the same name, shown large at the end */}
          <p aria-hidden="true" className="font-heading text-[clamp(56px,11vw,132px)] leading-none font-bold tracking-[-0.04em] [text-shadow:0_2px_40px_#2a1408cc]">
            memour
          </p>
          <Button
            nativeButton={false}
            render={<Link href="/register" />}
            size="lg"
          >
            Start your board
          </Button>
        </div>

        <div
          ref={hintRef}
          aria-hidden="true"
          className="text-soft absolute bottom-6 left-1/2 -translate-x-1/2 text-xs font-medium tracking-wide text-foreground"
          style={{ textShadow: "0 1px 6px #000" }}
        >
          Scroll ↓
        </div>
      </div>
    </div>
  );
}
