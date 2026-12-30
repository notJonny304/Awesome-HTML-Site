export type CropId = 'sprout' | 'cactus' | 'berry' | 'shroom' | 'tomato' | 'trap' | 'tulip';
export type Crop = {
  id: CropId; name: string; tier: string; cost: number; grow: number; value: number; aura: number; rot: number; lvl: number; xp: number;
  pal: { a: string; b: string; c: string; fruit: string };
};

// grow / rot are in seconds of game time
export const CROPS: Crop[] = [
  { id: 'sprout', name: 'Glow Sprout', tier: 'Light Work', cost: 5, grow: 15, value: 12, aura: 1, rot: 120, lvl: 1, xp: 2, pal: { a: '#3fe08a', b: '#1f9e5c', c: '#0d5a35', fruit: '#b8ffd9' } },
  { id: 'cactus', name: 'Sweaty Cactus', tier: 'Mildly Cursed', cost: 22, grow: 40, value: 60, aura: 2, rot: 200, lvl: 2, xp: 5, pal: { a: '#9be15d', b: '#5aa832', c: '#2e6b1a', fruit: '#ff7bb5' } },
  { id: 'berry', name: 'Aura Berry', tier: 'Lowkey Cooking', cost: 60, grow: 70, value: 170, aura: 4, rot: 160, lvl: 3, xp: 9, pal: { a: '#4ec27a', b: '#2a8a52', c: '#155232', fruit: '#5ec8ff' } },
  { id: 'shroom', name: 'Jitter Shroom', tier: '6-7 Energy', cost: 140, grow: 110, value: 420, aura: 7, rot: 120, lvl: 5, xp: 16, pal: { a: '#d07bff', b: '#9142c9', c: '#4f1c7a', fruit: '#ffffff' } },
  { id: 'tomato', name: 'Golden Tomato', tier: 'Main Character', cost: 380, grow: 160, value: 1150, aura: 11, rot: 140, lvl: 7, xp: 28, pal: { a: '#58c95a', b: '#2f8a33', c: '#17501b', fruit: '#ffc93c' } },
  { id: 'trap', name: 'Bombardiro Trap', tier: 'Final Boss', cost: 900, grow: 230, value: 3000, aura: 18, rot: 90, lvl: 9, xp: 45, pal: { a: '#ff6b5e', b: '#c23a33', c: '#6e1715', fruit: '#ffe3a3' } },
  { id: 'tulip', name: 'Tralalero Tulip', tier: 'Mythic Rizz', cost: 2600, grow: 320, value: 9500, aura: 30, rot: 110, lvl: 12, xp: 80, pal: { a: '#ff9de2', b: '#e255b5', c: '#7d1f63', fruit: '#7ffff4' } },
];
export const CROP = Object.fromEntries(CROPS.map(c => [c.id, c])) as Record<CropId, Crop>;

export type UpId = 'land' | 'fert' | 'market' | 'preserve' | 'gnome' | 'replant' | 'sprinkler';
export type Upgrade = { id: UpId; name: string; desc: string; max: number; base: number; mult: number; currency: 'coins' | 'aura' };
export const UPGRADES: Upgrade[] = [
  { id: 'land', name: 'Land Expansion', desc: 'Unlock a bigger plot', max: 6, base: 80, mult: 3.2, currency: 'coins' },
  { id: 'fert', name: 'Fertilizer', desc: '+15% growth speed per level', max: 10, base: 60, mult: 1.9, currency: 'coins' },
  { id: 'market', name: 'Market Hustle', desc: '+20% sell price per level', max: 10, base: 100, mult: 2.0, currency: 'coins' },
  { id: 'preserve', name: 'Anti-Rot Spray', desc: 'Plants rot 15% slower per level', max: 8, base: 90, mult: 2.1, currency: 'coins' },
  { id: 'sprinkler', name: 'Sprinklers', desc: 'Auto-water a random plot every few seconds', max: 6, base: 15, mult: 2.2, currency: 'aura' },
  { id: 'gnome', name: 'Gnome Workers', desc: 'Gnomes auto-harvest ripe plants', max: 6, base: 25, mult: 2.3, currency: 'aura' },
  { id: 'replant', name: 'Auto-Replant', desc: 'Harvested plots replant the same seed (if you can afford it)', max: 1, base: 60, mult: 1, currency: 'aura' },
];
export const upCost = (u: Upgrade, lvl: number) => Math.round(u.base * Math.pow(u.mult, lvl));
export const gridSize = (landLvl: number) => 4 + landLvl; // 4x4 … 10x10

export const xpFor = (lvl: number) => Math.round(20 * Math.pow(lvl, 1.6));

export type EventId = 'rain' | 'golden' | 'invasion' | 'meteor';
export const EVENTS: Record<EventId, { name: string; desc: string; dur: number; emoji: string }> = {
  rain: { name: 'Braincell Rain', desc: 'Everything grows 2× faster', dur: 45, emoji: '🌧️' },
  golden: { name: 'Golden Hour', desc: 'Harvests sell for 2×', dur: 40, emoji: '🌅' },
  invasion: { name: 'Brainrot Invasion', desc: 'Ripe plants rot 3× faster — harvest or dome up!', dur: 35, emoji: '🧟' },
  meteor: { name: 'Aura Meteor', desc: 'Fresh harvests give 3× aura', dur: 40, emoji: '☄️' },
};

export type QuestKind = 'harvest' | 'earn' | 'fresh' | 'water' | 'plant';
export type Quest = { id: string; kind: QuestKind; crop?: CropId; target: number; progress: number; reward: { coins: number; aura: number; xp: number } };
