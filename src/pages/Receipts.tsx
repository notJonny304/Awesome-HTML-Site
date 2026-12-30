import { useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@project/components/ui/alert-dialog';
import { dayKey, type Game, type ReceiptKind } from '../game/engine';

const KINDS: Record<ReceiptKind, { label: string; icon: string }> = { harvest: { label: 'Harvest', icon: '🌾' }, fresh: { label: 'Fresh harvest', icon: '✨' }, compost: { label: 'Rot', icon: '🧟' }, rescue: { label: 'Rescue', icon: '💧' }, quest: { label: 'Quest', icon: '📜' }, event: { label: 'Event', icon: '🌩️' }, level: { label: 'Level up', icon: '⭐' } };

export default function Receipts({ game }: { game: Game }) {
  const G = game.g;
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<ReceiptKind | 'all'>('all');
  const [n, setN] = useState(15);
  const [confirm, setConfirm] = useState(false);
  const d = G.days[dayKey()] ?? { harvested: 0, rescued: 0, crises: 0, coins: 0, aura: 0, rotted: 0, planted: 0 };
  const week = Array.from({ length: 7 }, (_, i) => { const k = dayKey(Date.now() - (6 - i) * 864e5); return { k, c: G.days[k]?.coins ?? 0 }; });
  const max = Math.max(1, ...week.map(w => w.c));
  const list = G.receipts.filter(r => (kind === 'all' || r.kind === kind) && r.text.toLowerCase().includes(q.toLowerCase()));
  const stats: [string, string][] = [['Harvested', String(d.harvested)], ['Rescued', String(d.rescued)], ['Crises averted', String(d.crises)], ['Coins earned', d.coins.toLocaleString()], ['Net aura', `+${d.aura}`], ['Lost to brainrot', String(d.rotted)]];

  return (
    <div className="space-y-5">
      <div><h1 className="font-pixel text-4xl sm:text-5xl">Receipts & Aura</h1><p className="mt-1 text-muted-foreground">Your farm ledger for {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}.</p></div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">{stats.map(([l, v]) => (
        <div key={l} className="border-[3px] border-black bg-[#f3ead3] p-3 text-[#2a2218] shadow-[4px_4px_0_#000]" style={{ backgroundImage: 'repeating-linear-gradient(transparent 0 22px,#c9b89366 22px 23px)' }}>
          <div className="font-pixel text-2xl">{v}</div><div className="text-xs font-medium opacity-70">{l}</div></div>))}</div>
      <div className="grid gap-4 md:grid-cols-[1fr_260px]">
        <div className="pix-panel p-4"><div className="font-pixel">COINS THIS WEEK</div>
          <div className="mt-4 flex h-40 items-end gap-2">{week.map(w => (
            <div key={w.k} className="flex flex-1 flex-col items-center gap-1"><span className="text-[10px] text-muted-foreground">{w.c > 999 ? (w.c / 1000).toFixed(1) + 'k' : w.c}</span>
              <div className="w-full border-[3px] border-black bg-[#ffd23c]" style={{ height: `${(w.c / max) * 100}%`, minHeight: 6 }} />
              <span className="text-[10px] text-muted-foreground">{new Date(w.k + 'T12:00').toLocaleDateString(undefined, { weekday: 'short' })}</span></div>))}</div></div>
        <div className="pix-panel space-y-2 p-4 text-sm"><div className="font-pixel">ALL TIME</div>
          <Row l="Level" v={G.lvl} /><Row l="Coins earned" v={G.totals.coins.toLocaleString()} /><Row l="Plants harvested" v={G.totals.harvested} /><Row l="Plants rescued" v={G.totals.rescued} /><Row l="Lost to brainrot" v={G.totals.rotted} />
          <button onClick={() => setConfirm(true)} className="pix-btn mt-2 w-full bg-muted py-1.5 text-xs text-destructive">Reset farm</button></div>
      </div>
      <div className="pix-panel p-4">
        <div className="flex flex-wrap items-center gap-2"><div className="mr-auto font-pixel">LEDGER</div>
          <input value={q} onChange={e => { setQ(e.target.value); setN(15); }} placeholder="Search…" aria-label="Search receipts" className="h-9 w-full border-2 border-black bg-background px-3 text-sm outline-none focus:border-primary sm:w-44" />
          <select value={kind} onChange={e => { setKind(e.target.value as ReceiptKind | 'all'); setN(15); }} className="h-9 border-2 border-black bg-background px-2 text-sm" aria-label="Filter type"><option value="all">All types</option>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
        {list.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">No receipts yet. Go harvest something!</p> : (
          <ul className="mt-3 divide-y divide-border">{list.slice(0, n).map(r => (
            <li key={r.id} className="flex items-center gap-3 py-2"><span className="text-lg">{KINDS[r.kind].icon}</span>
              <div className="min-w-0 flex-1"><div className="truncate text-sm">{r.text}</div><div className="text-[11px] text-muted-foreground">{KINDS[r.kind].label} · {new Date(r.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</div></div>
              <div className="shrink-0 text-right text-xs">{r.coins ? <div className="text-[#ffd23c]">+{r.coins.toLocaleString()}🪙</div> : null}{r.aura ? <div className={r.aura > 0 ? 'text-secondary' : 'text-destructive'}>{r.aura > 0 ? '+' : ''}{r.aura}✨</div> : null}</div></li>))}</ul>)}
        {n < list.length && <button onClick={() => setN(x => x + 15)} className="pix-btn mx-auto mt-3 block bg-muted px-4 py-1.5 text-sm">Load more</button>}
      </div>
      <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Reset your whole farm?</AlertDialogTitle><AlertDialogDescription>Coins, aura, upgrades, plants and receipts saved in this browser will be wiped.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Keep farming</AlertDialogCancel><AlertDialogAction onClick={game.reset}>Reset</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </div>
  );
}

function Row({ l, v }: { l: string; v: string | number }) { return <div className="flex justify-between"><span className="text-muted-foreground">{l}</span><span className="font-semibold">{v}</span></div>; }
