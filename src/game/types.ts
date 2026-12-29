export type Sex = "m" | "f";
export type AgeStage = "kit" | "junior" | "adult" | "senior";
export type Rarity = "bezne" | "neobvykle" | "vzacne";
export type SizeClass = "dwarf" | "small" | "medium" | "large";
export type EarType = "upright" | "short" | "lop" | "longlop";
export type FurType = "normal" | "rex" | "mane" | "long";
export type IllnessId = "cold" | "gut" | "mites";
export type ScreenId = "farm" | "shop" | "breed" | "book" | "tasks" | "more";
export type DetailTab = "care" | "genes" | "pedigree";

export type AllelePair = [string, string];

export interface Genes {
  A: AllelePair;
  B: AllelePair;
  C: AllelePair;
  D: AllelePair;
  E: AllelePair;
  En: AllelePair;
  Dw: AllelePair;
  lop: AllelePair;
  l: AllelePair;
  r: AllelePair;
  M: AllelePair;
}

export interface Stats {
  healthGene: number;
  fertility: number;
  coat: number;
  growth: number;
  affection: number;
}

export interface Rabbit {
  id: string;
  name: string;
  sex: Sex;
  breedId: string;
  genes: Genes;
  stats: Stats;
  bornAt: number;
  hunger: number;
  thirst: number;
  happiness: number;
  health: number;
  energy: number;
  hutchId: string | null;
  motherId: string | null;
  fatherId: string | null;
  lastBredAt: number;
  illness: IllnessId | null;
  seed: number;
  mutation: string | null;
  heartSpot: boolean;
  oddEyes: boolean;
}

export interface Hutch {
  id: string;
  name: string;
  cleanliness: number;
  rabbitIds: string[];
}

export interface Pregnancy {
  id: string;
  motherId: string;
  fatherId: string;
  startedAt: number;
  dueAt: number;
  litterSize: number;
}

export interface ShopRabbit {
  id: string;
  rabbit: Rabbit;
  price: number;
}

export interface DailyTask {
  id: string;
  title: string;
  detail: string;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
}

export interface LogEntry {
  at: number;
  text: string;
}

export interface GameState {
  version: 1;
  coins: number;
  xp: number;
  hay: number;
  pellets: number;
  lastTick: number;
  createdAt: number;
  rabbits: Rabbit[];
  hutches: Hutch[];
  pregnancies: Pregnancy[];
  shopRabbits: ShopRabbit[];
  shopRefreshAt: number;
  dailyDate: string;
  dailyTasks: DailyTask[];
  discoveredBreeds: string[];
  discoveredColors: string[];
  nextSeq: number;
  totalCleans: number;
  totalPets: number;
  totalLitters: number;
  totalSold: number;
  log: LogEntry[];
  welcomeSeen: boolean;
}

export interface Phenotype {
  key: string;
  name: string;
  rarity: "bezna" | "neobvykla" | "vzacna" | "mutace";
  body: string;
  belly: string;
  points: string;
  eye: string;
  pattern: "solid" | "agouti" | "tan" | "harlequin" | "chinchilla" | "sable" | "himalayan" | "albino" | "steel";
  broken: boolean;
  charlie: boolean;
  dutch: boolean;
}

export interface Appearance {
  phenotype: Phenotype;
  ears: EarType;
  fur: FurType;
  size: SizeClass;
  stage: AgeStage;
  dwarf: boolean;
  lop: boolean;
}
