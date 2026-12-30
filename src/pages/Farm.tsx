import { useState } from 'react';
import { Droplets, Hand, Shovel, Sparkles, Lock, ShoppingBag, ScrollText, ZoomIn, ZoomOut, Wheat } from 'lucide-react';
import { CROP, CROPS, EVENTS, UPGRADES, upCost, xpFor, type CropId } from '../game/data';
import { inGrid, isRipe, questText, type Game } from '../game/engine';
import { plantSprite } from '../game/sprites';
import IsoCanvas from '../game/IsoCanvas';

type Tool = 'plant' | 'harvest' | 'water' | 'shovel';
const fmt = (n: number) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.floor(n).toLocaleString());

const icons = new Map<CropId, string>();
function SeedIcon({ id, size = 40 }: { id: CropId; size?: number }) {
  if (!icons.has(id)) icons.set(id, plantSprite(id, 3, 0, false).toDataURL());
  return <img alt="" src={icons.get(id)} width={size} height={size * 1.4} style={{ imageRendering: 'pixelated' }} />;
}

export default function Farm({ game }: { game: Game }) {
  const G = game.g;
  const [tool, setTool] = useState<Tool>('plant');
  const [seed, setSeed] = useState<CropId>('sprout');
  const [hover, setHover] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1.5);
  const [panel, setPanel] = useState<'shop' | 'quests'>('shop');

  const onTile = (i: number) => {
    const p = G.plots[i]; if (!inGrid(G, i)) return;
    if (tool === 'shovel') return game.act(i, 'shovel');
    if (tool === 'water') return game.act(i, 'water');
    if (tool === 'harvest' || isRipe(p)) return game.act(i, 'harvest');
    if (!p.crop) return void game.plant(i, seed);
    game.act(i, 'water');
  };
  const hp = hover !== null ? G.plots[hover] : null;
  const ev = G.event ? EVENTS[G.event.id] : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Chip icon="🪙" label="Coins" value={fmt(G.coins)} cls="text-[#ffd23c]" />
          <Chip icon="✨" label="Aura" value={fmt(G.aura)} cls="text-secondary" />
          <div className="pix-panel min-w-[150px] flex-1 px-3 py-2">
            <div className="flex justify-between text-xs"><span className="font-pixel">LVL {G.lvl}</span><span className="text-muted-foreground">{Math.floor(G.xp)}/{xpFor(G.lvl)} xp</span></div>
            <div className="mt-1 h-3 border-2 border-black bg-black/50"><div className="h-full bg-primary transition-all" style={{ width: `${(G.xp / xpFor(G.lvl)) * 100}%` }} /></div>
          </div>
        </div>
        <div className="pix-panel relative h-[min(68vh,620px)] min-h-[380px] overflow-hidden p-0">
          <IsoCanvas game={game} onTile={onTile} onHover={setHover} zoom={zoom} setZoom={setZoom} />
          {ev && <div className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap border-[3px] border-black bg-background/90 px-3 py-1.5 font-pixel text-sm shadow-[3px_3px_0_#000]">{ev.emoji} {ev.name} · {Math.ceil(G.event!.ends - G.time)}s</div>}
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            <button onClick={() => setZoom(z => Math.min(4, z * 1.2))} className="pix-btn bg-muted p-1.5" aria-label="Zoom in"><ZoomIn size={16} /></button>
            <button onClick={() => setZoom(z => Math.max(.75, z / 1.2))} className="pix-btn bg-muted p-1.5" aria-label="Zoom out"><ZoomOut size={16} /></button>
          </div>
          {hp && hover !== null && inGrid(G, hover) && <div className="pointer-events-none absolute bottom-3 left-3 max-w-[70%] border-[3px] border-black bg-background/90 px-3 py-2 text-xs shadow-[3px_3px_0_#000]">
            {hp.crop ? <>
              <div className="font-pixel text-sm">{hp.golden && '⭐ '}{CROP[hp.crop].name}</div>
              <div className="text-muted-foreground">{isRipe(hp) ? (hp.rot >= 1 ? 'FULL BRAINROT. Harvest to compost (−aura).' : `Ripe · ${Math.round((1 - hp.rot) * 100)}% fresh · click to harvest`) : `Growing ${Math.round((hp.age / CROP[hp.crop].grow) * 100)}%${hp.water > 0 ? ' · watered 💧' : ' · click to water'}`}</div>
            </> : <div className="text-muted-foreground">Empty plot · click to plant {CROP[seed].name} ({CROP[seed].cost}🪙)</div>}
          </div>}
        </div>
        <div className="pix-panel flex flex-wrap items-center gap-2 p-2">
          {([['plant', 'Smart', Hand], ['harvest', 'Harvest', Wheat], ['water', 'Water', Droplets], ['shovel', 'Shovel', Shovel]] as const).map(([id, l, I]) => (
            <button key={id} onClick={() => setTool(id)} className={`pix-btn flex items-center gap-1.5 px-3 py-1.5 text-sm ${tool === id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}><I size={15} />{l}</button>))}
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <button onClick={game.harvestAll} className="pix-btn flex items-center gap-1.5 bg-[#ffd23c] px-3 py-1.5 text-sm text-black"><Sparkles size={15} /> Harvest all</button>
          <button onClick={game.dome} disabled={G.dome > 0 || G.domeCd > 0} className="pix-btn flex items-center gap-1.5 bg-secondary px-3 py-1.5 text-sm text-secondary-foreground disabled:opacity-50"><Lock size={15} />{G.dome > 0 ? `Dome ${Math.ceil(G.dome)}s` : G.domeCd > 0 ? `Cooldown ${Math.ceil(G.domeCd)}s` : 'Lock-In Dome (5✨)'}</button>
        </div>
        <div className="pix-panel p-2">
          <div className="mb-1.5 px-1 font-pixel text-xs text-muted-foreground">SEEDS</div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {CROPS.map(c => { const locked = c.lvl > G.lvl; return (
              <button key={c.id} disabled={locked} onClick={() => { setSeed(c.id); setTool('plant'); }} className={`pix-btn flex w-[92px] shrink-0 flex-col items-center px-1 py-1.5 ${seed === c.id && !locked ? 'bg-primary/25 ring-2 ring-primary' : 'bg-muted'} ${locked ? 'opacity-40' : ''}`}>
                <SeedIcon id={c.id} size={34} />
                <span className="w-full truncate text-[11px] font-semibold">{c.name}</span>
                <span className="text-[10px] text-muted-foreground">{locked ? `🔒 LVL ${c.lvl}` : `${c.cost}🪙 → ${c.value}🪙`}</span>
              </button>); })}
          </div>
        </div>
      </div>

      <aside className="space-y-3">
        <div className="flex gap-2">{([['shop', 'Shop', ShoppingBag], ['quests', 'Quests', ScrollText]] as const).map(([id, l, I]) => <button key={id} onClick={() => setPanel(id)} className={`pix-btn flex flex-1 items-center justify-center gap-1.5 py-2 text-sm ${panel === id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}><I size={15} />{l}</button>)}</div>
        {panel === 'shop' ? <div className="pix-panel space-y-2 p-3">
          {UPGRADES.map(u => { const lvl = G.up[u.id]; const maxed = lvl >= u.max; const cost = upCost(u, lvl); const afford = u.currency === 'coins' ? G.coins >= cost : G.aura >= cost; return (
            <div key={u.id} className="border-2 border-black bg-background/50 p-2.5">
              <div className="flex items-center justify-between gap-2"><span className="font-pixel text-sm">{u.name}</span><span className="text-[11px] text-muted-foreground">Lv {lvl}/{u.max}</span></div>
              <p className="text-[11px] text-muted-foreground">{u.desc}</p>
              <button disabled={maxed || !afford} onClick={() => game.buy(u.id)} className="pix-btn mt-2 w-full bg-primary py-1 text-xs text-primary-foreground disabled:bg-muted disabled:text-muted-foreground">{maxed ? 'MAXED' : `Buy · ${cost.toLocaleString()} ${u.currency === 'coins' ? '🪙' : '✨'}`}</button>
            </div>); })}
        </div> : <div className="pix-panel space-y-2 p-3">
          {G.quests.map(q => (
            <div key={q.id} className="border-2 border-black bg-background/50 p-2.5">
              <div className="text-sm font-semibold">{questText(q)}</div>
              <div className="mt-1.5 h-2.5 border-2 border-black bg-black/50"><div className="h-full bg-secondary" style={{ width: `${Math.min(100, (q.progress / q.target) * 100)}%` }} /></div>
              <div className="mt-1 flex justify-between text-[11px] text-muted-foreground"><span>{Math.min(q.progress, q.target).toLocaleString()}/{q.target.toLocaleString()}</span><span>+{q.reward.coins}🪙 +{q.reward.aura}✨</span></div>
            </div>))}
          <p className="pt-1 text-[11px] text-muted-foreground">Quests refresh as you finish them. Watch for random events like Braincell Rain and Brainrot Invasions.</p>
        </div>}
        <div className="pix-panel p-3 text-xs text-muted-foreground">
          <div className="mb-1 font-pixel text-foreground">HOW TO PLAY</div>
          Plant seeds, let them ripen, then harvest for coins. Ripe plants start rotting: fresh harvests give aura, stinky ones pay less, and full brainrot spreads to neighbours. Water to speed growth or juice a rotting plant back. Drag to pan, scroll to zoom.
        </div>
      </aside>
    </div>
  );
}

function Chip({ icon, label, value, cls }: { icon: string; label: string; value: string; cls: string }) {
  return <div className="pix-panel flex items-center gap-2 px-3 py-1.5"><span className="text-xl">{icon}</span><div><div className="text-[10px] text-muted-foreground">{label}</div><div className={`font-pixel text-lg leading-none ${cls}`}>{value}</div></div></div>;
}
