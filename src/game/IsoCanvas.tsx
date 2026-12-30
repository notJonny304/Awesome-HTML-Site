import { useEffect, useRef } from 'react';
import { CROP } from './data';
import { N, inGrid, isRipe, type Game } from './engine';
import { PH, PW, TD, TH, TW, gnomeSprite, plantSprite, tileSprite } from './sprites';

type Props = { game: Game; onTile: (i: number) => void; onHover: (i: number | null) => void; zoom: number; setZoom: (z: number) => void };

export default function IsoCanvas({ game, onTile, onHover, zoom, setZoom }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef(game); gameRef.current = game;
  const cam = useRef({ x: 0, y: 0 });
  const hover = useRef<number | null>(null);
  const zoomRef = useRef(zoom); zoomRef.current = zoom;
  const cbs = useRef({ onTile, onHover, setZoom }); cbs.current = { onTile, onHover, setZoom };

  useEffect(() => {
    const c = cv.current!, w = wrap.current!; const ctx = c.getContext('2d')!;
    let raf = 0, W = 0, H = 0, dpr = 1;
    const stars = Array.from({ length: 90 }, () => [Math.random(), Math.random() * .7, Math.random()]);
    const rain = Array.from({ length: 140 }, () => [Math.random(), Math.random()]);
    const resize = () => { dpr = Math.min(3, devicePixelRatio || 1); const r = w.getBoundingClientRect(); W = c.width = Math.round(r.width * dpr); H = c.height = Math.round(r.height * dpr); c.style.width = r.width + 'px'; c.style.height = r.height + 'px'; };
    resize(); const ro = new ResizeObserver(resize); ro.observe(w);
    const scale = () => Math.max(1, Math.round(zoomRef.current * dpr * 2) / 2);
    const origin = (S: number) => ({ ox: W / 2 + cam.current.x * dpr, oy: H / 2 - (N * TH / 2) * S + cam.current.y * dpr });
    const pick = (mx: number, my: number) => {
      const S = scale(); const { ox, oy } = origin(S); const px = (mx * dpr - ox) / S, py = (my * dpr - oy) / S;
      const x = Math.floor((px / (TW / 2) + py / (TH / 2)) / 2), y = Math.floor((py / (TH / 2) - px / (TW / 2)) / 2);
      return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : null;
    };

    const draw = (now: number) => {
      const G = gameRef.current.g; const S = scale(); const { ox, oy } = origin(S); const t = now / 1000;
      ctx.imageSmoothingEnabled = false;
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#050b10'); sky.addColorStop(1, G.event?.id === 'invasion' ? '#1d0a24' : G.event?.id === 'golden' ? '#2a1a08' : '#0b1d1a'); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      for (const [sx, sy, p] of stars) { ctx.globalAlpha = .3 + .7 * Math.abs(Math.sin(t * .8 + p * 9)); ctx.fillStyle = '#cfffe6'; const s = Math.max(1, Math.round(dpr * 1.5)); ctx.fillRect(Math.round(sx * W), Math.round(sy * H), s, s); }
      ctx.globalAlpha = 1;
      const order: number[] = []; for (let s = 0; s < 2 * N - 1; s++) for (let x = 0; x < N; x++) { const y = s - x; if (y >= 0 && y < N) order.push(y * N + x); }
      for (const i of order) {
        const x = i % N, y = Math.floor(i / N); const p = G.plots[i]; const on = inGrid(G, i);
        const sx = ox + (x - y) * TW / 2 * S, sy = oy + (x + y) * TH / 2 * S;
        const tile = tileSprite(!on ? 'locked' : p.crop ? (p.water > 0 ? 'wet' : 'soil') : 'grass', (x * 7 + y * 13) % 5);
        ctx.drawImage(tile, Math.round(sx - TW / 2 * S), Math.round(sy), TW * S, (TH + TD) * S);
        if (hover.current === i && on) { ctx.globalAlpha = .28 + .12 * Math.sin(t * 6); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + TW / 2 * S, sy + TH / 2 * S); ctx.lineTo(sx, sy + TH * S); ctx.lineTo(sx - TW / 2 * S, sy + TH / 2 * S); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
        if (!p.crop || !on) continue;
        const c = CROP[p.crop]; const prog = p.age / c.grow; const ripe = prog >= 1;
        const stage = ripe ? 3 : prog < .2 ? 0 : prog < .55 ? 1 : 2;
        const rl = !ripe ? 0 : p.rot >= 1 ? 4 : Math.floor(p.rot * 3.99);
        const spr = plantSprite(p.crop, stage, rl, p.golden);
        const ph = i * 1.7;
        let bx = 0, by = 0;
        if (rl === 4) { bx = Math.round(Math.sin(t * 40 + ph)) ; by = Math.round(Math.cos(t * 33 + ph)); }
        else if (ripe && p.crop === 'shroom') by = -Math.round(Math.abs(Math.sin(t * 5 + ph)) * 3);
        else if (ripe) by = Math.round(Math.sin(t * 2 + ph));
        const gx = sx - PW / 2 * S + bx * S, gy = sy + TH / 2 * S - 50 * S + by * S;
        if (ripe && rl < 2) { const glow = ctx.createRadialGradient(sx, sy + TH / 2 * S - 22 * S, 0, sx, sy + TH / 2 * S - 22 * S, 26 * S); glow.addColorStop(0, (p.golden ? '#ffd23c' : c.pal.fruit) + '55'); glow.addColorStop(1, '#0000'); ctx.fillStyle = glow; ctx.fillRect(sx - 30 * S, sy - 40 * S, 60 * S, 60 * S); }
        ctx.drawImage(spr, Math.round(gx), Math.round(gy), PW * S, PH * S);
        const barY = Math.round(gy - 3 * S), barX = Math.round(sx - 10 * S);
        if (!ripe) { ctx.fillStyle = '#0a1612'; ctx.fillRect(barX - S, barY - S, 22 * S, 4 * S); ctx.fillStyle = '#244'; ctx.fillRect(barX, barY, 20 * S, 2 * S); ctx.fillStyle = '#5ec8ff'; ctx.fillRect(barX, barY, Math.round(20 * prog) * S, 2 * S); }
        else if (p.rot > 0 && p.rot < 1) { ctx.fillStyle = '#0a1612'; ctx.fillRect(barX - S, barY - S, 22 * S, 4 * S); ctx.fillStyle = '#244'; ctx.fillRect(barX, barY, 20 * S, 2 * S); ctx.fillStyle = p.rot > .66 ? '#ff6b5e' : p.rot > .33 ? '#ffc93c' : '#7dffb0'; ctx.fillRect(barX, barY, Math.round(20 * (1 - p.rot)) * S, 2 * S); }
        if (ripe && p.rot < .15 && Math.sin(t * 4 + ph) > .6) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(sx + 12 * S), Math.round(gy + 8 * S), S, 3 * S); ctx.fillRect(Math.round(sx + 11 * S), Math.round(gy + 9 * S), 3 * S, S); }
        if (rl >= 2) for (let k = 0; k < 3; k++) { const ph2 = (t * .8 + k / 3) % 1; ctx.globalAlpha = Math.sin(ph2 * Math.PI); ctx.fillStyle = '#c6d94f'; for (let j = 0; j < 6; j++) ctx.fillRect(Math.round(sx + (k - 1) * 9 * S + Math.round(Math.sin(j * 1.3 + t * 3)) * S), Math.round(gy + (6 - ph2 * 12 - j * 2) * S), S, S * 2); ctx.globalAlpha = 1; }
      }
      // gnomes
      for (let k = 0; k < G.up.gnome; k++) {
        const a = t * .15 + k * 2.1; const gs = 4 + G.up.land; const off = (N - gs) / 2;
        const fx = off + (Math.sin(a) * .5 + .5) * gs, fy = off + (Math.cos(a * 1.3) * .5 + .5) * gs;
        const sx = ox + (fx - fy) * TW / 2 * S, sy = oy + (fx + fy) * TH / 2 * S;
        ctx.drawImage(gnomeSprite(Math.floor(t * 6) % 2), Math.round(sx - 8 * S), Math.round(sy - 14 * S), 16 * S, 22 * S);
      }
      if (G.dome > 0) {
        const gs = 4 + G.up.land; const cy = oy + N * TH / 2 * S; const rx = gs * TW / 2 * S * 1.05, ry = gs * TH * S * 1.4;
        ctx.save(); ctx.globalAlpha = .9; const gr = ctx.createRadialGradient(ox - rx * .3, cy - ry * .6, 0, ox, cy, rx); gr.addColorStop(0, 'rgba(160,240,255,.22)'); gr.addColorStop(1, 'rgba(94,242,160,.05)'); ctx.fillStyle = gr;
        ctx.beginPath(); ctx.ellipse(ox, cy, rx, ry, 0, Math.PI, 0); ctx.lineTo(ox + rx, cy + TH * S); ctx.ellipse(ox, cy + TH * S, rx, rx * .25, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 3 * S; ctx.strokeStyle = 'rgba(180,250,255,.55)'; ctx.stroke(); ctx.restore();
      }
      if (G.event?.id === 'rain' || G.event?.id === 'meteor') {
        ctx.fillStyle = G.event.id === 'rain' ? 'rgba(127,212,255,.6)' : 'rgba(208,123,255,.8)';
        for (const d of rain) { const yy = ((d[1] + t * (G.event.id === 'rain' ? .9 : .3)) % 1) * H; const xx = (d[0] * W + yy * .2) % W; ctx.fillRect(Math.round(xx), Math.round(yy), Math.max(1, dpr * 1.5), G.event.id === 'rain' ? 8 * dpr : 3 * dpr); }
      }
      // floating text
      const fxs = gameRef.current.fx.current; const nowMs = performance.now();
      gameRef.current.fx.current = fxs.filter(f => nowMs - f.t0 < 1400);
      ctx.textAlign = 'center'; ctx.font = `${Math.round(9 * S)}px "Pixelify Sans", monospace`; ctx.lineWidth = Math.max(2, S * 1.5); ctx.strokeStyle = '#0a1612';
      for (const f of gameRef.current.fx.current) {
        const k = (nowMs - f.t0) / 1400; const x = f.i % N, y = Math.floor(f.i / N);
        const sx = ox + (x - y) * TW / 2 * S, sy = oy + (x + y) * TH / 2 * S - 40 * S - k * 26 * S;
        ctx.globalAlpha = 1 - k * k; ctx.strokeText(f.text, sx, sy); ctx.fillStyle = f.color; ctx.fillText(f.text, sx, sy);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    let down: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
    const pd = (e: PointerEvent) => { c.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, cx: cam.current.x, cy: cam.current.y, moved: false }; };
    const pm = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 6) down.moved = true; if (down.moved) cam.current = { x: down.cx + dx, y: down.cy + dy }; }
      const h = pick(e.clientX - r.left, e.clientY - r.top); if (h !== hover.current) { hover.current = h; cbs.current.onHover(h); }
    };
    const pu = (e: PointerEvent) => { const r = c.getBoundingClientRect(); if (down && !down.moved) { const h = pick(e.clientX - r.left, e.clientY - r.top); if (h !== null) cbs.current.onTile(h); } down = null; };
    const pl = () => { hover.current = null; cbs.current.onHover(null); };
    const wh = (e: WheelEvent) => { e.preventDefault(); cbs.current.setZoom(Math.min(4, Math.max(.75, zoomRef.current * (e.deltaY > 0 ? .9 : 1.1)))); };
    c.addEventListener('pointerdown', pd); c.addEventListener('pointermove', pm); c.addEventListener('pointerup', pu); c.addEventListener('pointerleave', pl); c.addEventListener('wheel', wh, { passive: false });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); c.removeEventListener('pointerdown', pd); c.removeEventListener('pointermove', pm); c.removeEventListener('pointerup', pu); c.removeEventListener('pointerleave', pl); c.removeEventListener('wheel', wh); };
  }, []);

  return <div ref={wrap} className="absolute inset-0"><canvas ref={cv} className="block touch-none select-none" style={{ imageRendering: 'pixelated', cursor: 'pointer' }} aria-label="Isometric farm. Click a tile to plant, water or harvest." /></div>;
}

export { isRipe };
