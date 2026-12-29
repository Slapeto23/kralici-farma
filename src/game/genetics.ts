import type { AllelePair, Genes, Phenotype, Rabbit } from "./types";
import { pick } from "./rng";

type Rng = () => number;

export const LOCI = ["A", "B", "C", "D", "E", "En", "Dw", "lop", "l", "r", "M"] as const;
export type Locus = (typeof LOCI)[number];

const RANK: Record<string, Record<string, number>> = {
  A: { A: 3, at: 2, a: 1 },
  B: { B: 2, b: 1 },
  C: { C: 5, cchd: 4, cchl: 3, ch: 2, c: 1 },
  D: { D: 2, d: 1 },
  E: { Ed: 5, Es: 4, E: 3, ej: 2, e: 1 },
  En: { En: 2, en: 1 },
  Dw: { dw: 2, Dw: 1 },
  lop: { Lop: 2, lop: 1 },
  l: { L: 2, l: 1 },
  r: { R: 2, r: 1 },
  M: { M: 2, m: 1 },
};

const ALLELES: Record<Locus, string[]> = {
  A: ["A", "at", "a"],
  B: ["B", "b"],
  C: ["C", "cchd", "cchl", "ch", "c"],
  D: ["D", "d"],
  E: ["Ed", "Es", "E", "ej", "e"],
  En: ["En", "en"],
  Dw: ["Dw", "dw"],
  lop: ["Lop", "lop"],
  l: ["L", "l"],
  r: ["R", "r"],
  M: ["M", "m"],
};

export const LOCUS_LABEL: Record<Locus, string> = {
  A: "A – vzor",
  B: "B – základ barvy",
  C: "C – vyjádření barvy",
  D: "D – ředění",
  E: "E – rozšíření",
  En: "En – strakatost",
  Dw: "Dw – trpasličí vzrůst",
  lop: "lop – klopené uši",
  l: "l – dlouhá srst",
  r: "r – rex srst",
  M: "M – hříva",
};

export function pair(a: string, b: string): AllelePair {
  return RANK_SORT(a, b);
}

function RANK_SORT(a: string, b: string): AllelePair {
  return [a, b];
}

export function topAllele(locus: Locus, p: AllelePair): string {
  const rank = RANK[locus]!;
  return (rank[p[0]] ?? 0) >= (rank[p[1]] ?? 0) ? p[0] : p[1];
}

export function isHomo(p: AllelePair, allele: string): boolean {
  return p[0] === allele && p[1] === allele;
}

export function hasAllele(p: AllelePair, allele: string): boolean {
  return p[0] === allele || p[1] === allele;
}

export function formatPair(p: AllelePair): string {
  return `${p[0]}/${p[1]}`;
}

export function cloneGenes(g: Genes): Genes {
  return {
    A: [...g.A] as AllelePair,
    B: [...g.B] as AllelePair,
    C: [...g.C] as AllelePair,
    D: [...g.D] as AllelePair,
    E: [...g.E] as AllelePair,
    En: [...g.En] as AllelePair,
    Dw: [...g.Dw] as AllelePair,
    lop: [...g.lop] as AllelePair,
    l: [...g.l] as AllelePair,
    r: [...g.r] as AllelePair,
    M: [...g.M] as AllelePair,
  };
}

export function defaultGenes(): Genes {
  return {
    A: ["A", "A"],
    B: ["B", "B"],
    C: ["C", "C"],
    D: ["D", "D"],
    E: ["E", "E"],
    En: ["en", "en"],
    Dw: ["Dw", "Dw"],
    lop: ["Lop", "Lop"],
    l: ["L", "L"],
    r: ["R", "R"],
    M: ["m", "m"],
  };
}

function pigmentBase(g: Genes): { name: string; hex: string; dilute: boolean; choc: boolean } {
  const choc = isHomo(g.B, "b");
  const dil = isHomo(g.D, "d");
  if (choc && dil) return { name: "lilová", hex: "#c4b0c4", dilute: true, choc: true };
  if (choc) return { name: "čokoládová", hex: "#7a4a32", dilute: false, choc: true };
  if (dil) return { name: "modrá", hex: "#7d8ea3", dilute: true, choc: false };
  return { name: "černá", hex: "#3b3330", dilute: false, choc: false };
}

export function phenotype(g: Genes): Phenotype {
  const A = topAllele("A", g.A);
  const C = topAllele("C", g.C);
  const E = topAllele("E", g.E);
  const base = pigmentBase(g);
  const broken = !isHomo(g.En, "En") && !isHomo(g.En, "en");
  const charlie = isHomo(g.En, "En");
  let name = "";
  let key = "";
  let body = base.hex;
  let belly = "#efe4d4";
  let points = base.hex;
  let eye = "#5a3a28";
  let pattern: Phenotype["pattern"] = "solid";
  let rarity: Phenotype["rarity"] = "bezna";

  if (C === "c") {
    name = base.dilute ? "albín s modrýma očima" : "albín s červenýma očima";
    key = base.dilute ? "albino-blue" : "albino-ruby";
    body = "#f6f1ea";
    belly = "#fffaf4";
    points = "#f0e6dc";
    eye = base.dilute ? "#7aa0d4" : "#d45a6a";
    pattern = "albino";
    rarity = "neobvykla";
  } else if (C === "ch") {
    const pt = base.choc ? (base.dilute ? "lilové" : "čokoládové") : base.dilute ? "modré" : "tmavé";
    name = `himalájský, ${pt} znaky`;
    key = `himalayan-${base.name}`;
    body = "#f4efe8";
    belly = "#fffaf5";
    points = base.hex;
    eye = "#c45a78";
    pattern = "himalayan";
    rarity = "vzacna";
  } else {
    const agoutiName: Record<string, string> = {
      černá: "divoká aguti",
      modrá: "opálová",
      čokoládová: "skořicová",
      lilová: "rysí",
    };
    if (E === "Ed") {
      name = `${base.name} jednobarevná`;
      key = `self-${base.name}`;
      pattern = "solid";
    } else if (E === "e") {
      if (A === "a") {
        name = base.dilute ? "smetanová" : base.choc ? "oranžová" : "žlutá";
        key = `yellow-${name}`;
        body = base.dilute ? "#f0e0b8" : base.choc ? "#e0893a" : "#e0b04a";
        belly = "#f8ecd0";
        rarity = "neobvykla";
      } else {
        name = base.dilute ? "smetanová aguti" : "oranžová aguti";
        key = `yellow-agouti-${name}`;
        body = base.dilute ? "#e8d4a0" : "#d4923a";
        belly = "#f6e6c4";
        pattern = "agouti";
        rarity = "neobvykla";
      }
    } else if (E === "ej") {
      name = A === "a" ? `japonská žíhaná (${base.name})` : `harlekýn (${base.name} základ)`;
      key = `harlequin-${base.name}-${A === "a" ? "self" : "agouti"}`;
      pattern = "harlequin";
      rarity = "vzacna";
    } else if (C === "cchd") {
      name = A === "a" ? `tmavá činčila (${base.name})` : base.dilute && !base.choc ? "perlová" : `činčila (${base.name})`;
      key = `chinchilla-dark-${base.name}-${A}`;
      pattern = "chinchilla";
      body = lighten(base.hex, 0.28);
      belly = "#f3eee6";
      rarity = "vzacna";
    } else if (C === "cchl") {
      name = A === "a" ? (base.dilute ? "světlá sépiová" : "sépiová") : `světlá činčila (${base.name})`;
      key = `chinchilla-light-${base.name}-${A}`;
      pattern = A === "a" ? "sable" : "chinchilla";
      body = lighten(base.hex, 0.42);
      belly = "#f7f2ea";
      rarity = "vzacna";
    } else if (E === "Es" && A !== "a") {
      name = `ocelová (${base.name})`;
      key = `steel-${base.name}`;
      pattern = "steel";
      rarity = "neobvykla";
    } else if (A === "A") {
      name = agoutiName[base.name] ?? "aguti";
      key = `agouti-${base.name}`;
      pattern = "agouti";
      belly = "#f0dcc0";
    } else if (A === "at") {
      name = `${base.name} s pálením`;
      key = `tan-${base.name}`;
      pattern = "tan";
      rarity = "neobvykla";
    } else {
      name = `${base.name} jednobarevná`;
      key = `self-${base.name}`;
      pattern = "solid";
    }
    if (base.dilute || base.choc) rarity = rarity === "bezna" ? "neobvykla" : rarity;
  }

  if (broken) {
    name += ", strakatá";
    key += "-broken";
    rarity = rarity === "bezna" ? "neobvykla" : rarity;
  } else if (charlie) {
    name += ", charlie";
    key += "-charlie";
    body = "#f7f3ee";
    belly = "#fffdf9";
    rarity = "vzacna";
  }

  return { key, name, rarity, body, belly, points, eye, pattern, broken, charlie, dutch: false };
}


export function colorLabel(key: string): string {
  let s = key;
  const suffix: string[] = [];
  if (s.endsWith("-broken")) { suffix.push("strakatá"); s = s.slice(0, -7); }
  if (s.endsWith("-charlie")) { suffix.push("charlie"); s = s.slice(0, -8); }
  const exact: Record<string, string> = {
    "albino-blue": "albín s modrýma očima",
    "albino-ruby": "albín s červenýma očima",
  };
  let name = exact[s];
  if (!name) {
    const [kind, ...rest] = s.split("-");
    const base = rest.join(" ");
    const agouti: Record<string, string> = { "černá": "divoká aguti", "modrá": "opálová", "čokoládová": "skořicová", "lilová": "rysí" };
    switch (kind) {
      case "self": name = `${base} jednobarevná`; break;
      case "agouti": name = agouti[base] ?? `aguti (${base})`; break;
      case "himalayan": name = `himalájský (${base})`; break;
      case "tan": name = `${base} s pálením`; break;
      case "steel": name = `ocelová (${base})`; break;
      case "harlequin": name = `harlekýn (${base})`; break;
      case "yellow": name = base; break;
      case "chinchilla": name = `činčila (${base})`; break;
      default: name = s.replaceAll("-", " ");
    }
  }
  return suffix.length ? `${name}, ${suffix.join(", ")}` : name;
}

function lighten(hex: string, amount: number): string {
  const n = hex.replace("#", "");
  const r = parseInt(n.slice(0, 2), 16);
  const g = parseInt(n.slice(2, 4), 16);
  const b = parseInt(n.slice(4, 6), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * amount);
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function inheritPair(a: AllelePair, b: AllelePair, rng: Rng): AllelePair {
  return [a[rng() < 0.5 ? 0 : 1]!, b[rng() < 0.5 ? 0 : 1]!];
}

export function inheritGenes(mother: Genes, father: Genes, rng: Rng): Genes {
  const out = defaultGenes();
  for (const locus of LOCI) {
    out[locus] = inheritPair(mother[locus], father[locus], rng);
  }
  return out;
}

export function mutateGenes(genes: Genes, rng: Rng): { genes: Genes; note: string | null } {
  const next = cloneGenes(genes);
  const roll = rng();
  if (roll < 1 / 120) {
    const locus = pick(rng, ["A", "B", "C", "D", "E"] as const);
    const alleles = ALLELES[locus];
    const idx = rng() < 0.5 ? 0 : 1;
    const current = next[locus][idx]!;
    const options = alleles.filter((a) => a !== current);
    next[locus][idx] = pick(rng, options);
    return { genes: next, note: `Barevná mutace na lokusu ${locus}` };
  }
  if (roll < 1 / 120 + 1 / 400) {
    if (rng() < 0.5) next.En = rng() < 0.5 ? ["En", "en"] : ["En", "En"];
    else next.E = ["ej", rng() < 0.5 ? "ej" : "E"];
    return { genes: next, note: "Vzácný vzor – mutace kresby" };
  }
  return { genes: next, note: null };
}

export function isLethalDwarf(g: Genes): boolean {
  return isHomo(g.Dw, "dw");
}

export function isDwarf(g: Genes): boolean {
  return hasAllele(g.Dw, "dw") && !isLethalDwarf(g);
}

export function isLop(g: Genes): boolean {
  return isHomo(g.lop, "lop");
}

export function isLongFur(g: Genes): boolean {
  return isHomo(g.l, "l");
}

export function isRex(g: Genes): boolean {
  return isHomo(g.r, "r");
}

export function hasMane(g: Genes): boolean {
  return hasAllele(g.M, "M");
}

export function hiddenCarriers(g: Genes): string[] {
  const notes: string[] = [];
  if (!isHomo(g.B, "b") && hasAllele(g.B, "b")) notes.push("nese čokoládu (b)");
  if (!isHomo(g.D, "d") && hasAllele(g.D, "d")) notes.push("nese ředění (d)");
  if (topAllele("C", g.C) === "C" && hasAllele(g.C, "c")) notes.push("nese albína (c)");
  if (topAllele("C", g.C) === "C" && hasAllele(g.C, "ch")) notes.push("nese himalájský (ch)");
  if (topAllele("C", g.C) === "C" && (hasAllele(g.C, "cchd") || hasAllele(g.C, "cchl"))) notes.push("nese činčilu");
  if (topAllele("E", g.E) !== "e" && hasAllele(g.E, "e")) notes.push("nese žlutou (e)");
  if (topAllele("E", g.E) !== "ej" && hasAllele(g.E, "ej")) notes.push("nese japonské žíhání (ej)");
  if (topAllele("A", g.A) === "A" && hasAllele(g.A, "at")) notes.push("nese pálení (at)");
  if (topAllele("A", g.A) !== "a" && hasAllele(g.A, "a")) notes.push("nese jednobarevnost (a)");
  if (isHomo(g.En, "en") === false && isHomo(g.En, "En") === false) {
    /* broken is visible */
  } else if (isHomo(g.En, "en") && false) {
    /* nothing */
  }
  if (!isLop(g) && hasAllele(g.lop, "lop")) notes.push("nese klopené uši (lop)");
  if (!isDwarf(g) && !isLethalDwarf(g) && hasAllele(g.Dw, "dw")) notes.push("nese trpaslictví (dw)");
  if (!isLongFur(g) && hasAllele(g.l, "l")) notes.push("nese dlouhou srst (l)");
  if (!isRex(g) && hasAllele(g.r, "r")) notes.push("nese rex (r)");
  return notes;
}

export function colorMultiplier(p: Phenotype, rabbit: Rabbit): number {
  if (rabbit.mutation || rabbit.heartSpot) return 6;
  if (p.rarity === "vzacna") return 2.5;
  if (p.rarity === "neobvykla") return 1.5;
  return 1;
}

export function dutchMarking(breedId: string): boolean {
  return breedId === "dutch";
}
