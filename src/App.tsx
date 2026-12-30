import { useEffect, useState } from 'react';
import { Toaster } from '@project/components/ui/sonner';
import { Sprout, ScrollText } from 'lucide-react';
import { useGame } from './game/engine';
import Farm from './pages/Farm';
import Receipts from './pages/Receipts';

const LIFEPATCH_URL = 'https://lifepatch.zite.so';

export default function App() {
  const game = useGame();
  const [tab, setTab] = useState<'farm' | 'receipts'>('farm');
  useEffect(() => { document.documentElement.classList.add('dark'); document.title = 'Rotagotchi · Brainrot Garden Tycoon'; }, []);
  return (
    <div className="min-h-screen bg-background text-foreground" style={{ backgroundImage: 'radial-gradient(70% 50% at 20% 0%, hsl(148 90% 50% / .12), transparent 60%), radial-gradient(60% 50% at 90% 10%, hsl(285 80% 60% / .1), transparent 60%)' }}>
      <header className="sticky top-0 z-40 border-b-[3px] border-black bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2"><span className="pix-btn grid h-10 w-10 place-items-center bg-primary text-xl">🌱</span>
            <div><div className="font-pixel text-2xl leading-none">Rota<span className="text-primary">gotchi</span></div><div className="text-[11px] text-muted-foreground">Brainrot Garden Tycoon</div></div></div>
          <nav className="flex gap-1.5">{([['farm', 'Workspace', Sprout], ['receipts', 'Receipts & Aura', ScrollText]] as const).map(([id, l, I]) => (
            <button key={id} onClick={() => setTab(id)} className={`pix-btn flex items-center gap-1.5 px-3 py-1.5 text-sm ${tab === id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}><I size={15} />{l}</button>))}</nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6">{tab === 'farm' ? <Farm game={game} /> : <Receipts game={game} />}</main>
      <footer className="border-t-[3px] border-black py-6 text-center text-sm text-muted-foreground">Created by <a href={LIFEPATCH_URL} className="font-semibold text-foreground underline-offset-4 hover:underline">LifePatch</a> · Your farm saves in this browser and keeps growing while you're away.</footer>
      <Toaster theme="dark" position="bottom-right" />
    </div>
  );
}
