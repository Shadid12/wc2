// All balance numbers live here. Costs are [ore, timber, aether].
const TILE = 32;
const TERR = { GRASS: 0, DIRT: 1, WATER: 2, ROCK: 3, TREE: 4 };
const TEAM_COLORS = [['#2f8fd0', '#174a78'], ['#d8432e', '#7c1f16'], ['#e2a51f', '#80560b'], ['#9b55c9', '#4f2870']];

const U = {}, B = {}, UP = {}, SP = {};
const FACTIONS = {
  wick: {
    name: 'Wicker Concord', worker: 'tinker', caster: 'weaver',
    blurb: 'Marshfolk and their living Wicker Kin. Heavy armor, long-range engines and healers. Keep Harvesters on site until construction is complete.',
    units: ['tinker', 'warrior', 'swordsman', 'crossbowman', 'hound', 'knight', 'thumper', 'weaver', 'kite', 'giant'],
  },
  gloam: {
    name: 'Gloamroot', worker: 'grubber', caster: 'seer', grows: true,
    blurb: 'Bark, spore and moth. Tougher hides, harder hits, poison and frenzy. Structures are planted, then grow alone, or faster with workers tending them.',
    units: ['grubber', 'barkhide', 'quillback', 'puffling', 'strider', 'bilecap', 'seer', 'moth', 'elder'],
  },
};
const unit = (id, f, o) => U[id] = Object.assign({ id, f, ar: 0, rng: 1.5, sight: 7, sup: 1, cd: 1.2, splash: 0, req: {} }, o);

// Seconds one blow takes, landing halfway through. Heavy units may set their own `swing`.
const swingOf = d => d.swing || Math.min(.62, d.cd * .8);

// ---- Wicker Concord
unit('tinker', 'wick', { name: 'Harvester', cls: 'worker', tools: true, hp: 40, dmg: 4, spd: 2.7, cost: [50, 0, 0], time: 12, from: 'hall', key: 'T', desc: 'Wicker-clad worker who gathers resources, builds and repairs. Male and female Harvesters train in turn.' });
unit('warrior', 'wick', { name: 'Warrior', cls: 'melee', moves: 4, hp: 70, ar: 3, dmg: 10, cd: 1.15, spd: 2.5, cost: [75, 0, 0], time: 15, from: 'barracks', key: 'R', desc: 'Armored axe fighter. Holds the front line with a shield lit from the family lamp.' });
unit('swordsman', 'wick', { name: 'Swordsman', cls: 'melee', moves: 5, hp: 115, ar: 5, dmg: 17, cd: 1.1, spd: 2.5, cost: [115, 30, 0], sup: 2, time: 19, from: 'barracks', key: 'S', req: { up: 'armor' }, desc: 'Gilded heavy infantry in a plumed morion and Hussar pelisse. High armor and lethal saber combos.' });
unit('crossbowman', 'wick', { name: 'Crossbowman', cls: 'ranged', moves: 3, hp: 45, dmg: 9, cd: 1.35, rng: 5, sight: 8, aa: true, proj: 'bolt', spd: 2.5, cost: [65, 35, 0], time: 17, from: 'barracks', key: 'B', req: { b: ['mill'] }, desc: 'Marsh hunter in a straw hat and reed cuirass. Years of keeping herons off the eel ponds pay off against flyers.' });
unit('hound', 'wick', { name: 'Clockhound', cls: 'scout', hp: 50, ar: 1, dmg: 6, cd: .8, spd: 4.6, sight: 10, cost: [55, 15, 0], time: 11, from: 'barracks', key: 'C', desc: 'Fast wind-up scout. Bred by the village locksmith to chase poachers. Runs down workers.' });
unit('knight', 'wick', { name: 'Mounted Knight', cls: 'cav', moves: 3, hp: 125, ar: 4, dmg: 15, cd: 1.2, spd: 3.9, cost: [120, 60, 0], sup: 2, time: 24, from: 'stable', key: 'R', bonus: 'ranged', desc: 'Heavy cavalry in gilded plate on a barded warhorse. +6 damage to ranged units, casters and engines.' });
unit('thumper', 'wick', { name: 'Thumper', cls: 'siege', moves: 1, hp: 85, dmg: 42, cd: 3.4, rng: 9, minr: 2.5, sight: 9, splash: 1.3, proj: 'shell', spd: 1.7, cost: [130, 90, 30], sup: 3, time: 32, from: 'barracks', key: 'H', req: { tier: 2, b: ['smithy'] }, desc: 'Two gunners haul a wicker-bound siege mortar. Its shells deal splash damage beyond tower range. Cannot fire up close or at flyers.' });
unit('weaver', 'wick', { name: 'Mage Basket Maker', cls: 'caster', moves: 3, hp: 60, dmg: 13, cd: 1.8, swing: .8, rng: 4.5, sight: 8, aa: true, proj: 'thorn', mana: 100, aura: { r: 4.5, hps: 1.5 }, spd: 2.3, cost: [90, 0, 45], sup: 2, time: 26, from: 'sanctum', key: 'B', spells: ['aegis', 'flare'], desc: 'Dwarven weaver with a cane of living willow. Slowly heals every wounded ally around him, all the time, and hurls balls of burning thorn at ground and air.' });
unit('kite', 'wick', { name: 'Storm Kite', cls: 'air', moves: 1, hp: 110, ar: 2, dmg: 16, cd: 1.5, rng: 3.5, sight: 10, air: true, aa: true, proj: 'arc', spd: 4.4, cost: [130, 60, 50], sup: 3, time: 30, from: 'aviary', key: 'K', desc: 'A wind core lifts this wicker scout over terrain and charges its reed darts with lightning. Attacks ground and air.' });
unit('giant', 'wick', { name: 'Wicker Giant', cls: 'heavy', moves: 3, hp: 370, ar: 7, dmg: 36, cd: 2.2, swing: 1.1, spd: 1.6, splash: .9, cost: [230, 90, 90], sup: 5, time: 45, from: 'barracks', key: 'G', req: { tier: 3, b: ['smithy'] }, desc: 'Colossal effigy of willow and iron-banded timber, driven by the hearth in its chest. Very slow and very tough. Its burning siege mallet strikes everyone around the target.' });
// ---- Gloamroot
unit('grubber', 'gloam', { name: 'Grubber', cls: 'worker', hp: 45, dmg: 4, spd: 2.7, cost: [50, 0, 0], time: 12, from: 'hall', key: 'G', desc: 'Gathers, plants structures and mends them.' });
unit('barkhide', 'gloam', { name: 'Barkhide', cls: 'melee', moves: 4, hp: 92, ar: 1, dmg: 11, cd: 1.15, spd: 2.5, cost: [75, 0, 0], time: 15, from: 'barracks', key: 'B', desc: 'Hunched brawler in living bark plate. Swings a bog-root club studded with bone and gores with its antlers.' });
unit('quillback', 'gloam', { name: 'Quillback', cls: 'ranged', moves: 4, hp: 62, dmg: 10, cd: 1.35, rng: 4.5, sight: 8, aa: true, proj: 'quill', spd: 2.5, cost: [65, 35, 0], time: 17, from: 'barracks', key: 'Q', req: { b: ['mill'] }, desc: 'Hedgehog hunter who hurls crystal-tipped darts, plucks fresh quills off its own back and whirls to loose a spray of them. Can hit flyers.' });
unit('puffling', 'gloam', { name: 'Puffling', cls: 'bomb', hp: 35, dmg: 75, cd: 1, rng: 1.5, splash: 1.8, spd: 3.7, cost: [45, 30, 0], time: 12, from: 'barracks', key: 'P', req: { b: ['smithy'] }, desc: 'Runs in and bursts. Triple damage to structures.' });
unit('strider', 'gloam', { name: 'Bogstrider', cls: 'cav', moves: 3, hp: 155, ar: 2, dmg: 16, cd: 1.2, spd: 4, cost: [120, 60, 0], sup: 2, time: 24, from: 'stable', key: 'R', bonus: 'ranged', desc: 'Fen raider on a giant mantis, armed with a glowing spore lance. Leaps at its prey scythes first. +6 damage to ranged units, casters and engines.' });
unit('bilecap', 'gloam', { name: 'Bilecap', cls: 'siege', hp: 105, dmg: 36, cd: 3.4, rng: 8.5, minr: 2.5, sight: 9, splash: 1.6, poison: 12, proj: 'bile', spd: 1.7, cost: [130, 90, 30], sup: 3, time: 32, from: 'barracks', key: 'C', req: { tier: 2, b: ['smithy'] }, desc: 'Lobs acid in a wide splash that keeps burning. Cannot fire up close or at flyers.' });
unit('seer', 'gloam', { name: 'Mire Seer', cls: 'caster', hp: 55, dmg: 7, cd: 1.6, rng: 4.5, sight: 8, aa: true, proj: 'spore', mana: 100, spd: 2.4, cost: [90, 0, 45], sup: 2, time: 26, from: 'sanctum', key: 'M', spells: ['frenzy', 'rot', 'raise'], desc: 'War caster. Frenzies fighting allies on its own.' });
unit('moth', 'gloam', { name: 'Duskmoth', cls: 'air', moves: 3, hp: 125, ar: 1, dmg: 17, cd: 1.5, swing: .8, rng: 3, sight: 10, air: true, aa: true, proj: 'dust', spd: 4.6, cost: [130, 60, 50], sup: 3, time: 30, from: 'aviary', key: 'M', desc: 'Moth witch on owl-eyed wings. Shakes caustic dust from a mushroom staff and lantern onto ground and air. Ignores terrain.' });
unit('elder', 'gloam', { name: 'Elderstump', cls: 'heavy', moves: 3, hp: 420, ar: 5, dmg: 32, cd: 1.9, spd: 1.8, splash: .9, regen: 3, cost: [230, 90, 90], sup: 5, time: 45, from: 'barracks', key: 'E', req: { tier: 3, b: ['smithy'] }, desc: 'Ancient tree with a glowing spore crown. Its great root claws strike foes around the target. Regrows 3 health a second.' });
unit('thrall', 'gloam', { name: 'Sporethrall', cls: 'melee', hp: 40, dmg: 7, cd: 1, spd: 2.8, cost: [0, 0, 0], sup: 0, time: 0, life: 35, desc: 'Short-lived servant raised by a Mire Seer.' });

const bld = (id, o) => B[id] = Object.assign({ id, ar: 5, sight: 6, sup: 0, req: {} }, o);
bld('hall', { key: 'H', size: 4, hp: 1100, cost: [350, 200, 0], time: 70, sup: 10, sight: 10, rng: 6, dmg: 10, cd: 1.3, aa: true, proj: 'bolt', drop: 'all', names: { wick: ['Lamphouse', 'Beacon Hall', 'Grand Pharos'], gloam: ['Root Hollow', 'Elder Hollow', 'Worldroot'] }, desc: 'Trains workers, stores every resource and shoots nearby enemies, ground and air. Upgrade it to unlock higher tiers.', tiers: [null, { cost: [260, 120, 0], time: 50, hp: 1500 }, { cost: [380, 200, 80], time: 70, hp: 2000 }] });
bld('farm', { key: 'F', size: 2, hp: 280, cost: [60, 30, 0], time: 18, sup: 8, names: { wick: ['Granary', 'Market Granary'], gloam: 'Cap Garden' }, desc: 'Feeds 8 more supply.', wdesc: 'Feeds 8 more supply. Can be upgraded to sell spare grain for ore.',
  // Concord only: yields `ore` every `every` seconds once upgraded
  tiers: [null, { f: 'wick', cost: [60, 40, 0], time: 20, hp: 360, ore: 5, every: 20 }] });
const tierUp = (b, f) => { const t = b.d.tiers && b.d.tiers[b.tier]; return t && (!t.f || t.f === f) ? t : null; };
const bldIncome = (b, p) => {
  const t = b.tier > 1 && b.d.tiers && b.d.tiers[b.tier - 1];
  if (t && t.ore) return { r: 0, n: t.ore, every: t.every };
  const inc = b.d.income;
  if (inc && (!inc.f || inc.f === p.f)) return { r: inc.r, n: inc.n, every: inc.up && p.up[inc.up] ? inc.upEvery : inc.every };
  return null;
};
bld('barracks', { key: 'B', size: 3, hp: 700, cost: [140, 80, 0], time: 36, names: { wick: 'Barracks', gloam: 'Thorn Den' }, desc: 'Trains ground troops and siege engines.' });
bld('mill', { key: 'M', size: 3, hp: 520, cost: [100, 60, 0], time: 26, drop: 'timber', names: { wick: 'Sawmill', gloam: 'Timber Maw' }, desc: 'Timber drop-off. Unlocks ranged troops and towers.',
  gdesc: 'Timber drop-off. Automatically generates 10 timber every 22 seconds. Unlocks ranged troops and towers.',
  income: { f: 'gloam', r: 1, n: 10, every: 22, up: 'maw', upEvery: 14 } });
bld('smithy', { key: 'K', size: 3, hp: 620, cost: [130, 90, 0], time: 32, names: { wick: 'Foundry', gloam: 'Amber Kiln' }, desc: 'Researches weapons and armor.' });
bld('tower', { key: 'T', size: 2, hp: 380, cost: [90, 60, 0], time: 26, sight: 10, rng: 7, dmg: 13, cd: 1.1, aa: true, proj: 'bolt', req: { b: ['mill'] }, names: { wick: ['Bolt Tower', 'Watchtower'], gloam: 'Spit Spire' }, desc: 'Shoots ground and air. Sees far.',
  wdesc: 'Shoots ground and air. Upgrade to a fortified Watchtower that fires two arrows per volley.',
  tiers: [null, { f: 'wick', cost: [160, 110, 0], time: 35, hp: 950, dmg: 18, volley: 2 }] });
bld('siphon', { key: 'X', size: 3, hp: 480, cost: [90, 60, 0], time: 24, node: 2, names: { wick: 'Aether Pump', gloam: 'Aether Gill' }, desc: 'Must sit on an aether vent. Send workers in to draw aether.' });
bld('stable', { key: 'R', size: 3, hp: 600, cost: [150, 110, 0], time: 34, req: { tier: 2 }, names: { wick: 'Knight Stables', gloam: 'Strider Pool' }, desc: 'Trains cavalry.' });
bld('sanctum', { key: 'C', size: 3, hp: 560, cost: [160, 100, 40], time: 36, req: { tier: 2 }, names: { wick: 'Lens Chapel', gloam: 'Mire Shrine' }, desc: 'Trains casters and researches their spells.' });
bld('aviary', { key: 'V', size: 3, hp: 560, cost: [170, 120, 60], time: 38, req: { tier: 3 }, names: { wick: 'Kite Loft', gloam: 'Moth Cocoon' }, desc: 'Trains flyers.' });
bld('mine', { size: 3, hp: 1, neutral: true, node: 0, names: 'Ore Seam', desc: 'Send workers here to dig ore.' });
bld('vent', { size: 3, hp: 1, neutral: true, names: 'Aether Vent', desc: 'Build an aether structure on top to draw from it.' });
const BUILD_MENU = ['hall', 'farm', 'barracks', 'mill', 'smithy', 'tower', 'siphon', 'stable', 'sanctum', 'aviary'];

const up = (id, o) => UP[id] = Object.assign({ id, max: 1 }, o);
up('melee', { at: 'smithy', key: 'E', max: 2, name: 'Edge and weight', desc: '+2 damage to melee troops, cavalry and heavies per level.', cost: [[110, 50, 0], [180, 100, 30]], time: 40 });
up('armor', { at: 'smithy', key: 'R', max: 2, name: 'Plate and bark', desc: '+1 armor to all troops per level.', wdesc: '+1 armor to all troops per level. Unlocks Swordsmen at the Barracks.', cost: [[120, 60, 0], [190, 120, 30]], time: 45 });
up('ranged', { at: 'mill', key: 'R', max: 2, name: 'Keen points', desc: '+2 damage to ranged troops, flyers, towers and town halls per level.', cost: [[100, 80, 0], [170, 140, 30]], time: 40 });
up('range', { at: 'mill', key: 'L', f: 'wick', name: 'Long lenses', desc: 'Crossbowmen, Bolt Towers and town halls gain +1 range.', cost: [[140, 120, 20]], time: 45, req: { tier: 2 } });
up('regen', { at: 'mill', key: 'H', f: 'gloam', name: 'Heartwood', desc: 'All Gloamroot troops slowly regrow health.', cost: [[140, 120, 20]], time: 45, req: { tier: 2 } });
up('maw', { at: 'mill', key: 'M', f: 'gloam', name: 'Ravenous Maw', desc: 'Timber Maws generate 10 timber every 14 seconds instead of every 22.', cost: [[80, 50, 0]], time: 25 });
up('aegis', { at: 'sanctum', key: 'E', f: 'wick', name: 'Study Aegis', desc: 'Mage Basket Makers learn Aegis.', cost: [[100, 0, 40]], time: 35 });
up('flare', { at: 'sanctum', key: 'T', f: 'wick', name: 'Study Sunflare', desc: 'Mage Basket Makers learn Sunflare.', cost: [[130, 0, 70]], time: 45, req: { tier: 3 } });
up('rot', { at: 'sanctum', key: 'E', f: 'gloam', name: 'Study Rot Cloud', desc: 'Mire Seers learn Rot Cloud.', cost: [[100, 0, 40]], time: 35 });
up('raise', { at: 'sanctum', key: 'T', f: 'gloam', name: 'Study Raise Thralls', desc: 'Mire Seers learn Raise Thralls.', cost: [[130, 0, 70]], time: 45, req: { tier: 3 } });

SP.aegis = { id: 'aegis', name: 'Aegis', key: 'E', mana: 30, rng: 5.5, tgt: 'ally', need: 'aegis', desc: 'A shield that soaks 50 damage for 14 seconds.' };
SP.flare = { id: 'flare', name: 'Sunflare', key: 'T', mana: 60, rng: 7, tgt: 'area', r: 2.4, need: 'flare', desc: 'Burst of light: 45 damage to enemies in the area.' };
SP.frenzy = { id: 'frenzy', name: 'Frenzy', key: 'Q', mana: 20, rng: 5, tgt: 'ally', auto: true, desc: '+50% attack speed for 10 seconds. Cast automatically on fighting allies.' };
SP.rot = { id: 'rot', name: 'Rot Cloud', key: 'E', mana: 45, rng: 7, tgt: 'area', r: 2.4, need: 'rot', desc: 'Lingering cloud: 9 damage a second for 6 seconds.' };
SP.raise = { id: 'raise', name: 'Raise Thralls', key: 'T', mana: 55, rng: 4, tgt: 'area', r: 1, need: 'raise', desc: 'Raises two Sporethralls for 35 seconds.' };

// Construction crews: the first worker builds at full speed, each extra one adds this much
const CREW = { extra: .6, max: 5 };
const crewRate = (n, grows) => { n = Math.min(n, CREW.max); return grows ? .87 + CREW.extra * n : n ? 1 + CREW.extra * (n - 1) : 0; };
const RES = ['ore', 'timber', 'aether'], RES_NAME = ['Ore', 'Timber', 'Aether'];
const DIFF = {
  easy: { name: 'Gentle', think: 2.2, workers: 11, wave: 7, grow: 4, first: 420, regroup: 65, homeFraction: .15, income: 1, up: false },
  normal: { name: 'Steady', think: 1, workers: 18, wave: 11, grow: 7, first: 270, regroup: 50, homeFraction: 0, income: 1, up: true },
  hard: { name: 'Ruthless', think: .5, workers: 25, wave: 14, grow: 9, first: 210, regroup: 50, homeFraction: 0, income: 1.25, up: true },
};
const bname = (type, f, tier = 1) => { const n = B[type].names; if (typeof n === 'string') return n; const v = n[f]; return Array.isArray(v) ? v[tier - 1] : v; };
