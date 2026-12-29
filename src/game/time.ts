import type { AgeStage, Rabbit } from "./types";

/** MVP: zrychlený čas, aby šlo v jednom sezení krmit, křížit i odchovat vrh. */
export const KIT_MS = 50_000;
export const JUNIOR_MS = 110_000;
export const ADULT_MS = 45 * 60_000;
export const GESTATION_MS = 40_000;
export const FEMALE_COOLDOWN_MS = 55_000;
export const MALE_COOLDOWN_MS = 22_000;
export const SHOP_REFRESH_MS = 4 * 60_000;
export const OFFLINE_CAP_MS = 8 * 60 * 60_000;
export const STAT_FLOOR_AWAY = 20;

/** 1 herní hodina ≈ 20 s reálného času. */
export const GAME_HOUR_MS = 20_000;

export function ageMs(rabbit: Rabbit, now: number): number {
  return Math.max(0, now - rabbit.bornAt);
}

export function stageOf(rabbit: Rabbit, now: number): AgeStage {
  const age = ageMs(rabbit, now);
  if (age < KIT_MS) return "kit";
  if (age < JUNIOR_MS) return "junior";
  if (age < ADULT_MS) return "adult";
  return "senior";
}

export const STAGE_LABEL: Record<AgeStage, string> = {
  kit: "Mládě",
  junior: "Junior",
  adult: "Dospělý",
  senior: "Senior",
};

export function formatAge(rabbit: Rabbit, now: number): string {
  const s = Math.floor(ageMs(rabbit, now) / 1000);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${m % 60} min`;
}

export function formatRemain(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

export function todayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
