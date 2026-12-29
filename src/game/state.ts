import { BREEDS, NAMES_F, NAMES_M, breedById } from "./breeds";
import {
  cloneGenes,
  colorMultiplier,
  defaultGenes,
  inheritGenes,
  isDwarf,
  isLethalDwarf,
  mutateGenes,
  phenotype,
} from "./genetics";
import { canBuyHutch, hutchPrice, hutchSlotsForLevel, levelFromXp, xpForNext } from "./levels";
import { clamp, pick, randInt, uid } from "./rng";
import {
  FEMALE_COOLDOWN_MS,
  GAME_HOUR_MS,
  GESTATION_MS,
  MALE_COOLDOWN_MS,
  OFFLINE_CAP_MS,
  SHOP_REFRESH_MS,
  STAT_FLOOR_AWAY,
  stageOf,
  todayKey,
} from "./time";
import type { DailyTask, GameState, Genes, Hutch, Rabbit, Sex, ShopRabbit, Stats } from "./types";

const SAVE_KEY = "kralici-farma-save-v1";

export function qualityOf(r: Rabbit): number {
  return Math.round((r.stats.coat + r.stats.healthGene + r.stats.affection) / 3);
}

export function rabbitValue(r: Rabbit): number {
  const breed = breedById(r.breedId);
  const p = phenotype(r.genes);
  const q = qualityOf(r);
  let value = breed.price * colorMultiplier(p, r) * (q / 70);
  if (r.breedId === "nzr") value *= 1.05;
  if (r.heartSpot) value *= 1.5;
  const stage = stageOf(r, Date.now());
  if (stage === "kit") value *= 0.35;
  if (stage === "junior") value *= 0.7;
  if (stage === "senior") value *= 0.55;
  if (r.illness) value *= 0.7;
  return Math.max(15, Math.round(value));
}

export function npcPrice(r: Rabbit): number {
  return Math.max(10, Math.round(rabbitValue(r) * 0.6));
}

function makeStats(rng: () => number, bonus = 0): Stats {
  const roll = () => clamp(Math.round(48 + rng() * 36 + bonus), 20, 96);
  return { healthGene: roll(), fertility: roll(), coat: roll(), growth: roll(), affection: roll() };
}

function inheritStats(a: Stats, b: Stats, rng: () => number, healthPenalty: number): Stats {
  const mix = (x: number, y: number, spread: number) =>
    clamp(Math.round((x + y) / 2 + (rng() * 2 - 1) * spread), 8, 100);
  return {
    healthGene: clamp(mix(a.healthGene, b.healthGene, 8) - healthPenalty, 8, 100),
    fertility: mix(a.fertility, b.fertility, 10),
    coat: mix(a.coat, b.coat, 6),
    growth: mix(a.growth, b.growth, 10),
    affection: mix(a.affection, b.affection, 8),
  };
}

function varyGenes(base: Genes, rng: () => number): Genes {
  const g = cloneGenes(base);
  if (rng() < 0.35) g.B = rng() < 0.5 ? ["B", "b"] : g.B;
  if (rng() < 0.3) g.D = rng() < 0.5 ? ["D", "d"] : g.D;
  if (rng() < 0.25) g.A = rng() < 0.5 ? ["A", "a"] : g.A;
  if (rng() < 0.2) g.C = rng() < 0.5 ? ["C", "c"] : g.C;
  if (rng() < 0.18) g.E = rng() < 0.5 ? ["E", "e"] : g.E;
  return g;
}

export function createRabbit(
  state: GameState,
  opts: {
    sex: Sex;
    breedId: string;
    genes?: Genes;
    stats?: Stats;
    bornAt?: number;
    motherId?: string | null;
    fatherId?: string | null;
    name?: string;
    rng: () => number;
    discoverNow?: boolean;
  },
): Rabbit {
  const breed = breedById(opts.breedId);
  const genes = opts.genes ?? varyGenes(breed.genes(), opts.rng);
  const names = opts.sex === "m" ? NAMES_M : NAMES_F;
  const used = new Set(state.rabbits.map((r) => r.name));
  const free = names.filter((n) => !used.has(n));
  const rabbit: Rabbit = {
    id: uid("r", state.nextSeq++),
    name: opts.name ?? pick(opts.rng, free.length ? free : names),
    sex: opts.sex,
    breedId: opts.breedId,
    genes,
    stats: opts.stats ?? makeStats(opts.rng, breed.rarity === "vzacne" ? 8 : 0),
    bornAt: opts.bornAt ?? Date.now() - 4 * 60_000,
    hunger: 78,
    thirst: 80,
    happiness: 72,
    health: 92,
    energy: 80,
    hutchId: null,
    motherId: opts.motherId ?? null,
    fatherId: opts.fatherId ?? null,
    lastBredAt: 0,
    illness: null,
    seed: Math.floor(opts.rng() * 1_000_000_000),
    mutation: null,
    heartSpot: opts.rng() < 1 / 1000,
    oddEyes: opts.rng() < 1 / 1500,
  };
  if (opts.discoverNow !== false) discover(state, rabbit);
  return rabbit;
}

function discover(state: GameState, rabbit: Rabbit): void {
  if (!state.discoveredBreeds.includes(rabbit.breedId)) state.discoveredBreeds.push(rabbit.breedId);
  const key = phenotype(rabbit.genes).key;
  if (!state.discoveredColors.includes(key)) state.discoveredColors.push(key);
}

function emptyHutch(state: GameState, name: string): Hutch {
  return { id: uid("h", state.nextSeq++), name, cleanliness: 88, rabbitIds: [] };
}

function dailyTasks(): DailyTask[] {
  return [
    { id: "feed", title: "Nakrmit všechny", detail: "Dej krmení každému králíkovi na farmě.", target: 1, progress: 0, rewardCoins: 40, rewardXp: 10, claimed: false },
    { id: "clean", title: "Vyčistit 3 kotce", detail: "Vyměň podestýlku ve třech králíkárnách.", target: 3, progress: 0, rewardCoins: 30, rewardXp: 10, claimed: false },
    { id: "pet", title: "Pohladit 5 králíků", detail: "Mazlení zvedá štěstí a pomáhá vrhům.", target: 5, progress: 0, rewardCoins: 25, rewardXp: 8, claimed: false },
    { id: "water", title: "Napojit všechny", detail: "Doplň vodu všem králíkům.", target: 1, progress: 0, rewardCoins: 20, rewardXp: 8, claimed: false },
  ];
}

export function newGame(now = Date.now(), rng: () => number = Math.random): GameState {
  const state: GameState = {
    version: 1,
    coins: 520,
    xp: 0,
    hay: 10,
    pellets: 6,
    lastTick: now,
    createdAt: now,
    rabbits: [],
    hutches: [],
    pregnancies: [],
    shopRabbits: [],
    shopRefreshAt: now + SHOP_REFRESH_MS,
    dailyDate: todayKey(now),
    dailyTasks: dailyTasks(),
    discoveredBreeds: [],
    discoveredColors: [],
    nextSeq: 1,
    totalCleans: 0,
    totalPets: 0,
    totalLitters: 0,
    totalSold: 0,
    log: [],
    welcomeSeen: false,
  };
  const h1 = emptyHutch(state, "Králíkárna 1");
  const h2 = emptyHutch(state, "Králíkárna 2");
  state.hutches.push(h1, h2);
  const male = createRabbit(state, {
    sex: "m",
    breedId: "nzw",
    genes: { ...defaultGenes(), A: ["a", "a"], C: ["c", "c"], B: ["B", "b"], D: ["D", "d"] },
    name: "Bobík",
    rng,
    bornAt: now - 4 * 60_000,
  });
  const female = createRabbit(state, {
    sex: "f",
    breedId: "nzr",
    genes: { ...defaultGenes(), A: ["a", "a"], E: ["e", "e"], B: ["B", "b"], D: ["D", "D"] },
    name: "Bělka",
    rng,
    bornAt: now - 4 * 60_000,
  });
  placeRabbit(state, male, h1.id);
  placeRabbit(state, female, h2.id);
  state.rabbits.push(male, female);
  refreshShop(state, now, rng);
  pushLog(state, "Vítej na farmě! Nakrm Bobíka a Bělku a prohlédni si obchod.");
  return state;
}

function placeRabbit(state: GameState, rabbit: Rabbit, hutchId: string): void {
  const hutch = state.hutches.find((h) => h.id === hutchId);
  if (!hutch) return;
  rabbit.hutchId = hutchId;
  if (!hutch.rabbitIds.includes(rabbit.id)) hutch.rabbitIds.push(rabbit.id);
}

export function rabbitById(state: GameState, id: string): Rabbit | undefined {
  return state.rabbits.find((r) => r.id === id);
}

export function hutchOf(state: GameState, rabbit: Rabbit): Hutch | undefined {
  return state.hutches.find((h) => h.id === rabbit.hutchId);
}

export function livingRabbits(state: GameState): Rabbit[] {
  return state.rabbits.filter((r) => r.hutchId);
}

function pushLog(state: GameState, text: string): void {
  state.log.unshift({ at: Date.now(), text });
  state.log = state.log.slice(0, 24);
}

function addXp(state: GameState, amount: number): string | null {
  const before = levelFromXp(state.xp);
  state.xp += amount;
  const after = levelFromXp(state.xp);
  if (after > before) {
    const slots = hutchSlotsForLevel(after);
    while (state.hutches.length < Math.min(2, slots)) {
      state.hutches.push(emptyHutch(state, `Králíkárna ${state.hutches.length + 1}`));
    }
    pushLog(state, `Úroveň ${after}! ${xpForNext(after) ? "Odemykají se nová plemena a králíkárny." : ""}`);
    return `Úroveň ${after}`;
  }
  return null;
}

export function freeSlots(state: GameState): number {
  return state.hutches.reduce((n, h) => n + Math.max(0, 2 - occupants(state, h).length), 0);
}

function occupants(state: GameState, hutch: Hutch): Rabbit[] {
  return hutch.rabbitIds.map((id) => rabbitById(state, id)).filter((r): r is Rabbit => !!r);
}

function findFreeHutch(state: GameState, preferId?: string | null): Hutch | undefined {
  if (preferId) {
    const h = state.hutches.find((x) => x.id === preferId);
    if (h && occupants(state, h).length < 2) return h;
  }
  return state.hutches.find((h) => occupants(state, h).length < 2);
}

export function refreshShop(state: GameState, now: number, rng: () => number = Math.random): void {
  const level = levelFromXp(state.xp);
  const pool = BREEDS.filter((b) => b.unlockLevel <= Math.max(level, 1));
  const count = level >= 12 ? 6 : 4;
  const offers: ShopRabbit[] = [];
  for (let i = 0; i < count; i++) {
    const breed = weightedBreed(pool, rng);
    const sex: Sex = rng() < 0.5 ? "m" : "f";
    const rabbit = createRabbit(state, { sex, breedId: breed.id, rng, bornAt: now - 4 * 60_000, discoverNow: false });
    rabbit.hutchId = null;
    const price = Math.round(breed.price * (0.9 + qualityOf(rabbit) / 200));
    offers.push({ id: uid("s", state.nextSeq++), rabbit, price });
  }
  state.shopRabbits = offers;
  state.shopRefreshAt = now + SHOP_REFRESH_MS;
}

function weightedBreed(pool: typeof BREEDS, rng: () => number) {
  const weights = pool.map((b) => (b.rarity === "bezne" ? 60 : b.rarity === "neobvykle" ? 27 : 10));
  const sum = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * sum;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!;
  }
  return pool[0]!;
}

export function applyTime(state: GameState, now: number, rng: () => number = Math.random): string[] {
  const notes: string[] = [];
  const raw = Math.max(0, now - state.lastTick);
  const dt = Math.min(raw, OFFLINE_CAP_MS);
  const hours = dt / GAME_HOUR_MS;
  const away = raw > 20_000;
  if (hours <= 0 && state.pregnancies.length === 0) {
    state.lastTick = now;
    refreshDaily(state, now);
    if (now >= state.shopRefreshAt) refreshShop(state, now, rng);
    finishPregnancies(state, now, rng, notes);
    return notes;
  }

  for (const rabbit of livingRabbits(state)) {
    const dwarf = isDwarf(rabbit.genes);
    const hungerRate = dwarf ? 2.8 : 4;
    rabbit.hunger = clamp(rabbit.hunger - hungerRate * hours, away ? STAT_FLOOR_AWAY : 0, 100);
    rabbit.thirst = clamp(rabbit.thirst - 5 * hours, away ? STAT_FLOOR_AWAY : 0, 100);
    const lonely = (hutchOf(state, rabbit)?.rabbitIds.length ?? 1) < 2;
    rabbit.happiness = clamp(rabbit.happiness - (lonely ? 2 : 1) * hours, away ? STAT_FLOOR_AWAY : 0, 100);
    rabbit.energy = clamp(rabbit.energy + (rabbit.energy < 40 ? 3 : -1.2) * hours, 10, 100);
    const hutch = hutchOf(state, rabbit);
    if (rabbit.hunger < 10 || rabbit.thirst < 12 || (hutch && hutch.cleanliness < 18)) {
      rabbit.health = clamp(rabbit.health - 3 * hours, away ? 25 : 8, 100);
    } else if (rabbit.health < 100 && rabbit.hunger > 40 && rabbit.thirst > 40) {
      rabbit.health = clamp(rabbit.health + 1.2 * hours, 0, 100);
    }
    if (!rabbit.illness && hutch && hutch.cleanliness < 28 && rng() < 0.04 * hours) {
      rabbit.illness = rng() < 0.5 ? "mites" : "cold";
      notes.push(`${rabbit.name} onemocněl.`);
    }
    if (!rabbit.illness && rabbit.hunger < 18 && rng() < 0.03 * hours) {
      rabbit.illness = "gut";
    }
    if (rabbit.illness) rabbit.health = clamp(rabbit.health - 2 * hours, 10, 100);
  }

  for (const hutch of state.hutches) {
    const n = occupants(state, hutch).length;
    hutch.cleanliness = clamp(hutch.cleanliness - 3 * hours * Math.max(1, n) * 0.45, away ? STAT_FLOOR_AWAY : 4, 100);
  }

  finishPregnancies(state, now, rng, notes);
  refreshDaily(state, now);
  if (now >= state.shopRefreshAt) refreshShop(state, now, rng);
  state.lastTick = now;
  return notes;
}

function refreshDaily(state: GameState, now: number): void {
  const key = todayKey(now);
  if (state.dailyDate !== key) {
    state.dailyDate = key;
    state.dailyTasks = dailyTasks();
  }
}

function finishPregnancies(state: GameState, now: number, rng: () => number, notes: string[]): void {
  const due = state.pregnancies.filter((p) => p.dueAt <= now);
  for (const preg of due) {
    const mother = rabbitById(state, preg.motherId);
    const father = rabbitById(state, preg.fatherId);
    state.pregnancies = state.pregnancies.filter((p) => p.id !== preg.id);
    if (!mother || !father) continue;
    const born = birthLitter(state, mother, father, preg.litterSize, now, rng);
    state.totalLitters += 1;
    addXp(state, 30 + born.length * 10);
    notes.push(`${mother.name} porodila ${born.length} mláďat.`);
    pushLog(state, `${mother.name} a ${father.name}: narodilo se ${born.length} mláďat.`);
    bumpTask(state, "feed", 0);
  }
}

function birthLitter(state: GameState, mother: Rabbit, father: Rabbit, size: number, now: number, rng: () => number): Rabbit[] {
  const born: Rabbit[] = [];
  const f = inbreedingCoeff(state, mother, father);
  const healthPenalty = f >= 0.25 ? 12 : f >= 0.125 ? 6 : f >= 0.0625 ? 3 : 0;
  let count = size;
  if (f >= 0.25) count -= 2;
  else if (f >= 0.125) count -= 1;
  if (mother.happiness < 40) count -= 1;
  count = clamp(Math.min(count, freeSlots(state)), 0, 10);

  const breedId = mother.breedId === father.breedId ? mother.breedId : "cross";
  for (let i = 0; i < count; i++) {
    let genes = inheritGenes(mother.genes, father.genes, rng);
    if (isLethalDwarf(genes)) {
      genes = inheritGenes(mother.genes, father.genes, rng);
      if (isLethalDwarf(genes)) genes.Dw = ["Dw", "dw"];
    }
    const mut = mutateGenes(genes, rng);
    genes = mut.genes;
    const kit = createRabbit(state, {
      sex: rng() < 0.5 ? "m" : "f",
      breedId,
      genes,
      stats: inheritStats(mother.stats, father.stats, rng, healthPenalty),
      bornAt: now,
      motherId: mother.id,
      fatherId: father.id,
      rng,
    });
    kit.hunger = 90;
    kit.thirst = 90;
    kit.happiness = 80;
    kit.health = clamp(88 - healthPenalty, 40, 100);
    if (mut.note) kit.mutation = mut.note;
    if (rng() < 1 / 1000) kit.heartSpot = true;
    const home = findFreeHutch(state, mother.hutchId);
    if (home) placeRabbit(state, kit, home.id);
    state.rabbits.push(kit);
    born.push(kit);
    discover(state, kit);
  }
  mother.lastBredAt = now;
  father.lastBredAt = now;
  mother.energy = clamp(mother.energy - 25, 10, 100);
  return born;
}

export function inbreedingCoeff(state: GameState, a: Rabbit, b: Rabbit): number {
  if (a.id === b.id) return 0.5;
  const ancA = ancestors(state, a.id, 4);
  const ancB = ancestors(state, b.id, 4);
  if (a.motherId && a.motherId === b.motherId && a.fatherId && a.fatherId === b.fatherId) return 0.25;
  if (a.id === b.motherId || a.id === b.fatherId || b.id === a.motherId || b.id === a.fatherId) return 0.25;
  const shareParent =
    (a.motherId && (a.motherId === b.motherId || a.motherId === b.fatherId)) ||
    (a.fatherId && (a.fatherId === b.motherId || a.fatherId === b.fatherId));
  if (shareParent) return 0.125;
  let shared = 0;
  for (const id of ancA) if (ancB.has(id)) shared += 1;
  if (shared >= 3) return 0.125;
  if (shared >= 1) return 0.0625;
  return 0;
}

function ancestors(state: GameState, id: string, depth: number): Set<string> {
  const out = new Set<string>();
  const walk = (rid: string | null, d: number) => {
    if (!rid || d < 0) return;
    out.add(rid);
    const r = rabbitById(state, rid);
    if (!r) return;
    walk(r.motherId, d - 1);
    walk(r.fatherId, d - 1);
  };
  const r = rabbitById(state, id);
  if (!r) return out;
  walk(r.motherId, depth);
  walk(r.fatherId, depth);
  return out;
}

export function pedigreeLines(state: GameState, rabbit: Rabbit): { role: string; label: string }[] {
  const nameOf = (id: string | null) => {
    if (!id) return "neznámý";
    const r = rabbitById(state, id);
    if (!r) return "prodaný / cizí";
    return `${r.name} · ${breedById(r.breedId).name} · ${phenotype(r.genes).name}`;
  };
  const mom = rabbit.motherId ? rabbitById(state, rabbit.motherId) : undefined;
  const dad = rabbit.fatherId ? rabbitById(state, rabbit.fatherId) : undefined;
  return [
    { role: "Matka", label: nameOf(rabbit.motherId) },
    { role: "Otec", label: nameOf(rabbit.fatherId) },
    { role: "Babička z matčiny strany", label: nameOf(mom?.motherId ?? null) },
    { role: "Dědeček z matčiny strany", label: nameOf(mom?.fatherId ?? null) },
    { role: "Babička z otcovy strany", label: nameOf(dad?.motherId ?? null) },
    { role: "Dědeček z otcovy strany", label: nameOf(dad?.fatherId ?? null) },
  ];
}

function bumpTask(state: GameState, id: string, amount: number): void {
  const task = state.dailyTasks.find((t) => t.id === id);
  if (!task || task.claimed) return;
  task.progress = Math.min(task.target, task.progress + amount);
}

function allFed(state: GameState): boolean {
  return livingRabbits(state).every((r) => r.hunger >= 70);
}
function allWatered(state: GameState): boolean {
  return livingRabbits(state).every((r) => r.thirst >= 70);
}

export type ActionResult = { ok: boolean; message: string };

export function feedRabbit(state: GameState, id: string): ActionResult {
  const r = rabbitById(state, id);
  if (!r) return { ok: false, message: "Králík tu není." };
  if (stageOf(r, Date.now()) === "kit") {
    const before = r.hunger;
    r.hunger = clamp(r.hunger + 18, 0, 100);
    if (r.hunger > before) addXp(state, 2);
    return { ok: true, message: `${r.name} se napil mléka.` };
  }
  if (state.hay <= 0 && state.pellets <= 0) return { ok: false, message: "Došlo krmení. Kup seno nebo granule v obchodě." };
  if (state.hay > 0) state.hay -= 1;
  else state.pellets -= 1;
  r.hunger = clamp(r.hunger + 34, 0, 100);
  r.happiness = clamp(r.happiness + 3, 0, 100);
  addXp(state, 5);
  if (allFed(state)) {
    const t = state.dailyTasks.find((x) => x.id === "feed");
    if (t) t.progress = 1;
  }
  return { ok: true, message: `${r.name} chroupe krmení.` };
}

export function waterRabbit(state: GameState, id: string): ActionResult {
  const r = rabbitById(state, id);
  if (!r) return { ok: false, message: "Králík tu není." };
  r.thirst = clamp(r.thirst + 40, 0, 100);
  addXp(state, 4);
  if (allWatered(state)) {
    const t = state.dailyTasks.find((x) => x.id === "water");
    if (t) t.progress = 1;
  }
  return { ok: true, message: `${r.name} pije.` };
}

export function cleanHutch(state: GameState, hutchId: string): ActionResult {
  const h = state.hutches.find((x) => x.id === hutchId);
  if (!h) return { ok: false, message: "Králíkárna tu není." };
  if (state.coins < 8) return { ok: false, message: "Podestýlka stojí 8 Mrk." };
  state.coins -= 8;
  h.cleanliness = 100;
  state.totalCleans += 1;
  addXp(state, 5);
  bumpTask(state, "clean", 1);
  for (const id of h.rabbitIds) {
    const r = rabbitById(state, id);
    if (r) r.happiness = clamp(r.happiness + 4, 0, 100);
  }
  return { ok: true, message: `${h.name} je čistá.` };
}

export function petRabbit(state: GameState, id: string): ActionResult {
  const r = rabbitById(state, id);
  if (!r) return { ok: false, message: "Králík tu není." };
  const bonus = r.breedId === "hollandlop" ? 16 : 12;
  r.happiness = clamp(r.happiness + bonus, 0, 100);
  r.stats.affection = clamp(r.stats.affection + 1, 0, 100);
  state.totalPets += 1;
  addXp(state, 5);
  bumpTask(state, "pet", 1);
  return { ok: true, message: `${r.name} přivírá oči blahem.` };
}

export function vetRabbit(state: GameState, id: string): ActionResult {
  const r = rabbitById(state, id);
  if (!r) return { ok: false, message: "Králík tu není." };
  const cost = r.illness === "mites" ? 80 : r.illness === "gut" ? 60 : r.illness === "cold" ? 40 : 35;
  if (state.coins < cost) return { ok: false, message: `Veterinář stojí ${cost} Mrk.` };
  state.coins -= cost;
  r.health = clamp(r.health + 38, 0, 100);
  r.illness = null;
  addXp(state, 6);
  return { ok: true, message: `${r.name} je po prohlídce v pořádku.` };
}

export function buyOffer(state: GameState, offerId: string): ActionResult {
  const offer = state.shopRabbits.find((o) => o.id === offerId);
  if (!offer) return { ok: false, message: "Nabídka už není." };
  if (state.coins < offer.price) return { ok: false, message: "Nemáš dost Mrkviček." };
  const hutch = findFreeHutch(state);
  if (!hutch) return { ok: false, message: "Není volné místo v králíkárně." };
  state.coins -= offer.price;
  const rabbit = offer.rabbit;
  rabbit.id = uid("r", state.nextSeq++);
  placeRabbit(state, rabbit, hutch.id);
  state.rabbits.push(rabbit);
  state.shopRabbits = state.shopRabbits.filter((o) => o.id !== offerId);
  discover(state, rabbit);
  addXp(state, 8);
  pushLog(state, `Koupil jsi ${rabbit.name} (${breedById(rabbit.breedId).name}).`);
  return { ok: true, message: `${rabbit.name} se stěhuje do ${hutch.name}.` };
}

export function buyHay(state: GameState): ActionResult {
  if (state.coins < 10) return { ok: false, message: "Seno stojí 10 Mrk." };
  state.coins -= 10;
  state.hay += 4;
  return { ok: true, message: "Koupil jsi balík sena." };
}

export function buyPellets(state: GameState): ActionResult {
  if (state.coins < 25) return { ok: false, message: "Granule stojí 25 Mrk." };
  state.coins -= 25;
  state.pellets += 3;
  return { ok: true, message: "Koupil jsi sáček granulí." };
}

export function buyNewHutch(state: GameState): ActionResult {
  const level = levelFromXp(state.xp);
  if (!canBuyHutch(level, state.hutches.length) && state.hutches.length >= hutchSlotsForLevel(level)) {
    return { ok: false, message: "Další králíkárnu odemkne vyšší úroveň." };
  }
  if (state.hutches.length >= 6) return { ok: false, message: "Farma je plná." };
  const price = hutchPrice(state.hutches.length);
  if (state.coins < price) return { ok: false, message: `Králíkárna stojí ${price} Mrk.` };
  state.coins -= price;
  state.hutches.push(emptyHutch(state, `Králíkárna ${state.hutches.length + 1}`));
  return { ok: true, message: "Nová králíkárna stojí na dvoře." };
}

export function sellRabbit(state: GameState, id: string): ActionResult {
  const r = rabbitById(state, id);
  if (!r) return { ok: false, message: "Králík tu není." };
  if (stageOf(r, Date.now()) === "kit") return { ok: false, message: "Mláďata ještě nelze prodat." };
  if (state.pregnancies.some((p) => p.motherId === id || p.fatherId === id)) {
    return { ok: false, message: "Králík je v chovu, počkej na vrh." };
  }
  if (livingRabbits(state).length <= 1) return { ok: false, message: "Aspoň jeden králík musí zůstat." };
  const price = npcPrice(r);
  state.coins += price;
  state.totalSold += 1;
  addXp(state, Math.max(4, Math.round(price * 0.1)));
  if (r.hutchId) {
    const h = state.hutches.find((x) => x.id === r.hutchId);
    if (h) h.rabbitIds = h.rabbitIds.filter((x) => x !== id);
  }
  r.hutchId = null;
  pushLog(state, `Prodal jsi ${r.name} za ${price} Mrk.`);
  return { ok: true, message: `Obchodník koupil ${r.name} za ${price} Mrk.` };
}

export function breedBlockReason(state: GameState, maleId: string, femaleId: string, now = Date.now()): string | null {
  const male = rabbitById(state, maleId);
  const female = rabbitById(state, femaleId);
  if (!male || !female) return "Vyber samce a samici.";
  if (male.sex !== "m" || female.sex !== "f") return "Potřeba je samec a samice.";
  if (stageOf(male, now) !== "adult" || stageOf(female, now) !== "adult") return "Křížit lze jen dospělé králíky.";
  if (male.health < 40 || female.health < 40) return "Nemocný králík se nekříží (zdraví pod 40).";
  if (state.pregnancies.some((p) => p.motherId === female.id)) return "Samice už je březí.";
  if (now - female.lastBredAt < FEMALE_COOLDOWN_MS) return "Samice ještě odpočívá po vrhu.";
  if (now - male.lastBredAt < MALE_COOLDOWN_MS) return "Samec ještě odpočívá.";
  const maxLitter = Math.min(10, breedById(female.breedId).litter[1] + 2);
  if (freeSlots(state) < maxLitter) return `Na vrh potřebuješ aspoň ${maxLitter} volných míst (máš ${freeSlots(state)}). Kup další králíkárnu nebo prodej králíky.`;
  const cost = breedCost(male);
  if (state.coins < cost) return `Krytí stojí ${cost} Mrk.`;
  return null;
}

export function breedCost(male: Rabbit): number {
  const rarity = breedById(male.breedId).rarity;
  const step = rarity === "vzacne" ? 3 : rarity === "neobvykle" ? 2 : 1;
  return 50 + 10 * step;
}

export function litterPreview(female: Rabbit, male: Rabbit): number {
  const a = breedById(female.breedId).litter;
  const b = breedById(male.breedId).litter;
  return Math.round((a[0] + a[1] + b[0] + b[1]) / 4);
}

export function startBreeding(state: GameState, maleId: string, femaleId: string, now = Date.now(), rng: () => number = Math.random): ActionResult {
  const reason = breedBlockReason(state, maleId, femaleId, now);
  if (reason) return { ok: false, message: reason };
  const male = rabbitById(state, maleId)!;
  const female = rabbitById(state, femaleId)!;
  const cost = breedCost(male);
  state.coins -= cost;
  const breed = breedById(female.breedId);
  let size = randInt(rng, breed.litter[0], breed.litter[1]);
  size += Math.round((female.stats.fertility - 50) / 25);
  const f = inbreedingCoeff(state, male, female);
  if (isLethalDwarf(female.genes) || (isDwarf(female.genes) && isDwarf(male.genes))) size -= 1;
  size = clamp(size, 2, 10);
  state.pregnancies.push({
    id: uid("p", state.nextSeq++),
    motherId: female.id,
    fatherId: male.id,
    startedAt: now,
    dueAt: now + GESTATION_MS,
    litterSize: size,
  });
  female.happiness = clamp(female.happiness - 4, 0, 100);
  const warn = f >= 0.125 ? " Pozor na příbuznost." : "";
  pushLog(state, `${female.name} je březí. Vrh za chvíli.${warn}`);
  return { ok: true, message: `${female.name} čeká mláďata.${warn}` };
}

export function claimTask(state: GameState, id: string): ActionResult {
  const task = state.dailyTasks.find((t) => t.id === id);
  if (!task) return { ok: false, message: "Úkol tu není." };
  if (task.claimed) return { ok: false, message: "Odměna už je vybraná." };
  if (task.progress < task.target) return { ok: false, message: "Úkol ještě není hotový." };
  task.claimed = true;
  state.coins += task.rewardCoins;
  addXp(state, task.rewardXp);
  return { ok: true, message: `Odměna: ${task.rewardCoins} Mrk a ${task.rewardXp} XP.` };
}

export function renameRabbit(state: GameState, id: string, name: string): ActionResult {
  const r = rabbitById(state, id);
  if (!r) return { ok: false, message: "Králík tu není." };
  const clean = name.trim().slice(0, 16);
  if (clean.length < 2) return { ok: false, message: "Jméno je moc krátké." };
  r.name = clean;
  return { ok: true, message: `Nové jméno: ${clean}` };
}

export function saveGame(state: GameState): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as GameState;
    if (data.version !== 1 || !Array.isArray(data.rabbits)) return null;
    return data;
  } catch {
    return null;
  }
}

export function resetGame(): void {
  localStorage.removeItem(SAVE_KEY);
}

export function illnessLabel(id: Rabbit["illness"]): string {
  if (id === "cold") return "Nachlazení";
  if (id === "gut") return "Zažívací potíže";
  if (id === "mites") return "Ušní svrab";
  return "";
}
