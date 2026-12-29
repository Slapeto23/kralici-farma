import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { inheritGenes, isLethalDwarf, phenotype } from "./genetics";
import { mulberry32 } from "./rng";
import type { Genes } from "./types";

function genes(p: Partial<Genes>): Genes {
  return {
    A: ["a", "a"],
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
    ...p,
  };
}

describe("phenotype", () => {
  it("černá jednobarevná", () => {
    assert.equal(phenotype(genes({})).name, "černá jednobarevná");
  });
  it("modrá z ředění", () => {
    assert.equal(phenotype(genes({ D: ["d", "d"] })).name, "modrá jednobarevná");
  });
  it("lilová z čokolády a ředění", () => {
    assert.equal(phenotype(genes({ B: ["b", "b"], D: ["d", "d"] })).name, "lilová jednobarevná");
  });
  it("albín přebije barvu", () => {
    assert.match(phenotype(genes({ C: ["c", "c"] })).name, /albín/);
  });
  it("himalájský", () => {
    assert.match(phenotype(genes({ C: ["ch", "ch"] })).name, /himalájský/);
  });
  it("strakatost En/en", () => {
    assert.match(phenotype(genes({ En: ["En", "en"] })).name, /strakatá/);
  });
  it("dw/dw je letální", () => {
    assert.equal(isLethalDwarf(genes({ Dw: ["dw", "dw"] })), true);
  });
});

describe("dědičnost", () => {
  it("potomek bere alely od obou rodičů", () => {
    const mom = genes({ B: ["b", "b"] });
    const dad = genes({ B: ["B", "B"] });
    const rng = mulberry32(1);
    const child = inheritGenes(mom, dad, rng);
    assert.ok(child.B.includes("B"));
    assert.ok(child.B.includes("b"));
  });
});
