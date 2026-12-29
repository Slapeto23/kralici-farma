import { BREEDS, RARITY_LABEL, SIZE_LABEL, breedById } from "../game/breeds";
import { LOCI, LOCUS_LABEL, colorLabel, formatPair, hiddenCarriers, phenotype } from "../game/genetics";
import { LEVELS, hutchPrice, levelFromXp, xpForCurrent, xpForNext } from "../game/levels";
import {
  applyTime,
  breedBlockReason,
  breedCost,
  buyHay,
  buyNewHutch,
  buyOffer,
  buyPellets,
  claimTask,
  cleanHutch,
  feedRabbit,
  hutchOf,
  illnessLabel,
  inbreedingCoeff,
  litterPreview,
  livingRabbits,
  loadGame,
  newGame,
  npcPrice,
  pedigreeLines,
  petRabbit,
  qualityOf,
  rabbitById,
  renameRabbit,
  resetGame,
  saveGame,
  sellRabbit,
  startBreeding,
  vetRabbit,
  waterRabbit,
  type ActionResult,
} from "../game/state";
import { STAGE_LABEL, formatAge, formatRemain, stageOf } from "../game/time";
import type { DetailTab, GameState, Rabbit, ScreenId } from "../game/types";
import { portraitSvg, rabbitSvg } from "../render/rabbitSvg";

export class GameApp {
  private state: GameState;
  private screen: ScreenId = "farm";
  private selectedId: string | null = null;
  private tab: DetailTab = "care";
  private maleId = "";
  private femaleId = "";
  private toast = "";
  private toastTimer = 0;
  private litterIds: string[] = [];
  private root: HTMLElement;
  private tickHandle = 0;
  private lastRender = 0;

  constructor(root: HTMLElement) {
    this.root = root;
    const loaded = loadGame();
    this.state = loaded ?? newGame();
    const notes = applyTime(this.state, Date.now());
    if (notes.length) this.showToast(notes[0]!);
    saveGame(this.state);
    this.bind();
    this.render();
    this.tickHandle = window.setInterval(() => this.tick(), 1000);
    void this.tickHandle;
    window.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") this.tick();
      else saveGame(this.state);
    });
    window.addEventListener("beforeunload", () => saveGame(this.state));
  }

  private tick(): void {
    const beforePreg = this.state.pregnancies.length;
    const beforeRabbits = this.state.rabbits.length;
    const notes = applyTime(this.state, Date.now());
    if (this.state.rabbits.length > beforeRabbits && beforePreg > this.state.pregnancies.length) {
      this.litterIds = this.state.rabbits.slice(beforeRabbits).map((r) => r.id);
    }
    if (notes.length) this.showToast(notes[0]!);
    saveGame(this.state);
    const active = document.activeElement;
    if (active && (active.tagName === "SELECT" || active.tagName === "INPUT")) return;
    const changed = notes.length > 0 || this.state.rabbits.length !== beforeRabbits || this.state.pregnancies.length !== beforePreg;
    if (!changed && Date.now() - this.lastRender < 5000) return;
    this.render();
  }

  private bind(): void {
    this.root.addEventListener("click", (ev) => {
      const t = (ev.target as HTMLElement).closest("[data-act]") as HTMLElement | null;
      if (!t) return;
      this.onAct(t.dataset.act!, t.dataset);
    });
    this.root.addEventListener("change", (ev) => {
      const t = ev.target as HTMLSelectElement;
      if (t.dataset.act === "pick-male") this.maleId = t.value;
      if (t.dataset.act === "pick-female") this.femaleId = t.value;
      this.render();
    });
  }

  private onAct(act: string, data: DOMStringMap): void {
    const id = data.id ?? "";
    let result: ActionResult | null = null;
    if (act === "nav") {
      this.screen = data.screen as ScreenId;
      this.selectedId = null;
    } else if (act === "open") {
      this.selectedId = id;
      this.tab = "care";
    } else if (act === "back") {
      this.selectedId = null;
    } else if (act === "tab") {
      this.tab = data.tab as DetailTab;
    } else if (act === "feed") result = feedRabbit(this.state, id);
    else if (act === "water") result = waterRabbit(this.state, id);
    else if (act === "clean") result = cleanHutch(this.state, id);
    else if (act === "pet") result = petRabbit(this.state, id);
    else if (act === "vet") result = vetRabbit(this.state, id);
    else if (act === "sell") {
      result = sellRabbit(this.state, id);
      if (result.ok) this.selectedId = null;
    } else if (act === "buy") result = buyOffer(this.state, id);
    else if (act === "hay") result = buyHay(this.state);
    else if (act === "pellets") result = buyPellets(this.state);
    else if (act === "hutch") result = buyNewHutch(this.state);
    else if (act === "breed") result = startBreeding(this.state, this.maleId, this.femaleId);
    else if (act === "claim") result = claimTask(this.state, id);
    else if (act === "welcome") this.state.welcomeSeen = true;
    else if (act === "close-litter") {
      this.litterIds = [];
      this.screen = "farm";
      this.selectedId = null;
    }
    else if (act === "reset") {
      if (confirm("Opravdu smazat farmu a začít znovu?")) {
        resetGame();
        this.state = newGame();
        this.selectedId = null;
        this.screen = "farm";
        this.showToast("Farma začíná znovu.");
      }
    } else if (act === "rename") {
      const name = prompt("Nové jméno králíka", rabbitById(this.state, id)?.name ?? "");
      if (name) result = renameRabbit(this.state, id, name);
    }
    if (result) this.showToast(result.message);
    saveGame(this.state);
    this.render();
  }

  private showToast(message: string): void {
    this.toast = message;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toast = "";
      this.render();
    }, 2400);
  }

  private render(): void {
    this.lastRender = Date.now();
    const level = levelFromXp(this.state.xp);
    const selected = this.selectedId ? rabbitById(this.state, this.selectedId) : undefined;
    this.root.innerHTML = `
      <div class="app-shell">
        <header class="topbar">
          <div class="brand"><strong>Králičí farma</strong><span>Úroveň ${level} · ${livingRabbits(this.state).length} králíků</span></div>
          <div class="pills">
            <div class="pill coins">${this.state.coins} Mrk</div>
            <div class="pill xp">${this.state.xp} XP</div>
          </div>
        </header>
        <main class="screen">
          ${selected ? this.detailView(selected) : this.screenView()}
        </main>
        <nav class="nav">
          ${this.navBtn("farm", "Farma")}
          ${this.navBtn("shop", "Obchod")}
          ${this.navBtn("breed", "Křížení")}
          ${this.navBtn("book", "Sbírka")}
          ${this.navBtn("tasks", "Úkoly")}
        </nav>
        ${this.toast ? `<div class="toast">${escapeHtml(this.toast)}</div>` : ""}
        ${!this.state.welcomeSeen ? this.welcome() : ""}
        ${this.litterIds.length ? this.litterModal() : ""}
      </div>`;
  }

  private navBtn(id: ScreenId, label: string): string {
    return `<button data-act="nav" data-screen="${id}" class="${this.screen === id && !this.selectedId ? "active" : ""}">${label}</button>`;
  }

  private screenView(): string {
    if (this.screen === "shop") return this.shopView();
    if (this.screen === "breed") return this.breedView();
    if (this.screen === "book") return this.bookView();
    if (this.screen === "tasks") return this.tasksView();
    if (this.screen === "more") return this.moreView();
    return this.farmView();
  }

  private farmView(): string {
    const hay = this.state.hay;
    const preg = this.state.pregnancies
      .map((p) => {
        const mom = rabbitById(this.state, p.motherId);
        return mom ? `<div class="muted">${mom.name} je březí · ${formatRemain(p.dueAt - Date.now())}</div>` : "";
      })
      .join("");
    return `
      <section class="farm-hero">
        <h1>Dvůr ušáků</h1>
        <p>Seno ${hay} · Granule ${this.state.pellets} · Volná místa ${this.state.hutches.reduce((n, h) => n + Math.max(0, 2 - h.rabbitIds.length), 0)}</p>
        ${preg}
      </section>
      ${this.state.hutches.map((h) => this.hutchView(h.id)).join("")}
      <div class="panel">
        <div class="btn-row">
          <button class="btn secondary" data-act="hutch">Koupit králíkárnu (${hutchPrice(this.state.hutches.length)} Mrk)</button>
          <button class="btn secondary" data-act="nav" data-screen="more">Nastavení</button>
        </div>
      </div>
      <div class="panel">
        <h2>Deník farmy</h2>
        ${this.state.log.slice(0, 6).map((l) => `<div class="log-item">${escapeHtml(l.text)}</div>`).join("")}
      </div>`;
  }

  private hutchView(hutchId: string): string {
    const h = this.state.hutches.find((x) => x.id === hutchId)!;
    const rabbits = h.rabbitIds.map((id) => rabbitById(this.state, id)).filter((r): r is Rabbit => !!r);
    const slots = [0, 1].map((i) => rabbits[i] ? this.bunnyCard(rabbits[i]!) : `<div class="bunny-card empty">Volné místo</div>`).join("");
    const extra = rabbits.slice(2).map((r) => this.bunnyCard(r)).join("");
    return `
      <section class="hutch">
        <div class="hutch-head">
          <strong>${escapeHtml(h.name)}</strong>
          <button class="btn secondary" data-act="clean" data-id="${h.id}">Vyčistit · ${Math.round(h.cleanliness)}</button>
        </div>
        <div class="stat"><div class="bar clean"><span style="width:${h.cleanliness}%"></span></div></div>
        <div class="hutch-grid">${slots}${extra}</div>
      </section>`;
  }

  private bunnyCard(r: Rabbit): string {
    const stage = stageOf(r, Date.now());
    return `
      <button class="bunny-card" data-act="open" data-id="${r.id}">
        ${rabbitSvg(r, { size: 120 })}
        <div class="name">${escapeHtml(r.name)} ${r.sex === "m" ? "♂" : "♀"}</div>
        <div class="meta">${breedById(r.breedId).name} · ${STAGE_LABEL[stage]}</div>
        <div class="need-row">
          ${needDot(r.hunger)}${needDot(r.thirst)}${needDot(r.happiness)}${needDot(r.health)}
        </div>
      </button>`;
  }

  private detailView(r: Rabbit): string {
    const p = phenotype(r.genes);
    const hutch = hutchOf(this.state, r);
    const stage = stageOf(r, Date.now());
    return `
      <button class="btn secondary" data-act="back">← Zpět na farmu</button>
      <section class="panel detail-hero">
        ${rabbitSvg(r, { size: 176, anim: r.happiness > 80 ? "binky" : "idle" })}
        <h2>${escapeHtml(r.name)} ${r.sex === "m" ? "♂" : "♀"}</h2>
        <div class="muted">${breedById(r.breedId).name} · ${STAGE_LABEL[stage]} · ${formatAge(r, Date.now())}</div>
        <div>${escapeHtml(p.name)}</div>
        ${r.illness ? `<div class="rarity vzacne">${illnessLabel(r.illness)}</div>` : ""}
        <button class="btn secondary" data-act="rename" data-id="${r.id}">Přejmenovat</button>
      </section>
      <div class="tabs">
        <button data-act="tab" data-tab="care" class="${this.tab === "care" ? "active" : ""}">Péče</button>
        <button data-act="tab" data-tab="genes" class="${this.tab === "genes" ? "active" : ""}">Geny</button>
        <button data-act="tab" data-tab="pedigree" class="${this.tab === "pedigree" ? "active" : ""}">Rodokmen</button>
      </div>
      ${this.tab === "care" ? this.careTab(r, hutch?.cleanliness ?? 0, hutch?.id ?? "") : ""}
      ${this.tab === "genes" ? this.genesTab(r) : ""}
      ${this.tab === "pedigree" ? this.pedigreeTab(r) : ""}
    `;
  }

  private careTab(r: Rabbit, clean: number, hutchId: string): string {
    return `
      <section class="panel">
        <div class="btn-row" style="margin-bottom:10px">
          <button class="btn" data-act="feed" data-id="${r.id}">Nakrmit</button>
          <button class="btn water" data-act="water" data-id="${r.id}">Napojit</button>
          <button class="btn leaf" data-act="pet" data-id="${r.id}">Pohladit</button>
          <button class="btn secondary" data-act="clean" data-id="${hutchId}">Vyčistit</button>
          <button class="btn secondary" data-act="vet" data-id="${r.id}">Veterinář</button>
          <button class="btn danger" data-act="sell" data-id="${r.id}">Prodat</button>
        </div>
        ${statBar("Hlad", r.hunger, "hunger")}
        ${statBar("Voda", r.thirst, "thirst")}
        ${statBar("Štěstí", r.happiness, "happy")}
        ${statBar("Zdraví", r.health, "health")}
        ${statBar("Čistota kotce", clean, "clean")}
        ${statBar("Energie", r.energy, "")}
        <p class="muted">Kvalita ${qualityOf(r)} · Výkup ${npcPrice(r)} Mrk · Povaha podle péče</p>
      </section>`;
  }

  private genesTab(r: Rabbit): string {
    const hidden = hiddenCarriers(r.genes);
    return `
      <section class="panel">
        <h2>Genotyp</h2>
        <table class="gene-table">
          ${LOCI.map((l) => `<tr><td>${LOCUS_LABEL[l]}</td><td><strong>${formatPair(r.genes[l])}</strong></td></tr>`).join("")}
        </table>
        <p class="muted">${hidden.length ? "Skryté vlohy: " + hidden.join(", ") : "Žádné skryté recesivní vlohy navíc."}</p>
        ${r.mutation ? `<p>Mutace: ${escapeHtml(r.mutation)}</p>` : ""}
        <p class="muted">Zdraví ${r.stats.healthGene} · Plodnost ${r.stats.fertility} · Srst ${r.stats.coat} · Růst ${r.stats.growth} · Přítulnost ${r.stats.affection}</p>
      </section>`;
  }

  private pedigreeTab(r: Rabbit): string {
    return `
      <section class="panel">
        <h2>Rodokmen</h2>
        ${pedigreeLines(this.state, r).map((l) => `<div class="log-item"><strong>${l.role}:</strong> ${escapeHtml(l.label)}</div>`).join("")}
      </section>`;
  }

  private shopView(): string {
    const level = levelFromXp(this.state.xp);
    return `
      <section class="panel">
        <h2>Obchod</h2>
        <p class="muted">Nabídka se obnoví za ${formatRemain(this.state.shopRefreshAt - Date.now())}. Úroveň ${level} odemyká další plemena.</p>
        <div class="btn-row">
          <button class="btn" data-act="hay">Seno 10 Mrk (+4)</button>
          <button class="btn secondary" data-act="pellets">Granule 25 Mrk (+3)</button>
        </div>
      </section>
      <div class="shop-grid">
        ${this.state.shopRabbits.map((o) => {
          const b = breedById(o.rabbit.breedId);
          return `<article class="shop-card">
            ${portraitSvg(o.rabbit, 96)}
            <div class="rarity ${b.rarity}">${RARITY_LABEL[b.rarity]}</div>
            <strong>${escapeHtml(o.rabbit.name)}</strong>
            <div class="muted">${b.name} · ${o.rabbit.sex === "m" ? "samec" : "samice"}</div>
            <div class="muted">${phenotype(o.rabbit.genes).name}</div>
            <div>${o.price} Mrk</div>
            <button class="btn" data-act="buy" data-id="${o.id}">Koupit</button>
          </article>`;
        }).join("")}
      </div>
      <section class="panel">
        <h2>Plemena v obchodě</h2>
        ${BREEDS.map((b) => `<div class="log-item">${b.unlockLevel <= level ? "✓" : "🔒 úroveň " + b.unlockLevel} · ${b.name} · ${RARITY_LABEL[b.rarity]} · ${SIZE_LABEL[b.size]} · ${b.price} Mrk</div>`).join("")}
      </section>`;
  }

  private breedView(): string {
    const now = Date.now();
    const males = livingRabbits(this.state).filter((r) => r.sex === "m");
    const females = livingRabbits(this.state).filter((r) => r.sex === "f");
    const male = rabbitById(this.state, this.maleId);
    const female = rabbitById(this.state, this.femaleId);
    const reason = this.maleId && this.femaleId ? breedBlockReason(this.state, this.maleId, this.femaleId, now) : "Vyber pár.";
    const f = male && female ? inbreedingCoeff(this.state, male, female) : 0;
    return `
      <section class="panel">
        <h2>Křížení</h2>
        <p class="muted">Dospělí králíci, březost asi 40 sekund. Skryté geny se ukážou na mláďatech.</p>
        <label>Samec</label>
        <select class="select" data-act="pick-male">
          <option value="">Vyber samce</option>
          ${males.map((r) => `<option value="${r.id}" ${this.maleId === r.id ? "selected" : ""}>${escapeHtml(r.name)} · ${STAGE_LABEL[stageOf(r, now)]} · ${breedById(r.breedId).name}</option>`).join("")}
        </select>
        <label>Samice</label>
        <select class="select" data-act="pick-female">
          <option value="">Vyber samici</option>
          ${females.map((r) => `<option value="${r.id}" ${this.femaleId === r.id ? "selected" : ""}>${escapeHtml(r.name)} · ${STAGE_LABEL[stageOf(r, now)]} · ${breedById(r.breedId).name}</option>`).join("")}
        </select>
        ${male ? `<div class="shop-card">${portraitSvg(male, 90)}<div>${escapeHtml(male.name)} · ${phenotype(male.genes).name}</div></div>` : ""}
        ${female ? `<div class="shop-card">${portraitSvg(female, 90)}<div>${escapeHtml(female.name)} · ${phenotype(female.genes).name}</div></div>` : ""}
        ${male && female ? `<p>Odhad vrhu: ${litterPreview(female, male)} mláďat · Cena ${breedCost(male)} Mrk · Příbuznost ${(f * 100).toFixed(1)} %</p>` : ""}
        ${f >= 0.125 ? `<p class="rarity vzacne">Příbuzenská plemenitba sníží zdraví a velikost vrhu.</p>` : ""}
        <p class="muted">${reason ?? "Pár je připravený."}</p>
        <button class="btn" data-act="breed" ${reason ? "disabled" : ""}>Spojit pár</button>
      </section>
      <section class="panel">
        <h2>Březí samice</h2>
        ${this.state.pregnancies.length === 0 ? `<p class="muted">Žádná březost.</p>` : this.state.pregnancies.map((p) => {
          const mom = rabbitById(this.state, p.motherId);
          return `<div class="log-item">${mom ? escapeHtml(mom.name) : "?"} · porod za ${formatRemain(p.dueAt - now)}</div>`;
        }).join("")}
      </section>`;
  }

  private bookView(): string {
    return `
      <section class="panel">
        <h2>Králičí sbírka</h2>
        <p class="muted">Objevená plemena ${this.state.discoveredBreeds.length} · barvy ${this.state.discoveredColors.length}</p>
      </section>
      <div class="book-grid">
        ${BREEDS.map((b) => {
          const known = this.state.discoveredBreeds.includes(b.id);
          return `<article class="book-card">
            <div class="rarity ${b.rarity}">${RARITY_LABEL[b.rarity]}</div>
            <strong>${known ? b.name : "???"}</strong>
            <div class="muted">${known ? b.trait : "Zatím neobjeveno"}</div>
          </article>`;
        }).join("")}
      </div>
      <section class="panel">
        <h2>Barvy a vzory</h2>
        ${this.state.discoveredColors.map((c) => `<div class="log-item">${escapeHtml(colorLabel(c))}</div>`).join("") || `<p class="muted">Zatím nic.</p>`}
      </section>`;
  }

  private tasksView(): string {
    const level = levelFromXp(this.state.xp);
    const next = xpForNext(level);
    const cur = xpForCurrent(level);
    const span = Math.max(1, next - cur);
    const pct = Math.min(100, ((this.state.xp - cur) / span) * 100);
    return `
      <section class="panel">
        <h2>Denní úkoly</h2>
        ${this.state.dailyTasks.map((t) => `
          <div class="panel" style="box-shadow:none;border:1px solid #f0e2d2">
            <strong>${t.title}</strong>
            <div class="muted">${t.detail}</div>
            <div class="muted">${t.progress}/${t.target} · ${t.rewardCoins} Mrk</div>
            <button class="btn leaf" data-act="claim" data-id="${t.id}" ${t.claimed || t.progress < t.target ? "disabled" : ""}>${t.claimed ? "Vybráno" : "Vzít odměnu"}</button>
          </div>`).join("")}
      </section>
      <section class="panel">
        <h2>Postup</h2>
        <div class="bar"><span style="width:${pct}%"></span></div>
        <p class="muted">Úroveň ${level} · další na ${next} XP</p>
        ${LEVELS.map((l) => `<div class="log-item">${l.level <= level ? "✓" : "·"} ${l.level}. ${l.unlock}</div>`).join("")}
      </section>`;
  }

  private moreView(): string {
    return `
      <section class="panel">
        <h2>Nastavení</h2>
        <p class="muted">Hra se ukládá sama do tohoto prohlížeče. Offline postup se dopočítá po návratu, nejvýš za 8 hodin. Potřeby při nepřítomnosti neklesnou pod 20.</p>
        <p>Prodáno: ${this.state.totalSold} · Vrhy: ${this.state.totalLitters} · Čištění: ${this.state.totalCleans}</p>
        <button class="btn danger" data-act="reset">Smazat uloženou hru</button>
      </section>`;
  }

  private welcome(): string {
    return `
      <div class="modal">
        <div class="panel">
          <h2>Vítej na Králičí farmě</h2>
          <p>Máš Bobíka a Bělku. Krm je, napájej, čisti kotce a mažli se. Až budou připravení, spoj je v záložce Křížení. Přebytečné králíky prodáš z detailu.</p>
          <p class="muted">Čas je v první verzi zrychlený, aby šlo vrh vidět během chvilky.</p>
          <button class="btn" data-act="welcome">Jdeme na to</button>
        </div>
      </div>`;
  }

  private litterModal(): string {
    const kits = this.litterIds.map((id) => rabbitById(this.state, id)).filter((r): r is Rabbit => !!r);
    return `
      <div class="modal">
        <div class="panel">
          <h2>Narodil se vrh!</h2>
          <div class="litter-reveal">
            ${kits.map((k) => `<div class="shop-card">${portraitSvg(k, 88)}<strong>${escapeHtml(k.name)}</strong><div class="muted">${phenotype(k.genes).name}</div>${k.mutation ? `<div class="rarity vzacne">${escapeHtml(k.mutation)}</div>` : ""}</div>`).join("")}
          </div>
          <button class="btn" data-act="close-litter">Prohlédnout farmu</button>
        </div>
      </div>`;
  }
}

function statBar(label: string, value: number, cls: string): string {
  return `<div class="stat"><label><span>${label}</span><span>${Math.round(value)}</span></label><div class="bar ${cls}"><span style="width:${clampPct(value)}%"></span></div></div>`;
}
function clampPct(n: number): number {
  return Math.max(0, Math.min(100, n));
}
function needDot(n: number): string {
  const cls = n >= 60 ? "ok" : n >= 35 ? "warn" : "bad";
  return `<span class="dot ${cls}"></span>`;
}
function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
