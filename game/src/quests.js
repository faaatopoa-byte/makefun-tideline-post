// The campaign: twelve chained courier jobs that tour the whole island —
// parcels, passengers, collections, a photo run, a checkpoint race, a broken
// lighthouse. Each job names its giver, its target and its reward, and the
// tracker + dashed route always point at the current objective.
import { TOWNS, LANDMARKS } from './world-data.js';

const town = (id) => TOWNS.find((t) => t.id === id);
const mark = (id) => LANDMARKS.find((l) => l.id === id);

// kind: deliver | collect | photo | race | repair | passenger
export const CAMPAIGN = [
  { title: 'First Post', kind: 'deliver', giver: 'Sari', from: town('port'), to: town('rice'),
    brief: 'Take the seed parcel to Sawah Kencana before the terraces dry out.', item: 'Seed parcel', coins: 40, xp: 30 },
  { title: 'Rice for the Road', kind: 'deliver', giver: 'Bimo', from: town('rice'), to: town('forest'),
    brief: 'Rimba Tua ordered two sacks of Kencana rice. Mind the swamp road.', item: 'Rice sacks', coins: 55, xp: 40 },
  { title: 'Herbs of Rimba', kind: 'collect', giver: 'Dewi', from: town('forest'), to: mark('temple'),
    brief: 'Gather 5 tide-herbs around the Temple of Tides for the healers.', item: 'Tide-herb', need: 5, coins: 70, xp: 55 },
  { title: 'The Falls Photograph', kind: 'photo', giver: 'Maya', from: town('forest'), to: mark('falls'),
    brief: 'The gazette wants Seribu Falls at its best. Stand in the ring and press E.', item: 'Photo plate', coins: 80, xp: 60 },
  { title: 'Passenger to the Ash', kind: 'passenger', giver: 'Agus', from: town('forest'), to: town('volcano'),
    brief: 'Agus must reach Bara Kawah. Pick him up and drive — he hates walking.', item: 'Agus', coins: 110, xp: 80 },
  { title: 'Ember Glass', kind: 'collect', giver: 'Rudi', from: town('volcano'), to: mark('volcano'),
    brief: 'Collect 4 ember-glass shards on the slopes of Mount Bara.', item: 'Ember glass', need: 4, coins: 120, xp: 90 },
  { title: 'Southbound Glass', kind: 'deliver', giver: 'Rudi', from: town('volcano'), to: town('desert'),
    brief: 'Pasir Sembilan’s glassblower is waiting. Keep the shards unbroken.', item: 'Ember glass crate', coins: 110, xp: 85 },
  { title: 'Clocktower Race', kind: 'race', giver: 'Tari', from: town('desert'), to: town('port'),
    brief: 'Beat the mail bell: hit every checkpoint ring back to Port Luma.', item: 'Race flag', coins: 180, xp: 140 },
  { title: 'Dark Lighthouse', kind: 'repair', giver: 'Eko', from: town('port'), to: mark('lighthouse'),
    brief: 'The Luma light is out and ships are due. Carry the lamp oil up and relight it.', item: 'Lamp oil', coins: 150, xp: 120 },
  { title: 'Snow Post', kind: 'deliver', giver: 'Laras', from: town('port'), to: town('snow'),
    brief: 'Letters for Salju Abadi, the farthest post on Selaras. Wrap up warm.', item: 'Snow letters', coins: 220, xp: 170 },
  { title: 'The First Courier', kind: 'photo', giver: 'Intan', from: town('snow'), to: mark('statue'),
    brief: 'Photograph the First Courier statue for the island almanac.', item: 'Photo plate', coins: 160, xp: 130 },
  { title: 'Harbour Festival', kind: 'deliver', giver: 'Intan', from: town('rice'), to: mark('harbour'),
    brief: 'Final run: festival bunting to the Grand Harbour before the fireworks.', item: 'Festival bunting', coins: 300, xp: 240 },
];

// Checkpoint rings for the race job, laid along the southern road.
export const RACE_RINGS = [[3900, 3680], [3200, 3450], [2500, 3320], [1800, 3520], [1250, 3620]];

// Scatter collectibles around a job target in a deterministic ring.
export function scatterCollectibles(quest) {
  const out = [], need = quest.need || 0;
  for (let i = 0; i < need; i++) {
    const a = i / Math.max(1, need) * Math.PI * 2 + 0.6, r = 150 + (i % 3) * 95;
    out.push({ x: quest.to.x + Math.cos(a) * r, y: quest.to.y + Math.sin(a) * r * 0.85, taken: false, kind: quest.item });
  }
  return out;
}

// What the tracker shows right now, given campaign progress.
export function objectiveText(state) {
  const q = CAMPAIGN[state.questIndex];
  if (!q) return { title: 'Island Legend', line: 'Every post delivered. Selaras is yours to roam.' };
  if (!state.questAccepted) return { title: q.title, line: `Talk to ${q.giver} in ${q.from.name}` };
  if (q.kind === 'collect') return { title: q.title, line: `${q.item}: ${state.collected}/${q.need} near ${q.to.name}` };
  if (q.kind === 'race') return { title: q.title, line: `Checkpoint ${Math.min(state.ringIndex + 1, RACE_RINGS.length)}/${RACE_RINGS.length} — then ${q.to.name}` };
  if (q.kind === 'passenger' && !state.passengerAboard) return { title: q.title, line: `Pick up ${q.giver} in ${q.from.name} (E)` };
  return { title: q.title, line: `Deliver ${q.item} to ${q.to.name}` };
}
export function objectiveTarget(state) {
  const q = CAMPAIGN[state.questIndex];
  if (!q) return null;
  if (!state.questAccepted) return { x: q.from.x, y: q.from.y };
  if (q.kind === 'race' && state.ringIndex < RACE_RINGS.length)
    return { x: RACE_RINGS[state.ringIndex][0], y: RACE_RINGS[state.ringIndex][1] };
  if (q.kind === 'passenger' && !state.passengerAboard) return { x: q.from.x, y: q.from.y };
  return { x: q.to.x, y: q.to.y };
}
