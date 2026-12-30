import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { CROP, CROPS, EVENTS, UPGRADES, gridSize, upCost, xpFor, type CropId, type EventId, type Quest, type QuestKind, type UpId } from './data';

export type Plot = { crop: CropId | null; age: number; rot: number; water: number; golden: boolean };
export type ReceiptKind = 'harvest' | 'fresh' | 'compost' | 'rescue' | 'quest' | 'event' | 'level';
export type Receipt = { id: string; kind: ReceiptKind; text: string; coins: number; aura: number; at: number };
export type Day = { harvested: number; rescued: number; crises: number; coins: number; aura: number; rotted: number; planted: number };
export type Fx = { id: number; i: number; text: string; color: string; t0: number };
export type G = {
  coins: number; aura: number; xp: number; lvl: number; up: Record<UpId, number>; plots: Plot[];
  receipts: Receipt[]; days: Record<string, Day>; quests: Quest[]; event: { id: EventId; ends: number } | null; nextEvent: number;
  dome: number; domeCd: number; time: number; lastSeen: number; sprAcc: number; gnomeAcc: number; spreadAcc: number;
  totals: { coins: number; harvested: number; rotted: number; rescued: number };
};

export const N = 10; // max grid
const KEY = 'rotagotchi-tycoon-v1';
const EMPTY_DAY: Day = { harvested: 0, rescued: 0, crises: 0, coins: 0, aura: 0, rotted: 0, planted: 0 };
export const dayKey = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA');
const rid = () => Math.random().toString(36).slice(2, 9);
export const emptyPlot = (): Plot => ({ crop: null, age: 0, rot: 0, water: 0, golden: false });
export const inGrid = (g: G, i: number) => { const s = gridSize(g.up.land); const o = Math.floor((N - s) / 2); const x = i % N, y = Math.floor(i / N); return x >= o && y >= o && x < o + s && y < o + s; };
export const isRipe = (p: Plot) => !!p.crop && p.age >= CROP[p.crop].grow;

function newQuest(lvl: number): Quest {
  const unlocked = CROPS.filter(c => c.lvl <= lvl);
  const kinds: QuestKind[] = ['harvest', 'harvest', 'earn', 'fresh', 'water', 'plant'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const crop = unlocked[Math.floor(Math.random() * unlocked.length)];
  const s = 1 + lvl * 0.35;
  const target = kind === 'earn' ? Math.round(150 * Math.pow(lvl, 1.7) / 10) * 10 : kind === 'harvest' ? Math.max(3, Math.round((8 - CROPS.indexOf(crop)) * s * .6)) : Math.round(5 * s);
  const coins = Math.round(40 * Math.pow(lvl, 1.6)); const aura = 2 + Math.round(lvl * 1.5);
  return { id: rid(), kind, crop: kind === 'harvest' ? crop.id : undefined, target, progress: 0, reward: { coins, aura, xp: 10 + lvl * 6 } };
}
export const questText = (q: Quest) => ({ harvest: `Harvest ${q.target} ${q.crop ? CROP[q.crop].name : ''}`, earn: `Earn ${q.target.toLocaleString()} coins`, fresh: `Harvest ${q.target} plants while fresh`, water: `Water ${q.target} plants`, plant: `Plant ${q.target} seeds` }[q.kind]);

function fresh(): G {
  const plots = Array.from({ length: N * N }, emptyPlot);
  return { coins: 40, aura: 0, xp: 0, lvl: 1, up: { land: 0, fert: 0, market: 0, preserve: 0, gnome: 0, replant: 0, sprinkler: 0 }, plots, receipts: [], days: {}, quests: [newQuest(1), newQuest(1), newQuest(1)], event: null, nextEvent: 90, dome: 0, domeCd: 0, time: 0, lastSeen: Date.now(), sprAcc: 0, gnomeAcc: 0, spreadAcc: 0, totals: { coins: 0, harvested: 0, rotted: 0, rescued: 0 } };
}
function load(): G { try { const s = JSON.parse(localStorage.getItem(KEY) || ''); if (s?.plots) return { ...fresh(), ...s }; } catch { /* new */ } return fresh(); }

export function useGame() {
  const g = useRef<G>(load());
  const fx = useRef<Fx[]>([]);
  const [, setV] = useState(0);
  const rerender = () => setV(v => v + 1);
  const pop = (i: number, text: string, color: string) => { fx.current.push({ id: Math.random(), i, text, color, t0: performance.now() }); };
  const day = (patch: Partial<Day>) => { const k = dayKey(); const d = { ...EMPTY_DAY, ...g.current.days[k] }; (Object.keys(patch) as (keyof Day)[]).forEach(f => { d[f] += patch[f] ?? 0; }); g.current.days[k] = d; };
  const log = (kind: ReceiptKind, text: string, coins = 0, aura = 0) => { g.current.receipts.unshift({ id: rid(), kind, text, coins, aura, at: Date.now() }); g.current.receipts.length = Math.min(g.current.receipts.length, 300); };

  const gainXp = (n: number) => {
    const s = g.current; s.xp += n;
    while (s.xp >= xpFor(s.lvl)) {
      s.xp -= xpFor(s.lvl); s.lvl++; const bonus = 50 * s.lvl; s.coins += bonus;
      const un = CROPS.find(c => c.lvl === s.lvl);
      toast.success(`Level ${s.lvl}! +${bonus} coins${un ? ` · Unlocked ${un.name}` : ''}`);
      log('level', `Reached level ${s.lvl}${un ? `, unlocked ${un.name}` : ''}`, bonus);
    }
  };
  const progressQuest = (kind: QuestKind, n: number, crop?: CropId) => {
    const s = g.current;
    s.quests = s.quests.map(q => {
      if (q.kind !== kind || (q.crop && q.crop !== crop)) return q;
      const nq = { ...q, progress: q.progress + n };
      if (nq.progress >= nq.target) {
        s.coins += q.reward.coins; s.aura += q.reward.aura; gainXp(q.reward.xp);
        toast.success(`Quest done: ${questText(q)} → +${q.reward.coins} coins, +${q.reward.aura} aura`);
        log('quest', questText(q), q.reward.coins, q.reward.aura);
        return newQuest(s.lvl);
      }
      return nq;
    });
  };

  const harvestAt = (i: number, auto = false) => {
    const s = g.current; const p = s.plots[i]; if (!p.crop || !isRipe(p)) return false;
    const c = CROP[p.crop];
    if (p.rot >= 1) {
      s.aura = Math.max(0, s.aura - c.aura); s.totals.rotted++; day({ rotted: 1 });
      pop(i, `-${c.aura} aura`, '#c6d94f'); log('compost', `Composted a brainrotted ${c.name}`, 0, -c.aura);
      s.plots[i] = emptyPlot(); return true;
    }
    const mult = (1 + 0.2 * s.up.market) * (s.event?.id === 'golden' ? 2 : 1) * (p.golden ? 5 : 1);
    const coins = Math.round(c.value * mult * (1 - 0.8 * p.rot));
    const isFresh = p.rot < 0.15;
    const aura = Math.round(c.aura * (isFresh ? (s.event?.id === 'meteor' ? 3 : 1) : 1 - p.rot) * (p.golden ? 3 : 1));
    s.coins += coins; s.aura += aura; s.totals.coins += coins; s.totals.harvested++;
    day({ harvested: 1, coins, aura });
    pop(i, `+${coins.toLocaleString()}`, p.golden ? '#ffd23c' : '#7dffb0');
    if (aura) setTimeout(() => pop(i, `+${aura} aura`, '#d07bff'), 180);
    log(isFresh ? 'fresh' : 'harvest', `${auto ? 'Gnome harvested' : 'Harvested'} ${p.golden ? 'GOLDEN ' : ''}${c.name}${isFresh ? ' (fresh!)' : ''}`, coins, aura);
    gainXp(c.xp);
    progressQuest('harvest', 1, c.id); progressQuest('earn', coins); if (isFresh) progressQuest('fresh', 1);
    const crop = p.crop; s.plots[i] = emptyPlot();
    if (s.up.replant && s.coins >= c.cost) { s.coins -= c.cost; s.plots[i] = { ...emptyPlot(), crop, golden: Math.random() < 0.04 }; }
    return true;
  };

  const tick = (dt: number, quiet = false) => {
    const s = g.current; s.time += dt;
    if (s.event && s.time >= s.event.ends) s.event = null;
    if (!s.event && s.time >= s.nextEvent) {
      const ids = Object.keys(EVENTS) as EventId[]; const id = ids[Math.floor(Math.random() * ids.length)];
      s.event = { id, ends: s.time + EVENTS[id].dur }; s.nextEvent = s.time + 100 + Math.random() * 120;
      if (!quiet) toast(`${EVENTS[id].emoji} ${EVENTS[id].name}: ${EVENTS[id].desc}`);
      log('event', `${EVENTS[id].name} happened`);
    }
    if (s.dome > 0) s.dome = Math.max(0, s.dome - dt); else if (s.domeCd > 0) s.domeCd = Math.max(0, s.domeCd - dt);
    const grow = (1 + 0.15 * s.up.fert) * (s.event?.id === 'rain' ? 2 : 1);
    const rotMul = (s.event?.id === 'invasion' ? 3 : 1) / (1 + 0.15 * s.up.preserve);
    s.plots.forEach((p, i) => {
      if (!p.crop || !inGrid(s, i)) return;
      const c = CROP[p.crop];
      if (p.age < c.grow) { p.age += dt * grow * (p.water > 0 ? 1.5 : 1); if (p.age >= c.grow && !quiet) pop(i, 'Ripe!', '#ffffff'); }
      else if (s.dome <= 0 && p.rot < 1) { p.rot = Math.min(1, p.rot + dt * rotMul / c.rot); if (p.rot >= 1 && !quiet) pop(i, 'BRAINROT!', '#ff6b5e'); }
      if (p.water > 0) p.water -= dt;
    });
    // rotten plants spread rot to ripe neighbours
    s.spreadAcc += dt;
    if (s.spreadAcc >= 3) {
      s.spreadAcc = 0;
      if (s.dome <= 0) s.plots.forEach((p, i) => {
        if (p.rot < 1) return;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const x = (i % N) + dx, y = Math.floor(i / N) + dy; if (x < 0 || y < 0 || x >= N || y >= N) return; const q = s.plots[y * N + x]; if (isRipe(q) && q.rot < 1 && Math.random() < 0.25) q.rot = Math.min(1, q.rot + 0.08); });
      });
    }
    if (s.up.sprinkler) { s.sprAcc += dt; const every = 9 - s.up.sprinkler; if (s.sprAcc >= every) { s.sprAcc = 0; const c = s.plots.map((p, i) => i).filter(i => s.plots[i].crop && inGrid(s, i)); const i = c[Math.floor(Math.random() * c.length)]; if (i !== undefined) waterAt(i, true, quiet); } }
    if (s.up.gnome) { s.gnomeAcc += dt; const every = 14 - 2 * s.up.gnome; if (s.gnomeAcc >= every) { s.gnomeAcc = 0; const ripe = s.plots.map((p, i) => i).filter(i => isRipe(s.plots[i]) && s.plots[i].rot < 1 && inGrid(s, i)).sort((a, b) => s.plots[b].rot - s.plots[a].rot); if (ripe[0] !== undefined) harvestAt(ripe[0], true); } }
  };

  const waterAt = (i: number, auto = false, quiet = false) => {
    const s = g.current; const p = s.plots[i]; if (!p.crop) return false;
    if (isRipe(p)) {
      if (p.rot <= 0) return false;
      const was = p.rot; p.rot = Math.max(0, p.rot - 0.35);
      if (was >= 0.15) { s.totals.rescued++; day({ rescued: 1, crises: was >= 0.6 ? 1 : 0 }); if (!auto) log('rescue', `Braincell juice saved a ${CROP[p.crop].name}${was >= 0.6 ? ' (crisis averted!)' : ''}`); }
    } else { if (p.water > 0 && !auto) return false; p.water = 25; }
    if (!quiet) pop(i, auto ? '💦' : '💧 juiced', '#5ec8ff');
    if (!auto) progressQuest('water', 1);
    return true;
  };

  useEffect(() => {
    // offline progress (capped at 4h)
    const away = Math.min(4 * 3600, (Date.now() - g.current.lastSeen) / 1000);
    if (away > 5) { const before = g.current.totals.coins; for (let t = 0; t < away; t += 1) tick(1, true); const earned = g.current.totals.coins - before; toast(`While you were away (${Math.round(away / 60)} min) your garden kept going${earned ? `: gnomes earned ${earned.toLocaleString()} coins` : '. Check for rot!'}`); }
    let last = performance.now();
    const id = setInterval(() => { const now = performance.now(); tick(Math.min(1, (now - last) / 1000)); last = now; rerender(); }, 200);
    const save = setInterval(() => { g.current.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(g.current)); }, 2000);
    const onHide = () => { g.current.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(g.current)); };
    addEventListener('beforeunload', onHide);
    return () => { clearInterval(id); clearInterval(save); removeEventListener('beforeunload', onHide); onHide(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plant = useCallback((i: number, crop: CropId) => {
    const s = g.current; const c = CROP[crop];
    if (!inGrid(s, i) || s.plots[i].crop) return false;
    if (c.lvl > s.lvl) { toast.error(`${c.name} unlocks at level ${c.lvl}`); return false; }
    if (s.coins < c.cost) { pop(i, 'Too broke', '#ff6b5e'); return false; }
    s.coins -= c.cost; s.plots[i] = { ...emptyPlot(), crop, golden: Math.random() < 0.04 }; day({ planted: 1 });
    pop(i, s.plots[i].golden ? '✨ GOLDEN!' : `-${c.cost}`, s.plots[i].golden ? '#ffd23c' : '#ffb3a8');
    progressQuest('plant', 1); rerender(); return true;
  }, []);
  const act = useCallback((i: number, tool: 'harvest' | 'water' | 'shovel') => {
    const s = g.current; if (!inGrid(s, i)) return;
    if (tool === 'harvest') harvestAt(i);
    else if (tool === 'water') waterAt(i);
    else if (s.plots[i].crop) { const c = CROP[s.plots[i].crop!]; if (s.plots[i].rot >= 1) { s.totals.rotted++; day({ rotted: 1 }); log('compost', `Shoveled a brainrotted ${c.name}`); } s.plots[i] = emptyPlot(); pop(i, 'Dug up', '#c9a67a'); }
    rerender();
  }, []);
  const buy = useCallback((id: UpId) => {
    const s = g.current; const u = UPGRADES.find(x => x.id === id)!; const lvl = s.up[id];
    if (lvl >= u.max) return; const cost = upCost(u, lvl);
    if (u.currency === 'coins' ? s.coins < cost : s.aura < cost) return toast.error(`Need ${cost.toLocaleString()} ${u.currency}`);
    if (u.currency === 'coins') s.coins -= cost; else s.aura -= cost;
    s.up[id]++; toast.success(`${u.name} → level ${s.up[id]}`); rerender();
  }, []);
  const harvestAll = useCallback(() => { const s = g.current; let n = 0; s.plots.forEach((p, i) => { if (isRipe(p) && p.rot < 1 && inGrid(s, i) && harvestAt(i)) n++; }); if (!n) toast('Nothing ripe yet'); rerender(); }, []);
  const dome = useCallback(() => { const s = g.current; if (s.dome > 0 || s.domeCd > 0) return; if (s.aura < 5) return toast.error('Lock-In Dome needs 5 aura'); s.aura -= 5; s.dome = 60; s.domeCd = 180; toast('🔒 Lock-In Dome down: rot frozen for 60s'); rerender(); }, []);
  const reset = useCallback(() => { g.current = fresh(); localStorage.setItem(KEY, JSON.stringify(g.current)); rerender(); }, []);

  return { g: g.current, fx, plant, act, buy, harvestAll, dome, reset };
}
export type Game = ReturnType<typeof useGame>;
