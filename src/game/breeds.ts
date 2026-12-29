import type { EarType, FurType, Genes, Rarity, SizeClass } from "./types";
import { defaultGenes, pair } from "./genetics";

export interface BreedDef {
  id: string;
  name: string;
  rarity: Rarity;
  size: SizeClass;
  ears: EarType;
  fur: FurType;
  price: number;
  trait: string;
  unlockLevel: number;
  litter: [number, number];
  genes: () => Genes;
}

function g(partial: Partial<Genes>): Genes {
  return { ...defaultGenes(), ...partial };
}

export const BREEDS: BreedDef[] = [
  {
    id: "nzw",
    name: "Novozélandský bílý",
    rarity: "bezne",
    size: "large",
    ears: "upright",
    fur: "normal",
    price: 120,
    trait: "Odolný, velké vrhy, ideální start",
    unlockLevel: 1,
    litter: [6, 8],
    genes: () => g({ A: pair("a", "a"), C: pair("c", "c"), E: pair("E", "E") }),
  },
  {
    id: "nzr",
    name: "Novozélandský červený",
    rarity: "bezne",
    size: "large",
    ears: "upright",
    fur: "normal",
    price: 130,
    trait: "Klidný, +5 % k výkupní ceně",
    unlockLevel: 1,
    litter: [6, 8],
    genes: () => g({ A: pair("a", "a"), E: pair("e", "e"), B: pair("B", "B"), D: pair("D", "D") }),
  },
  {
    id: "cal",
    name: "Kalifornský",
    rarity: "bezne",
    size: "large",
    ears: "upright",
    fur: "normal",
    price: 140,
    trait: "Himalájské znaky, dobře snáší zimu",
    unlockLevel: 1,
    litter: [5, 8],
    genes: () => g({ A: pair("a", "a"), C: pair("ch", "ch") }),
  },
  {
    id: "strakac",
    name: "Český strakáč",
    rarity: "bezne",
    size: "medium",
    ears: "upright",
    fur: "normal",
    price: 150,
    trait: "České plemeno, nese strakatost En",
    unlockLevel: 1,
    litter: [4, 7],
    genes: () => g({ A: pair("A", "a"), En: pair("En", "en") }),
  },
  {
    id: "dutch",
    name: "Holandský",
    rarity: "bezne",
    size: "small",
    ears: "upright",
    fur: "normal",
    price: 160,
    trait: "Bílá maska a pásek",
    unlockLevel: 2,
    litter: [3, 5],
    genes: () => g({ A: pair("a", "a"), B: pair("B", "B") }),
  },
  {
    id: "vienna",
    name: "Vídeňský modrý",
    rarity: "bezne",
    size: "medium",
    ears: "upright",
    fur: "normal",
    price: 180,
    trait: "Břidlicově modrá srst, klidná povaha",
    unlockLevel: 2,
    litter: [4, 7],
    genes: () => g({ A: pair("a", "a"), D: pair("d", "d") }),
  },
  {
    id: "hollandlop",
    name: "Holland Lop",
    rarity: "neobvykle",
    size: "small",
    ears: "lop",
    fur: "normal",
    price: 450,
    trait: "Klopené uši, +10 % štěstí při mazlení",
    unlockLevel: 3,
    litter: [3, 5],
    genes: () => g({ lop: pair("lop", "lop"), A: pair("A", "at") }),
  },
  {
    id: "neth",
    name: "Netherland Dwarf",
    rarity: "neobvykle",
    size: "dwarf",
    ears: "short",
    fur: "normal",
    price: 500,
    trait: "Nese gen dw, sní o 30 % méně",
    unlockLevel: 4,
    litter: [3, 5],
    genes: () => g({ Dw: pair("Dw", "dw"), A: pair("A", "A") }),
  },
  {
    id: "rex",
    name: "Rex",
    rarity: "neobvykle",
    size: "medium",
    ears: "upright",
    fur: "rex",
    price: 520,
    trait: "Sametová srst, +8 ke kvalitě srsti",
    unlockLevel: 5,
    litter: [4, 7],
    genes: () => g({ r: pair("r", "r"), A: pair("a", "a") }),
  },
  {
    id: "lion",
    name: "Lionhead",
    rarity: "neobvykle",
    size: "small",
    ears: "upright",
    fur: "mane",
    price: 550,
    trait: "Hříva kolem hlavy",
    unlockLevel: 6,
    litter: [3, 5],
    genes: () => g({ M: pair("M", "M"), A: pair("A", "A"), lop: pair("Lop", "lop") }),
  },
  {
    id: "him",
    name: "Himalájský",
    rarity: "vzacne",
    size: "small",
    ears: "upright",
    fur: "normal",
    price: 1300,
    trait: "Bílé tělo, tmavé znaky, nese gen ch",
    unlockLevel: 8,
    litter: [3, 5],
    genes: () => g({ A: pair("a", "a"), C: pair("ch", "ch") }),
  },
  {
    id: "englishlop",
    name: "Anglický beran",
    rarity: "vzacne",
    size: "large",
    ears: "longlop",
    fur: "normal",
    price: 1400,
    trait: "Velmi dlouhé klopené uši",
    unlockLevel: 10,
    litter: [5, 8],
    genes: () => g({ lop: pair("lop", "lop"), A: pair("a", "a"), En: pair("En", "en") }),
  },
];

export const CROSSBREED: BreedDef = {
  id: "cross",
  name: "Kříženec",
  rarity: "bezne",
  size: "medium",
  ears: "upright",
  fur: "normal",
  price: 90,
  trait: "Potomek dvou různých plemen",
  unlockLevel: 1,
  litter: [4, 7],
  genes: () => defaultGenes(),
};

export function breedById(id: string): BreedDef {
  if (id === "cross") return CROSSBREED;
  return BREEDS.find((b) => b.id === id) ?? CROSSBREED;
}

export const RARITY_LABEL: Record<Rarity, string> = {
  bezne: "Běžné",
  neobvykle: "Neobvyklé",
  vzacne: "Vzácné",
};

export const SIZE_LABEL: Record<SizeClass, string> = {
  dwarf: "trpasličí",
  small: "malý",
  medium: "střední",
  large: "velký",
};

export const NAMES_M = ["Bobík", "Ušák", "César", "Fousek", "Kaštan", "Mrkvička", "Šmoula", "Brok", "Astor", "Hugo", "Bertík", "Čertík"];
export const NAMES_F = ["Bělka", "Pampeliška", "Čučorka", "Mína", "Lízinka", "Ťapka", "Nugeta", "Fialka", "Růženka", "Bonbonka", "Ouška", "Jahůdka"];
