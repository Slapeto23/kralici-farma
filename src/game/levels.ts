export interface LevelDef {
  level: number;
  xp: number;
  unlock: string;
}

export const LEVELS: LevelDef[] = [
  { level: 1, xp: 0, unlock: "2 králíkárny, běžná plemena, krmení a voda" },
  { level: 2, xp: 80, unlock: "Čištění, Holandský a Vídeňský modrý" },
  { level: 3, xp: 200, unlock: "Holland Lop v obchodě" },
  { level: 4, xp: 380, unlock: "Prodej, Netherland Dwarf" },
  { level: 5, xp: 620, unlock: "Křížení, 3. králíkárna, Rex" },
  { level: 6, xp: 940, unlock: "Rodokmen, Lionhead" },
  { level: 7, xp: 1350, unlock: "Veterinář" },
  { level: 8, xp: 1850, unlock: "Denní úkoly, Himalájský" },
  { level: 9, xp: 2450, unlock: "4. králíkárna" },
  { level: 10, xp: 3150, unlock: "Sbírka, Anglický beran" },
  { level: 11, xp: 3950, unlock: "Péče o srst" },
  { level: 12, xp: 4850, unlock: "Víc nabídek v obchodě" },
  { level: 13, xp: 5850, unlock: "5. králíkárna" },
  { level: 14, xp: 6950, unlock: "Vyšší šance mutací při šťastných rodičích" },
  { level: 15, xp: 8150, unlock: "Místní sláva farmy" },
];

export function levelFromXp(xp: number): number {
  let lvl = 1;
  for (const row of LEVELS) {
    if (xp >= row.xp) lvl = row.level;
  }
  return Math.min(15, lvl);
}

export function xpForNext(level: number): number {
  const next = LEVELS.find((l) => l.level === level + 1);
  return next ? next.xp : LEVELS[LEVELS.length - 1]!.xp;
}

export function xpForCurrent(level: number): number {
  return LEVELS.find((l) => l.level === level)?.xp ?? 0;
}

/**
 * MVP odemyká celou herní smyčku hned, aby šlo koupit, pečovat, křížit i prodat.
 * Úrovně pořád odemykají plemena, králíkárny a ukazují postup.
 */
export function hutchSlotsForLevel(level: number): number {
  if (level >= 13) return 5;
  if (level >= 9) return 4;
  if (level >= 5) return 3;
  return 2;
}

export function canBuyHutch(level: number, owned: number): boolean {
  return owned < hutchSlotsForLevel(level) + 1 && owned < 6;
}

export function hutchPrice(owned: number): number {
  return 280 + owned * 160;
}
