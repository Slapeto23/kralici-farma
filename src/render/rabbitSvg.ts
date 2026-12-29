import { breedById } from "../game/breeds";
import {
  dutchMarking,
  hasMane,
  isDwarf,
  isLongFur,
  isLop,
  isRex,
  phenotype,
} from "../game/genetics";
import { mulberry32 } from "../game/rng";
import { stageOf } from "../game/time";
import type { Appearance, Rabbit } from "../game/types";

export function appearanceOf(rabbit: Rabbit, now = Date.now()): Appearance {
  const breed = breedById(rabbit.breedId);
  const p = phenotype(rabbit.genes);
  p.dutch = dutchMarking(rabbit.breedId) || dutchMarking(breed.id);
  const dwarf = isDwarf(rabbit.genes) || breed.size === "dwarf";
  const lop = isLop(rabbit.genes) || breed.ears === "lop" || breed.ears === "longlop";
  let ears = breed.ears;
  if (lop) ears = breed.ears === "longlop" || rabbit.breedId === "englishlop" ? "longlop" : "lop";
  else if (dwarf) ears = "short";
  let fur = breed.fur;
  if (isLongFur(rabbit.genes)) fur = "long";
  else if (isRex(rabbit.genes)) fur = "rex";
  else if (hasMane(rabbit.genes)) fur = "mane";
  return {
    phenotype: p,
    ears,
    fur,
    size: dwarf ? "dwarf" : breed.size,
    stage: stageOf(rabbit, now),
    dwarf,
    lop,
  };
}

function shade(hex: string, amt: number): string {
  const n = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
  const mix = rgb.map((c) => Math.max(0, Math.min(255, Math.round(c + amt))));
  return `#${mix.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export function rabbitSvg(rabbit: Rabbit, opts: { size?: number; now?: number; anim?: string } = {}): string {
  const now = opts.now ?? Date.now();
  const app = appearanceOf(rabbit, now);
  const p = app.phenotype;
  const rng = mulberry32(rabbit.seed);
  const size = opts.size ?? 160;
  const stageScale = app.stage === "kit" ? 0.78 : app.stage === "junior" ? 0.9 : 1;
  const dwarfScale = app.dwarf ? 0.84 : app.size === "small" ? 0.92 : app.size === "large" ? 1.05 : 1;
  const scale = stageScale * dwarfScale;
  const body = p.charlie ? "#f4efe8" : p.body;
  const belly = p.belly;
  const dark = shade(body, -32);
  const light = shade(body, 26);
  const sleepy = rabbit.energy < 32;
  const sad = rabbit.happiness < 35 || rabbit.health < 40;
  const eye = rabbit.oddEyes ? "#6aa0d8" : p.eye;
  const eye2 = rabbit.oddEyes ? "#5a3a28" : p.eye;
  const anim = opts.anim ?? (sleepy ? "sleep" : rabbit.happiness > 86 ? "binky" : "idle");
  const gid = `g${rabbit.seed.toString(36)}`;

  const earLop = app.ears === "lop" || app.ears === "longlop";
  const earLen = app.ears === "longlop" ? 86 : app.ears === "short" || app.stage === "kit" ? 38 : 62;
  const fluff = app.fur === "long" ? 1 : app.fur === "rex" ? 0.35 : app.fur === "mane" ? 0.85 : 0.2;

  const spots: string[] = [];
  if (p.broken || p.charlie) {
    const n = p.charlie ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const cx = 62 + rng() * 76;
      const cy = 86 + rng() * 48;
      const rx = 11 + rng() * 15;
      const ry = 8 + rng() * 11;
      spots.push(
        `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#fbf7f2" opacity="0.96"/>`,
      );
    }
  }

  const patternBits: string[] = [];
  if (p.pattern === "agouti" || p.pattern === "chinchilla" || p.pattern === "steel") {
    patternBits.push(`<ellipse cx="100" cy="132" rx="30" ry="16" fill="${belly}" opacity="0.92"/>`);
    patternBits.push(`<path d="M70 108 Q100 96 130 108" stroke="${shade(body, 36)}" stroke-width="5" fill="none" opacity="0.35"/>`);
  }
  if (p.pattern === "tan") {
    patternBits.push(`<ellipse cx="76" cy="146" rx="9" ry="5.5" fill="#e09452"/>`);
    patternBits.push(`<ellipse cx="124" cy="146" rx="9" ry="5.5" fill="#e09452"/>`);
    patternBits.push(`<ellipse cx="100" cy="112" rx="8" ry="4.5" fill="#e09452"/>`);
    patternBits.push(`<circle cx="84" cy="84" r="3.4" fill="#e09452"/>`);
    patternBits.push(`<circle cx="116" cy="84" r="3.4" fill="#e09452"/>`);
  }
  if (p.pattern === "harlequin") {
    patternBits.push(`<path d="M68 92 Q100 68 132 94 Q122 124 100 122 Q76 124 68 92" fill="#e8a04a" opacity="0.88"/>`);
    patternBits.push(`<ellipse cx="100" cy="134" rx="28" ry="14" fill="#f0c27a" opacity="0.82"/>`);
  }
  if (p.pattern === "himalayan") {
    patternBits.push(`<ellipse cx="100" cy="108" rx="11" ry="8" fill="${p.points}"/>`);
    patternBits.push(`<ellipse cx="74" cy="146" rx="10" ry="6" fill="${p.points}"/>`);
    patternBits.push(`<ellipse cx="126" cy="146" rx="10" ry="6" fill="${p.points}"/>`);
  }
  if (p.dutch) {
    patternBits.push(`<path d="M100 58 L90 112 L110 112 Z" fill="#fbf7f2"/>`);
    patternBits.push(`<rect x="76" y="116" width="48" height="18" rx="9" fill="#fbf7f2"/>`);
    patternBits.push(`<ellipse cx="100" cy="86" rx="18" ry="15" fill="#fbf7f2"/>`);
  }
  if (rabbit.heartSpot) {
    patternBits.push(`<path d="M100 76 c-4-6-12-4-12 2 0 6 12 12 12 12s12-6 12-12c0-6-8-8-12-2z" fill="#f4d6de"/>`);
  }
  if (app.stage === "senior") {
    patternBits.push(`<ellipse cx="100" cy="112" rx="13" ry="6" fill="#ddd6ce" opacity="0.75"/>`);
  }

  const earFill = p.pattern === "himalayan" ? p.points : dark;
  const ears = earLop
    ? `
      <g class="ear ear-l">
        <ellipse cx="58" cy="${app.ears === "longlop" ? 122 : 112}" rx="15" ry="${app.ears === "longlop" ? 40 : 28}" fill="${earFill}" transform="rotate(-22 58 96)"/>
        <ellipse cx="58" cy="${app.ears === "longlop" ? 122 : 112}" rx="8" ry="${app.ears === "longlop" ? 30 : 20}" fill="#f4c8cc" transform="rotate(-22 58 96)"/>
      </g>
      <g class="ear ear-r">
        <ellipse cx="142" cy="${app.ears === "longlop" ? 122 : 112}" rx="15" ry="${app.ears === "longlop" ? 40 : 28}" fill="${earFill}" transform="rotate(22 142 96)"/>
        <ellipse cx="142" cy="${app.ears === "longlop" ? 122 : 112}" rx="8" ry="${app.ears === "longlop" ? 30 : 20}" fill="#f4c8cc" transform="rotate(22 142 96)"/>
      </g>`
    : `
      <g class="ear ear-l">
        <ellipse cx="76" cy="${86 - earLen / 2}" rx="13" ry="${earLen / 2}" fill="${earFill}"/>
        <ellipse cx="76" cy="${86 - earLen / 2 + 2}" rx="7" ry="${earLen / 2 - 8}" fill="#f6c9cd"/>
      </g>
      <g class="ear ear-r">
        <ellipse cx="124" cy="${86 - earLen / 2}" rx="13" ry="${earLen / 2}" fill="${earFill}"/>
        <ellipse cx="124" cy="${86 - earLen / 2 + 2}" rx="7" ry="${earLen / 2 - 8}" fill="#f6c9cd"/>
      </g>`;

  const mane =
    app.fur === "mane"
      ? `<ellipse cx="100" cy="94" rx="44" ry="30" fill="${light}"/>
         <ellipse cx="100" cy="96" rx="36" ry="24" fill="${body}"/>`
      : "";

  const furEdge = `<ellipse cx="100" cy="126" rx="${48 + fluff * 10}" ry="${34 + fluff * 7}" fill="${light}" opacity="${0.35 + fluff * 0.25}"/>`;

  const eyes = sleepy
    ? `<path d="M82 86 q8 5 16 0" stroke="#3a2a24" stroke-width="2.4" fill="none" stroke-linecap="round"/>
       <path d="M102 86 q8 5 16 0" stroke="#3a2a24" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="86" cy="86" rx="8.4" ry="9.2" fill="#fff"/>
       <ellipse cx="114" cy="86" rx="8.4" ry="9.2" fill="#fff"/>
       <circle cx="87.2" cy="87.2" r="5.1" fill="${eye}"/>
       <circle cx="115.2" cy="87.2" r="5.1" fill="${eye2}"/>
       <circle cx="89" cy="85.2" r="1.8" fill="#fff"/>
       <circle cx="117" cy="85.2" r="1.8" fill="#fff"/>
       ${
         sad
           ? `<path d="M78 76 q8 -4 16 1" stroke="#6a5048" fill="none" stroke-width="1.6"/>
              <path d="M106 77 q8 -5 16 -1" stroke="#6a5048" fill="none" stroke-width="1.6"/>`
           : `<path d="M78 76 q8 -5 16 0" stroke="#6a5048" fill="none" stroke-width="1.4" opacity="0.55"/>
              <path d="M106 76 q8 -5 16 0" stroke="#6a5048" fill="none" stroke-width="1.4" opacity="0.55"/>`
       }`;

  const mouth = sad
    ? `<path d="M93 108 q7 -3 14 0" stroke="#8a5a52" fill="none" stroke-width="1.7"/>`
    : `<path d="M93 107 q7 5 14 0" stroke="#8a5a52" fill="none" stroke-width="1.7"/>`;

  return `
<svg class="rabbit-svg anim-${anim}" viewBox="0 0 200 190" width="${size}" height="${Math.round(size * 0.95)}" role="img" aria-label="${rabbit.name}">
  <defs>
    <radialGradient id="${gid}-body" cx="40%" cy="30%" r="70%">
      <stop offset="0%" stop-color="${light}"/>
      <stop offset="100%" stop-color="${body}"/>
    </radialGradient>
  </defs>
  <ellipse cx="100" cy="172" rx="50" ry="8" fill="rgba(80,50,30,0.16)"/>
  <g class="bunny-anim">
    <g class="bunny" transform="translate(100 158) scale(${scale.toFixed(3)}) translate(-100 -158)">
      ${ears}
      ${furEdge}
      <ellipse cx="100" cy="128" rx="46" ry="32" fill="url(#${gid}-body)"/>
      <ellipse cx="100" cy="136" rx="28" ry="17" fill="${belly}" opacity="0.88"/>
      ${patternBits.join("")}
      ${spots.join("")}
      <ellipse cx="72" cy="148" rx="13" ry="8" fill="${p.pattern === "himalayan" ? p.points : dark}"/>
      <ellipse cx="128" cy="148" rx="13" ry="8" fill="${p.pattern === "himalayan" ? p.points : dark}"/>
      <ellipse cx="72" cy="150" rx="7" ry="3.5" fill="#f0c2c6" opacity="0.7"/>
      <ellipse cx="128" cy="150" rx="7" ry="3.5" fill="#f0c2c6" opacity="0.7"/>
      ${mane}
      <circle cx="100" cy="90" r="${app.stage === "kit" ? 32 : 30}" fill="url(#${gid}-body)"/>
      <ellipse cx="100" cy="102" rx="18" ry="13" fill="${belly}" opacity="0.5"/>
      <ellipse cx="76" cy="98" rx="8" ry="5" fill="#f0b0b4" opacity="0.6"/>
      <ellipse cx="124" cy="98" rx="8" ry="5" fill="#f0b0b4" opacity="0.6"/>
      ${eyes}
      <ellipse cx="100" cy="100" rx="4.6" ry="3.4" fill="#e08990"/>
      ${mouth}
      <path d="M100 103 v6" stroke="#8a5a52" stroke-width="1.3"/>
      <g class="whiskers" stroke="${shade(body, -55)}" stroke-width="1.1" opacity="0.65">
        <path d="M84 102 H58"/><path d="M84 106 H60"/><path d="M116 102 H142"/><path d="M116 106 H140"/>
      </g>
      ${rabbit.illness ? `<circle cx="132" cy="76" r="3.2" fill="#8aa06a" opacity="0.75"/>` : ""}
      ${rabbit.mutation ? `<circle cx="150" cy="54" r="6" fill="#f2c14e"/><text x="150" y="57.5" text-anchor="middle" font-size="9">✦</text>` : ""}
    </g>
  </g>
</svg>`;
}

export function portraitSvg(rabbit: Rabbit, size = 72): string {
  return rabbitSvg(rabbit, { size, anim: "idle" });
}
