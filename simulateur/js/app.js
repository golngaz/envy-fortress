/* =============================================================================
 *  APP  —  interface du simulateur de combat
 * ===========================================================================*/
(function () {
  "use strict";

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const esc = s => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const num = (v, f) => { const n = parseInt(v, 10); return isNaN(n) ? f : n; };

  let editId = null;        // id du combattant en cours d'édition (modale), sinon null
  const expandedPassifs = new Set(); // fiches PJ dont le passif de classe est déplié
  let lastResSig = null;             // signature de la zone de résolution (anti-rebuild)

  /* ------------------------------------------------------------------ Tabs */
  function initTabs() {
    $$(".tab").forEach(t => t.addEventListener("click", () => {
      if (!t.dataset.view) return;          // lien externe (ex. page Tests) → navigation normale
      $$(".tab").forEach(x => x.classList.remove("active"));
      $$(".view").forEach(v => v.classList.remove("active"));
      t.classList.add("active");
      $("#view-" + t.dataset.view).classList.add("active");
      if (t.dataset.view === "cartes") renderCartes();
    }));

    // deep-link : ouvrir directement un onglet via l'URL (ex. index.html#outils)
    const vueDemandee = location.hash.replace("#", "");
    const ongletDemande = $(`.tab[data-view="${vueDemandee}"]`);

    if (ongletDemande) ongletDemande.click();
  }

  /* =================================================================== HELPERS */
  function sortById(id) { return (window.DB.sorts || []).find(s => s.id === id); }
  function armeById(id) { return (window.DB.armes || []).find(a => a.id === id); }
  function classeById(id) { return (window.DB.classes || []).find(k => k.id === id); }

  function equippedSorts(c) {
    return ((c.loadout && c.loadout.sorts) || []).map(sortById).filter(Boolean);
  }

  /* =================================================================== COMBAT */
  function statLine(c) {
    const s = Store.statsOf(c), d = Store.deriveOf(c);
    return Rules.STATS.map(k =>
      `<span class="stat-chip" title="${k}"><b>${k}</b> ${s[k]} <i>(${Rules.fmtMod(d.mods[k])})</i></span>`
    ).join("");
  }

  /* ---- piste de jetons (durées) ---- */
  function tokenJetonMeta(id) {
    return (window.DB.jetons || []).find(x => x.id === id) || { icone: "●", nom: id, couleur: "#888" };
  }
  function tokenCellChips(c, where) {
    const bag = where === "P" ? (c.tokensPerm || {}) : ((c.tokensTrack || {})[String(where)] || {});
    const ids = Object.keys(bag);
    if (!ids.length) return "";
    return ids.map(id => {
      const j = tokenJetonMeta(id);
      return `<span class="tok-chip ${j.negatif?'neg':'pos'}" style="--tk:${j.couleur}" title="${esc(j.nom)} — ${esc(j.desc||'')}">
        <button class="tok-dn" data-id="${c.id}" data-jeton="${id}" data-where="${where}">−</button>
        <span class="tok-ico">${j.icone}</span><span class="tok-n">${bag[id]}</span>
        <button class="tok-up" data-id="${c.id}" data-jeton="${id}" data-where="${where}">+</button>
      </span>`;
    }).join("");
  }
  function tokenTrack(c) {
    let cols = `<div class="dur-col perm"><span class="dur-h">P</span><div class="dur-cell">${tokenCellChips(c,"P")}</div></div>`;
    for (let d = 1; d <= Store.MAX_DUR; d++) {
      cols += `<div class="dur-col"><span class="dur-h">${d}</span><div class="dur-cell">${tokenCellChips(c,d)}</div></div>`;
    }
    const jetonOpts = (window.DB.jetons || []).map(j =>
      `<option value="${j.id}">${j.icone} ${esc(j.nom)}</option>`).join("");
    let durOpts = `<option value="P">Perm.</option>`;
    for (let d = 1; d <= Store.MAX_DUR; d++) durOpts += `<option value="${d}"${d===2?' selected':''}>${d} tour(s)</option>`;
    return `
      <div class="cbt-tokens">
        <div class="tok-track-head">
          <span class="tok-label">Jetons par durée</span>
          <button class="tok-shift" data-id="${c.id}" title="Chaque jeton perd 1 tour (ceux à 0 expirent)">⬇️ −1 tour</button>
        </div>
        <div class="dur-track">${cols}</div>
        <div class="tok-addline">
          <select class="tok-sel-jeton" data-id="${c.id}">${jetonOpts}</select>
          <select class="tok-sel-dur" data-id="${c.id}">${durOpts}</select>
          <button class="tok-place" data-id="${c.id}">+ poser</button>
        </div>
      </div>`;
  }

  /* ---- équipement / passif ---- */
  function loadoutSummary(c) {
    if (c.kind === "pj") {
      const s = equippedSorts(c).map(x => esc(x.nom)).join(", ") || "—";
      const def = c.loadout && c.loadout.defense ? (sortById(c.loadout.defense)||{}).nom : null;
      const sh = c.loadout && c.loadout.shell ? (sortById(c.loadout.shell)||{}).nom : null;
      const arme = c.armeId ? (armeById(c.armeId)||{}).nom : null;
      return `<div class="equip-sum">
        <span>🗡️ ${arme?esc(arme):'—'}</span>
        <span>✨ ${s}</span>
        <span>🛡️ ${def?esc(def):'—'}</span>
        <span>🎮 ${sh?esc(sh):'—'}</span></div>`;
    }
    const attaques = attaquesDuMonstre(c).map(carte => esc(carte.nom)).join(", ") || "—";
    const defense = defenseDuMonstre(c);
    return `<div class="equip-sum">
      <span>⚔️ ${attaques}</span>
      <span>🛡️ ${defense?esc(defense.nom):'—'}</span></div>
      ${c.passif?`<div class="mob-passif">★ Passif : ${esc(c.passif)}</div>`:''}`;
  }

  /* ---- panneau de choix d'action (inline) ---- */
  function chooserPanel(c) {
    const ch = Store.get().chooser;
    if (!ch || ch.id !== c.id) return "";
    if (ch.type === "sort") {
      const list = equippedSorts(c);
      if (!list.length) return `<div class="chooser">Aucun sort équipé. <b>⚙ Équipement</b> pour en ajouter.<button class="ch-cancel">✕</button></div>`;
      return `<div class="chooser"><span class="ch-h">Choisir un sort :</span>
        ${list.map(s => `<button class="ch-sort" data-id="${c.id}" data-sort="${s.id}">${esc(s.nom)} <em>${esc(s.pa)} PA</em></button>`).join("")}
        <button class="ch-cancel">✕</button></div>`;
    }
    if (ch.type === "mob-atk") {
      const list = attaquesDuMonstre(c);
      if (!list.length) return `<div class="chooser">Aucune carte d'attaque. <b>⚙</b> pour en équiper.<button class="ch-cancel">✕</button></div>`;
      return `<div class="chooser"><span class="ch-h">Choisir une attaque :</span>
        ${list.map((a,i) => `<button class="ch-mobatk" data-id="${c.id}" data-i="${i}">${esc(a.nom)}</button>`).join("")}
        <button class="ch-dice" data-id="${c.id}" title="Tirage aléatoire">🎲 hasard</button>
        <button class="ch-cancel">✕</button></div>`;
    }
    return "";
  }

  function actionRow(c) {
    if (c.blocked) {
      return `<div class="cbt-actions blocked-note">⛔ Bloqué — hors combat, ne peut pas agir.</div>`;
    }

    if (c.kind === "pj") {
      return `<div class="cbt-actions">
        <button class="act" data-id="${c.id}" data-act="pa1">+1 PA</button>
        <button class="act" data-id="${c.id}" data-act="concentre">🧠 +2</button>
        <button class="act primary-act" data-id="${c.id}" data-act="sort">✨ Sort</button>
        <button class="act" data-id="${c.id}" data-act="attaque">🗡️ Attaquer</button>
        <button class="act" data-id="${c.id}" data-act="defense">🛡️ Défense</button>
        <button class="act" data-id="${c.id}" data-act="shell">🎮 Shell</button>
        <button class="act" data-id="${c.id}" data-act="potion">🧪</button>
      </div>`;
    }
    return `<div class="cbt-actions">
      <button class="act primary-act" data-id="${c.id}" data-act="mob-atk">⚔️ Attaque</button>
      <button class="act" data-id="${c.id}" data-act="mob-def">🛡️ Défense</button>
    </div>`;
  }

  function classePassifHtml(classe) {
    return `<div class="mob-passif pj">
      ${classe.desc?`<em>${esc(classe.desc)}</em><br>`:''}
      ${(classe.passifs||[]).map(p=>`★ ${esc(p)}`).join("<br>")}</div>`;
  }

  function combatantCard(c, isActive) {
    const d = Store.deriveOf(c);
    const pvPct = Math.max(0, Math.min(100, Math.round(100 * c.pv / Math.max(1, c.pvMax))));
    const low = c.pv <= 0 ? "ko" : (pvPct <= 50 ? "warn" : "");
    const isPJ = c.kind === "pj";
    const classe = isPJ ? classeById(c.classeId) : null;
    const sub = isPJ
      ? `<button class="cbt-sub cbt-class" data-id="${c.id}" title="Voir le passif de classe">${classe?esc(classe.nom):''} · niv ${c.level||1} ⓘ</button>`
      : `<span class="cbt-sub">Monstre · niv ${c.level||1}</span>`;

    const blockTitle = c.blocked
      ? "Débloquer"
      : "Bloquer : hors combat / ne peut pas agir";

    return `
    <div class="combatant ${c.kind} ${isActive?'active':''} ${c.pv<=0?'down':''} ${c.blocked?'blocked':''}" data-id="${c.id}">
      <div class="cbt-head">
        <span class="kind-badge ${c.kind}">${c.kind==='pj'?'PJ':'PNJ'}</span>
        <input class="cbt-name" data-id="${c.id}" value="${esc(c.name)}" />
        ${sub}
        <button class="icon-btn block ${c.blocked?'on':''}" data-id="${c.id}" title="${blockTitle}" aria-pressed="${c.blocked?'true':'false'}">⛔</button>
        <button class="icon-btn dup" data-id="${c.id}" title="Dupliquer">⧉</button>
        <button class="icon-btn save" data-id="${c.id}" title="Enregistrer dans la bibliothèque">💾</button>
        <button class="icon-btn edit" data-id="${c.id}" title="Éditer / équipement">⚙</button>
        <button class="icon-btn del" data-id="${c.id}" title="Retirer">✕</button>
      </div>

      <div class="cbt-stats">${statLine(c)}</div>
      <div class="cbt-move">🌀 Déplacement / tour&nbsp;: <b>${d.cases}</b> case(s) + <b>${d.tours}</b> tour(s)
        <span class="muted tiny">(soit ${d.casesABS} case${d.casesABS>1?'s':''})</span></div>
      ${isPJ && classe && expandedPassifs.has(c.id) ? classePassifHtml(classe) : ''}
      ${loadoutSummary(c)}

      <div class="cbt-resources">
        <div class="res pv ${low}">
          <label>❤️ PV</label>
          <button class="res-dn" data-id="${c.id}" data-res="pv" data-d="-1">−</button>
          <input class="res-val" data-id="${c.id}" data-res="pv" value="${c.pv}" />
          <span class="res-max">/ <input class="res-max-in" data-id="${c.id}" data-res="pvMax" value="${c.pvMax}"/></span>
          <button class="res-up" data-id="${c.id}" data-res="pv" data-d="1">+</button>
          <button class="res-heal" data-id="${c.id}" title="PV au max">⟳</button>
          <div class="pv-bar"><span style="width:${pvPct}%"></span></div>
        </div>
        ${isPJ ? `
        <div class="res pa">
          <label>⚡ PA</label>
          <button class="res-dn" data-id="${c.id}" data-res="pa" data-d="-1">−</button>
          <input class="res-val" data-id="${c.id}" data-res="pa" value="${c.pa}" />
          <button class="res-up" data-id="${c.id}" data-res="pa" data-d="1">+</button>
        </div>
        <div class="res shell">
          <label>🎮 Shell</label>
          <button class="res-dn" data-id="${c.id}" data-res="shell" data-d="-1">−</button>
          <input class="res-val" data-id="${c.id}" data-res="shell" value="${c.shell}" />
          <span class="res-max">/10</span>
          <button class="res-up" data-id="${c.id}" data-res="shell" data-d="1">+</button>
        </div>` : ``}
      </div>

      ${tokenTrack(c)}
      ${actionRow(c)}
      ${chooserPanel(c)}
    </div>`;
  }

  /* ------------------------------------------------------------- Résolution */
  function buildCardEl(owner, cardType, ref) {
    if (cardType === "sort" || cardType === "defense" || cardType === "shell") {
      const s = sortById(ref); return s ? Cards.sortCard(s) : msgCard("Aucun sort équipé");
    }
    if (cardType === "arme") { const a = armeById(ref); return a ? Cards.armeCard(a) : msgCard("Aucune arme équipée"); }
    if (cardType === "mob-atk") {
      const carte = attaquesDuMonstre(owner)[ref];
      return carte ? Cards.mobCard(carte, "attaque") : msgCard("—");
    }

    if (cardType === "mob-def") {
      const carte = defenseDuMonstre(owner);
      return carte ? Cards.mobCard(carte, "defense") : msgCard("Pas de défense");
    }
    return msgCard("—");
  }
  function msgCard(txt) {
    const el = document.createElement("div");
    el.className = "carte-msg"; el.textContent = txt; return el;
  }
  function targetDefenseEl(t) {
    if (t.kind === "pj") {
      const id = t.loadout && t.loadout.defense;
      const s = sortById(id);
      return s ? Cards.sortCard(s) : msgCard(esc(t.name) + " : pas de défense équipée");
    }
    const defense = defenseDuMonstre(t);
    return defense ? Cards.mobCard(defense, "defense") : msgCard(esc(t.name) + " : pas de défense");
  }

  /** Signature de l'état de résolution : si elle n'a pas changé, on ne reconstruit
   *  pas la zone (sinon une carte retournée se remet sur le recto et les
   *  animations redémarrent à chaque clic). */
  function resSignature(r) {
    if (!r) return "none";
    const att = Store.find(r.attackerId);
    const parts = [r.attackerId, r.cardType, r.cardId, r.needTarget ? 1 : 0,
      r.aoe ? 1 : 0, (r.targets || []).join(","), att ? att.name : ""];
    if (r.needTarget) {
      parts.push(Store.get().combatants.map(c => c.id + ":" + c.name + ":" + c.kind).join("|"));
    } else {
      (r.targets || []).forEach(id => {
        const t = Store.find(id);
        if (t) {
          const def = t.kind === "pj" ? (t.loadout && t.loadout.defense) : (t.defense && t.defense.nom);
          parts.push(id + ":" + t.name + ":" + def);
        }
      });
    }
    return parts.join("§");
  }

  /* ---- bloc « Résoudre » : on note à la main ce que l'action a réellement coûté.
   *      Rien n'est déduit automatiquement (ni PV, ni PA) : à la table, le coût
   *      d'un sort comme ses dégâts dépendent du jet. ---- */

  /** Une ligne de saisie (PV / PA) pour un combattant impliqué dans l'action. */
  function ligneDePertes(combattant, role) {
    return `
      <div class="res-loss-row">
        <span class="res-loss-name">${esc(combattant.name)} <em>${esc(role)}</em></span>
        <label class="res-loss-field">PV
          <input class="res-loss" type="number" step="1" placeholder="0"
                 data-id="${combattant.id}" data-champ="pv"
                 title="PV perdus par ${esc(combattant.name)} (un nombre négatif en fait gagner)"/>
        </label>
        <label class="res-loss-field">PA
          <input class="res-loss" type="number" step="1" placeholder="0"
                 data-id="${combattant.id}" data-champ="pa"
                 title="PA perdus par ${esc(combattant.name)} (un nombre négatif en fait gagner)"/>
        </label>
      </div>`;
  }

  /** Formulaire complet : l'acteur, puis chaque cible. Tous les champs sont facultatifs. */
  function blocDeResolution(acteur, resolution) {
    const typesDeDefense = ["defense", "mob-def"];
    let roleDeLActeur = "attaquant";

    if (typesDeDefense.indexOf(resolution.cardType) >= 0) roleDeLActeur = "défenseur";

    const cibles = (resolution.targets || []).map(Store.find).filter(Boolean)
      .filter(cible => cible.id !== acteur.id);
    const lignes = [ligneDePertes(acteur, roleDeLActeur)]
      .concat(cibles.map(cible => ligneDePertes(cible, "cible")));

    return `
      <div class="res-apply">
        <div class="res-cap">Résoudre — PV et PA réellement perdus (facultatif ; un nombre négatif en fait gagner)</div>
        <div class="res-losses">${lignes.join("")}</div>
        <button id="res-apply" class="btn primary">✅ Résoudre</button>
      </div>`;
  }

  function renderResolution() {
    const zone = $("#reszone");
    const r = Store.get().resolution;
    const sig = resSignature(r);
    if (sig === lastResSig) return;     // inchangé → préserve flip + animations
    lastResSig = sig;
    if (!r) { zone.innerHTML = ""; zone.classList.remove("open"); return; }
    zone.classList.add("open");
    const attacker = Store.find(r.attackerId);
    if (!attacker) { Store.clearResolution(); zone.innerHTML = ""; return; }

    // le formulaire n'apparaît qu'une fois la ou les cibles choisies
    let blocResoudre = "";

    if (!r.needTarget) blocResoudre = blocDeResolution(attacker, r);

    zone.innerHTML = `
      <div class="res-head">
        <span class="res-title">Résolution — <b>${esc(attacker.name)}</b></span>
        <button id="res-clear" class="btn ghost">✕ Effacer</button>
      </div>
      <div class="res-body">
        <div class="res-side attacker"><div class="res-cap">Attaquant · ${esc(attacker.name)}</div><div class="res-slot" id="res-atk-card"></div></div>
        <div class="res-arrow">⚔️ ➜ 🛡️</div>
        <div class="res-side target" id="res-target-side"></div>
      </div>
      ${blocResoudre}`;

    // carte attaquant
    $("#res-atk-card").appendChild(buildCardEl(attacker, r.cardType, r.cardId));

    const tside = $("#res-target-side");
    if (r.needTarget) {
      tside.innerHTML = `<div class="res-cap">Choisir une cible :</div><div class="target-buttons" id="target-buttons"></div>`;
      const tb = $("#target-buttons");
      Store.get().combatants.forEach(t => {
        if (t.id === attacker.id) return;
        const b = document.createElement("button");
        b.className = "tgt-btn " + t.kind;
        b.textContent = t.name;
        b.dataset.target = t.id;
        tb.appendChild(b);
      });
      const oppSide = attacker.kind === "pj" ? "monstre" : "pj";
      const aoe = document.createElement("button");
      aoe.className = "tgt-btn aoe";
      aoe.textContent = "💥 AOE équipe adverse";
      aoe.dataset.aoe = oppSide;
      tb.appendChild(aoe);
      const none = document.createElement("button");
      none.className = "tgt-btn none"; none.textContent = "Sans cible"; none.dataset.none = "1";
      tb.appendChild(none);
    } else {
      const tgts = (r.targets || []).map(Store.find).filter(Boolean);
      // Règle (cf. gameplay/Combat.md) : la défense se déclenche selon la CIBLE.
      // Un sort de zone n'en déclenche aucune ; un sort qui ne vise pas un
      // adversaire (soin, renfort, sort sur soi) non plus.
      const acteurSeDefend = ["defense", "mob-def"].indexOf(r.cardType) >= 0;

      if (!tgts.length) {
        tside.innerHTML = `<div class="res-cap">Aucune cible</div>`;
      } else if (r.aoe) {
        tside.innerHTML = `<div class="res-cap">💥 AOE — ${tgts.map(t=>esc(t.name)).join(", ")}</div>`;
        tside.appendChild(msgCard("Sort de zone : aucune cible ne résout sa compétence de défense. Les JdS éventuels du sort restent dus."));
      } else {
        tside.innerHTML = `<div class="res-cap">Défense de ${tgts.map(t=>esc(t.name)).join(", ")}</div><div class="res-defs" id="res-defs"></div>`;
        const dd = $("#res-defs");
        tgts.forEach(t => {
          const wrap = document.createElement("div");
          wrap.className = "res-def-item";
          const cap = document.createElement("div");
          cap.className = "res-def-name"; cap.textContent = t.name + (t.kind==='pj'?' (PJ)':' (PNJ)');
          wrap.appendChild(cap);
          const viseUnAdversaire = t.kind !== attacker.kind;

          if (acteurSeDefend || viseUnAdversaire) {
            wrap.appendChild(targetDefenseEl(t));
          } else {
            wrap.appendChild(msgCard(t.name + " est du camp du lanceur : aucune défense déclenchée."));
          }

          dd.appendChild(wrap);
        });
      }
    }
  }

  /* ------------------------------------------------------------ Roue / SVG */
  /** Combattant actif = entrée courante de la frise de priorité. */
  function activeCombatantId() {
    const st = Store.get(), e = (st.frieze || [])[st.activeIdx];
    return e ? e.id : null;
  }
  /* ---- roue d'initiative (SVG persistant + pions animés) ---- */
  const SVGNS = "http://www.w3.org/2000/svg";
  const W = { cx: 130, cy: 130, R: 86, caseR: 22 };
  let wheelBuilt = false;
  let arrowAngle = 0;   // angle ACCUMULÉ de la flèche (jamais remis mod 360) :
                        // évite que l'aiguille « revienne en arrière » au passage 6→1 / 1→6.

  // Position POLAIRE animée de chaque pion (id -> { angle continu, rayon, … }).
  // Le trajet est interpolé en angle+rayon (le long de l'anneau), pas en ligne
  // droite : un pion ne coupe jamais à travers le cercle (6→1, tour multi-cases),
  // et un clic rapide re-cible depuis la position courante (plus de saccades).
  let pawnAnim = {};
  let pawnRAF = null;
  const PAWN_DUR = 650;   // durée du trajet le long de l'anneau (ms)
  const reduceMotion = typeof matchMedia === "function"
    && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Deux premières lettres du nom (espaces ignorés), en majuscules. */
  function initials(name) {
    const s = String(name || "?").replace(/\s+/g, "");
    return (s.slice(0, 2) || "?").toUpperCase();
  }
  function caseCenter(i) {
    const a = (-90 + i * 360 / Wheel.SIZE) * Math.PI / 180;
    return { x: W.cx + W.R * Math.cos(a), y: W.cy + W.R * Math.sin(a), a: a };
  }

  /* --- animation des pions LE LONG DE L'ANNEAU (trajet polaire) ------------ */

  /** Pose un pion à (angle°, rayon) en coordonnées de la roue. */
  function applyPawnTransform(g, angleDeg, radius) {
    const a = angleDeg * Math.PI / 180;
    const x = W.cx + radius * Math.cos(a);
    const y = W.cy + radius * Math.sin(a);
    g.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /** Boucle d'animation : avance chaque pion vers sa cible (angle + rayon). */
  function tickPawns() {
    pawnRAF = null;
    const now = performance.now();
    let encore = false;

    Object.keys(pawnAnim).forEach(id => {
      const p = pawnAnim[id];

      if (!p.target) {
        return;
      }

      let k = p.dur > 0 ? (now - p.t0) / p.dur : 1;

      if (k > 1) {
        k = 1;
      }

      const progres = easeInOutCubic(k);
      p.angle = p.from.angle + (p.target.angle - p.from.angle) * progres;
      p.radius = p.from.radius + (p.target.radius - p.from.radius) * progres;

      if (p.g) {
        applyPawnTransform(p.g, p.angle, p.radius);
      }

      if (k >= 1) {
        p.angle = p.target.angle;
        p.radius = p.target.radius;
        p.target = null;
      } else {
        encore = true;
      }
    });

    if (encore) {
      pawnRAF = requestAnimationFrame(tickPawns);
    }
  }

  function ensurePawnRAF() {
    if (!pawnRAF) {
      pawnRAF = requestAnimationFrame(tickPawns);
    }
  }

  function buildWheelSkeleton() {
    let cases = "";
    for (let i = 0; i < Wheel.SIZE; i++) {
      const c = caseCenter(i);
      const nx = W.cx + (W.R + 28) * Math.cos(c.a), ny = W.cy + (W.R + 28) * Math.sin(c.a);
      cases += `<circle id="wcase-${i}" cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${W.caseR}" class="wcase"/>`;
      cases += `<text x="${nx.toFixed(1)}" y="${(ny+3).toFixed(1)}" class="wnum">${i+1}</text>`;
    }
    $("#wheel-svg").innerHTML = `
      <defs>
        <radialGradient id="wheelGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#7a5cff" stop-opacity=".5"/>
          <stop offset="60%" stop-color="#4da6ff" stop-opacity=".12"/>
          <stop offset="100%" stop-color="#7a5cff" stop-opacity="0"/>
        </radialGradient>
        <filter id="wglow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.4" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <circle cx="${W.cx}" cy="${W.cy}" r="124" class="wbackglow" fill="url(#wheelGlow)"/>
      <circle cx="${W.cx}" cy="${W.cy}" r="${W.R+12}" class="wrune wrune-a"/>
      <circle cx="${W.cx}" cy="${W.cy}" r="${W.R-10}" class="wrune wrune-b"/>
      <circle cx="${W.cx}" cy="${W.cy}" r="${W.R}" class="wring"/>
      <circle cx="${W.cx}" cy="${W.cy}" r="${W.R}" class="wflourish"/>
      <g class="wheel-cases">${cases}</g>
      <g class="wheel-arrow"><path class="warrow-needle" d="M0,-70 L5,-6 L-5,-6 Z"/><circle class="warrow-hub" r="4"/></g>
      <text x="${W.cx}" y="${W.cy-5}" class="wcenter">TOUR</text>
      <text x="${W.cx}" y="${W.cy+19}" class="wcenter big" id="wheel-turn-big">1</text>
      <g class="wheel-pawns"></g>`;
    wheelBuilt = true;
  }

  function updateWheel() {
    if (!wheelBuilt) buildWheelSkeleton();
    const st = Store.get();
    const combatants = st.combatants;
    const F = Store.flechePos();                    // case de la flèche (le plus lent)

    for (let i = 0; i < Wheel.SIZE; i++) {
      const el = document.getElementById("wcase-" + i);
      if (el) el.classList.toggle("arrow", i === F && combatants.length > 0);
    }
    const am = $("#wheel-svg .wheel-arrow");
    if (am) {
      if (combatants.length) {
        // plus court chemin : on ajoute le delta normalisé dans (-180, 180] à
        // l'angle accumulé, pour que la flèche ne fasse jamais le tour complet.
        const cible = F * 60;
        const actuelNorm = ((arrowAngle % 360) + 360) % 360;
        let delta = ((cible - actuelNorm + 540) % 360) - 180;
        arrowAngle += delta;
        am.style.transform = `translate(${W.cx}px, ${W.cy}px) rotate(${arrowAngle}deg)`;
        am.style.opacity = "1";
      } else { am.style.opacity = "0"; }
    }
    const tb = document.getElementById("wheel-turn-big");
    if (tb) tb.textContent = st.turn;

    // pions : un <g> par combattant, positionné par transform (CSS transition)
    const layer = $("#wheel-svg .wheel-pawns");
    const byCase = {};
    combatants.forEach(c => { const ci = Wheel.caseOf(c); (byCase[ci] = byCase[ci] || []).push(c); });
    const seen = {};
    Object.keys(byCase).forEach(ci => {
      const arr = byCase[ci], cc = caseCenter(+ci);
      arr.forEach((c, idx) => {
        seen[c.id] = 1;
        const isPJ = c.kind === "pj";
        let g = document.getElementById("wp-" + c.id);
        const fresh = !g;
        if (fresh) {
          g = document.createElementNS(SVGNS, "g");
          g.id = "wp-" + c.id;
          g.innerHTML = `<title></title><circle r="13" class="wtok"/><text class="wtok-lbl" y="4">${esc(initials(c.name))}</text>`;
          g.addEventListener("mouseenter", () => {       // au survol : passe au-dessus
            const par = g.parentNode; if (par && g !== par.lastChild) par.appendChild(g);
          });
          layer.appendChild(g);
        } else {
          const t = g.querySelector(".wtok-lbl");
          if (t) t.textContent = initials(c.name);
        }
        g.setAttribute("class", "wpawn " + (isPJ ? "pj" : "mob") + (c.blocked ? " blocked" : ""));
        const tt = g.querySelector("title"); if (tt) tt.textContent = c.name + (c.blocked ? " (bloqué)" : "");

        // cible : angle de la case + léger étalement RADIAL si plusieurs pions empilés.
        const spread = 13, base = -(arr.length - 1) / 2;
        const radiusCible = W.R + (base + idx) * spread;
        const angleBrut = -90 + (+ci) * 360 / Wheel.SIZE;

        if (fresh || !pawnAnim[c.id]) {            // apparition : pose directe, sans trajet
          pawnAnim[c.id] = { angle: angleBrut, radius: radiusCible, target: null, g: g };
          applyPawnTransform(g, angleBrut, radiusCible);
        } else {
          const p = pawnAnim[c.id];
          p.g = g;
          // angle cible CONTINU : plus court chemin depuis l'angle courant → le pion
          // longe l'anneau (6→1 ne traverse plus le cercle), depuis sa position en cours.
          const angleContinu = p.angle + (((angleBrut - p.angle) % 360 + 540) % 360 - 180);
          const dejaArrive = Math.abs(angleContinu - p.angle) < 0.01
            && Math.abs(radiusCible - p.radius) < 0.01;

          if (!dejaArrive) {
            p.from = { angle: p.angle, radius: p.radius };
            p.target = { angle: angleContinu, radius: radiusCible };
            p.t0 = performance.now();
            p.dur = reduceMotion ? 0 : PAWN_DUR;
            ensurePawnRAF();
          }
        }
      });
    });
    Array.from(layer.children).forEach(g => {
      const id = g.id.replace("wp-", "");

      if (!seen[id]) {
        delete pawnAnim[id];
        g.remove();
      }
    });
  }

  /** Petit éclat magique quand la roue tourne (tour global). */
  function spinWheelFlourish() {
    const svg = $("#wheel-svg"); if (!svg) return;
    svg.classList.remove("spinning");
    void svg.offsetWidth;                  // relance l'animation
    svg.classList.add("spinning");
    setTimeout(() => svg.classList.remove("spinning"), 950);
  }

  function renderWheel() {
    const st = Store.get();
    updateWheel();
    renderFrieze();
    $("#turn-num").textContent = st.turn;
  }

  /** Frise de priorité : cubes colorés (ordre de jeu du tour) + liste détaillée. */
  function renderFrieze() {
    const st = Store.get();
    const frieze = st.frieze || [];
    $("#frieze").innerHTML = frieze.length ? frieze.map((e, idx) => {
      const c = Store.find(e.id); if (!c) return "";
      const cls = (c.kind === "pj" ? "pj" : "mob") + (e.bonus ? " bonus" : "") + (idx === st.activeIdx ? " active" : "") + (c.blocked ? " blocked" : "");
      return `<button class="fcube ${cls}" data-idx="${idx}" title="${esc(c.name)}${e.bonus?' — tour bonus':''}${c.blocked?' — bloqué':''}">${esc(initials(c.name))}</button>`;
    }).join("") : `<span class="muted tiny">—</span>`;
    $("#order-list").innerHTML = frieze.map((e, idx) => {
      const c = Store.find(e.id); if (!c) return "";
      const tag = e.bonus ? ` <span class="rep">★ bonus</span>` : "";
      return `<li class="${idx===st.activeIdx?'active':''} ${c.kind==='pj'?'pj':'mob'}" data-idx="${idx}">
        <span class="ord-n">${idx+1}</span> ${esc(c.name)}${tag}</li>`;
    }).join("") || `<li class="muted">Aucun combattant</li>`;
  }

  /* ------------------------------------------------------------------ Render */
  function renderCombat() {
    const st = Store.get();
    const activeId = activeCombatantId();
    const wrap = $("#combatants");
    if (!st.combatants.length) {
      wrap.innerHTML = `<div class="empty">Aucun combattant. Ajoutez un PJ ou un monstre ci-dessus.</div>`;
    } else {
      wrap.innerHTML = st.combatants.map(c => combatantCard(c, c.id === activeId)).join("");
    }
    renderResolution();
    renderWheel();
    renderLog();
  }
  function renderLog() {
    const st = Store.get();
    $("#log").innerHTML = st.log.map(l =>
      `<li><span class="log-t">T${l.t}</span> ${esc(l.m)}</li>`).join("") || `<li class="muted">—</li>`;
  }

  /* ---------------------------------------------------------------- Events */
  function clampRes(c, res, val) {
    if (res === "shell") return Math.max(0, Math.min(10, val));
    if (res === "pv") return Math.min(val, c.pvMax);
    return Math.max(0, val);
  }

  function bindCombatEvents() {
    const root = $("#view-combat");

    root.addEventListener("click", e => {
      const t = e.target;
      const id = t.dataset.id;

      if (t.classList.contains("del")) { expandedPassifs.delete(id); Store.removeCombatant(id); renderCombat(); return; }
      if (t.classList.contains("block")) {
        const bloque = Store.toggleBlocked(id);
        Store.log(`${(Store.find(id)||{}).name||''} ${bloque ? "bloqué (hors combat)" : "débloqué"}.`);
        renderCombat(); return;
      }
      if (t.classList.contains("edit")) { openEdit(id); return; }
      if (t.classList.contains("dup")) {
        const n = Store.duplicate(id);
        if (n) Store.log(`${n.name} ajouté (duplication).`);
        renderCombat(); return;
      }
      if (t.classList.contains("save")) {
        Store.saveToLibrary(id);
        Store.log(`${(Store.find(id)||{}).name||''} enregistré dans la bibliothèque.`);
        renderCombat(); return;
      }
      if (t.classList.contains("cbt-class")) {
        if (expandedPassifs.has(id)) expandedPassifs.delete(id); else expandedPassifs.add(id);
        renderCombat(); return;
      }

      if (t.classList.contains("res-up") || t.classList.contains("res-dn")) {
        const c = Store.find(id), res = t.dataset.res;
        c[res] = clampRes(c, res, (c[res]||0) + num(t.dataset.d,0)); Store.save(); renderCombat(); return;
      }
      if (t.classList.contains("res-heal")) { const c = Store.find(id); c.pv = c.pvMax; Store.save(); renderCombat(); return; }

      // jetons
      if (t.classList.contains("tok-up")) { Store.addToken(id, t.dataset.jeton, 1, t.dataset.where); renderCombat(); return; }
      if (t.classList.contains("tok-dn")) { Store.addToken(id, t.dataset.jeton, -1, t.dataset.where); renderCombat(); return; }
      if (t.classList.contains("tok-shift")) { Store.shiftTokens(id); Store.log(`${Store.find(id).name} : jetons réduits d'un tour.`); renderCombat(); return; }
      if (t.classList.contains("tok-place")) {
        const card = t.closest(".cbt-tokens");
        const jeton = card.querySelector(".tok-sel-jeton").value;
        const where = card.querySelector(".tok-sel-dur").value;
        Store.addToken(id, jeton, 1, where); renderCombat(); return;
      }

      // actions
      if (t.classList.contains("act")) { handleAction(Store.find(id), t.dataset.act); return; }

      // chooser
      if (t.classList.contains("ch-cancel")) { Store.clearChooser(); renderCombat(); return; }
      if (t.classList.contains("ch-sort")) { castSort(Store.find(t.dataset.id), t.dataset.sort); return; }
      if (t.classList.contains("ch-mobatk")) { mobAttack(Store.find(t.dataset.id), num(t.dataset.i,0)); return; }
      if (t.classList.contains("ch-dice")) {
        const c = Store.find(t.dataset.id); const n = attaquesDuMonstre(c).length;
        if (n) mobAttack(c, Math.floor(Math.random()*n)); return;
      }

      // résolution : cibles
      if (t.id === "res-clear") { Store.clearResolution(); renderCombat(); return; }
      if (t.id === "res-apply") { resoudreAction(); return; }
      if (t.classList.contains("tgt-btn")) { chooseTarget(t); return; }

      // ordre / frise : sélectionner une entrée
      const fcube = t.closest(".fcube[data-idx]");
      if (fcube) { Store.get().activeIdx = num(fcube.dataset.idx,0); Store.save(); renderCombat(); return; }
      const li = t.closest("#order-list li[data-idx]");
      if (li) { Store.get().activeIdx = num(li.dataset.idx,0); Store.save(); renderCombat(); }
    });

    root.addEventListener("change", e => {
      const t = e.target, id = t.dataset.id;
      if (t.classList.contains("res-val") || t.classList.contains("res-max-in")) {
        const c = Store.find(id), res = t.dataset.res;
        c[res] = clampRes(c, res, num(t.value, c[res]||0));
        if (res === "pvMax" && c.pv > c.pvMax) c.pv = c.pvMax;
        Store.save(); renderCombat();
      }
      if (t.classList.contains("cbt-name")) { const c = Store.find(id); c.name = t.value; Store.save(); }
    });
  }

  function handleAction(c, act) {
    if (!c) return;
    switch (act) {
      case "pa1":       c.pa += 1; Store.log(`${c.name} : +1 PA → ${c.pa}`); Store.save(); renderCombat(); break;
      case "concentre": c.pa += 2; Store.log(`${c.name} se concentre : +2 PA → ${c.pa}`); Store.save(); renderCombat(); break;
      case "potion":    Store.log(`${c.name} utilise une potion.`); Store.save(); renderCombat(); break;
      case "sort":      Store.setChooser(c.id, "sort"); renderCombat(); break;
      case "mob-atk":   Store.setChooser(c.id, "mob-atk"); renderCombat(); break;
      case "attaque":
        if (!c.armeId) { Store.log(`${c.name} n'a pas d'arme équipée (⚙ pour en équiper).`); Store.save(); renderCombat(); break; }
        Store.setResolution({ attackerId: c.id, cardType: "arme", cardId: c.armeId, targets: [], needTarget: true });
        Store.log(`${c.name} attaque à l'arme (${(armeById(c.armeId)||{}).nom||''}).`); renderCombat(); break;
      case "defense":
        if (!c.loadout || !c.loadout.defense) { Store.log(`${c.name} : pas de sort de défense équipé.`); Store.save(); renderCombat(); break; }
        Store.setResolution({ attackerId: c.id, cardType: "defense", cardId: c.loadout.defense, targets: [c.id], needTarget: false });
        renderCombat(); break;
      case "shell":
        if (!c.loadout || !c.loadout.shell) { Store.log(`${c.name} : pas de sort de Shell Control équipé.`); Store.save(); renderCombat(); break; }
        if (c.shell < 10) { Store.log(`${c.name} : Shell Control indisponible (${c.shell}/10).`); Store.save(); renderCombat(); break; }
        c.shell = 0;
        Store.setResolution({ attackerId: c.id, cardType: "shell", cardId: c.loadout.shell, targets: [], needTarget: true });
        Store.log(`${c.name} active Shell Control : ${(sortById(c.loadout.shell)||{}).nom||''} (−10 points).`);
        renderCombat(); break;
      case "mob-def":
        Store.setResolution({ attackerId: c.id, cardType: "mob-def", targets: [c.id], needTarget: false });
        renderCombat(); break;
    }
  }

  /** Déclare un sort. Les PA ne sont PAS décomptés ici : leur coût réel dépend du
   *  jet fait à la table — il se saisit dans le bloc « Résoudre » une fois l'action
   *  jouée. On se contente de rappeler le coût affiché sur la carte. */
  function castSort(c, sortId) {
    const s = sortById(sortId); if (!c || !s) return;
    Store.clearChooser();
    Store.setResolution({ attackerId: c.id, cardType: "sort", cardId: sortId, targets: [], needTarget: true });
    Store.log(`${c.name} lance ${s.nom} (coût annoncé : ${s.pa} PA — à saisir à la résolution).`);
    renderCombat();
  }

  /** Phrase de journal pour un mouvement de ressources ({ nom, pv, pa } signés). */
  function phraseDeMouvement(mouvement) {
    const morceaux = [];

    if (mouvement.pv > 0) morceaux.push("perd " + mouvement.pv + " PV");

    if (mouvement.pv < 0) morceaux.push("gagne " + (-mouvement.pv) + " PV");

    if (mouvement.pa > 0) morceaux.push("perd " + mouvement.pa + " PA");

    if (mouvement.pa < 0) morceaux.push("gagne " + (-mouvement.pa) + " PA");

    return mouvement.nom + " " + morceaux.join(" et ");
  }

  /** Lit le bloc « Résoudre », applique les PV/PA saisis puis referme la zone. */
  function resoudreAction() {
    const champs = $$("#reszone .res-loss");
    const pertesParCombattant = {};

    champs.forEach(champ => {
      const valeur = parseInt(champ.value, 10);

      if (isNaN(valeur) || valeur === 0) return;

      const identifiant = champ.dataset.id;

      if (!pertesParCombattant[identifiant]) pertesParCombattant[identifiant] = { id: identifiant, pv: 0, pa: 0 };

      pertesParCombattant[identifiant][champ.dataset.champ] = valeur;
    });

    const mouvements = Store.appliquerPertes(Object.keys(pertesParCombattant).map(identifiant => pertesParCombattant[identifiant]));

    if (!mouvements.length) {
      Store.log("Action résolue (aucune perte saisie).");
    } else {
      Store.log("Résolution — " + mouvements.map(phraseDeMouvement).join(" · ") + ".");
    }

    Store.clearResolution();
    renderCombat();
  }

  function mobAttack(c, i) {
    if (!c) return;
    const a = attaquesDuMonstre(c)[i]; if (!a) return;
    Store.clearChooser();
    Store.setResolution({ attackerId: c.id, cardType: "mob-atk", cardId: i, targets: [], needTarget: true });
    Store.log(`${c.name} prépare : ${a.nom}.`);
    renderCombat();
  }

  function chooseTarget(btn) {
    const r = Store.get().resolution; if (!r) return;
    if (btn.dataset.none) { r.targets = []; r.aoe = false; }
    else if (btn.dataset.aoe) {
      r.targets = Store.get().combatants.filter(c => c.kind === btn.dataset.aoe).map(c => c.id);
      r.aoe = true;
    } else {
      r.targets = [btn.dataset.target]; r.aoe = false;
    }
    r.needTarget = false;
    Store.setResolution(r);
    const names = r.targets.map(id => (Store.find(id)||{}).name).filter(Boolean).join(", ");
    Store.log(`Cible(s) : ${r.aoe?'AOE — ':''}${names||'aucune'}.`);
    renderCombat();
  }

  /* --------------------------------------------------------- Turn controls */
  function bindTurnControls() {
    $("#btn-next-turn").addEventListener("click", () => { Store.nextTurn(); Store.log(`— Tour global ${Store.get().turn} —`); renderCombat(); spinWheelFlourish(); });
    $("#btn-next-actor").addEventListener("click", () => {
      const st = Store.get(), len = (st.frieze || []).length;
      if (len) st.activeIdx = (st.activeIdx + 1) % len;
      Store.save(); renderCombat();
    });
    $("#btn-reset-wheel").addEventListener("click", () => {
      if (confirm("Réinitialiser la roue (case 1, tour 1) ? PV/PA/jetons conservés.")) { Store.resetWheel(); renderCombat(); }
    });
    $("#btn-clear").addEventListener("click", () => { if (confirm("Tout effacer ?")) { Store.clearAll(); renderCombat(); } });
    $("#btn-push").addEventListener("click", () => nudgeActive(-1));
    $("#btn-pull").addEventListener("click", () => nudgeActive(1));
  }
  function nudgeActive(delta) {
    const id = activeCombatantId(); if (!id) return;
    Store.nudge(id, delta);             // déplace + détecte les dépassements de flèche
    renderCombat();
  }

  /* ===================================================== Sélecteurs de cartes
   *  Tout ce qui s'équipe est une CARTE, choisie de la même façon partout :
   *  un autocomplete qui, une fois validé, APPLIQUE la carte (on ne saisit
   *  jamais d'effets à la main). Vaut pour les sorts / arme / défense / Shell
   *  d'un PJ comme pour les attaques et la défense d'un monstre.
   * ------------------------------------------------------------------------ */

  /** Cartes équipables par un PJ (les sorts « jouables »). */
  function catalogueSorts() {
    return (window.DB.sorts || []).filter(carte => ["attaque", "soin", "utilitaire", "passif"].indexOf(carte.type) >= 0);
  }
  function catalogueArmes() { return window.DB.armes || []; }
  function catalogueDefenses() { return (window.DB.sorts || []).filter(carte => carte.type === "defense"); }
  function catalogueShell() { return (window.DB.sorts || []).filter(carte => carte.type === "shell"); }
  /** Cartes de monstres : attaques d'un côté, défenses de l'autre. */
  function catalogueAttaquesDeMonstre() {
    return (window.DB.cartesMonstres || []).filter(carte => carte.type !== "defense");
  }
  function catalogueDefensesDeMonstre() {
    return (window.DB.cartesMonstres || []).filter(carte => carte.type === "defense");
  }

  const CHAMPS_DE_CARTES = {
    sorts: { catalogue: catalogueSorts, multiple: true, maximum: 6, datalist: "dl-cartes-sorts", invite: "🔎 ajouter un sort…" },
    arme: { catalogue: catalogueArmes, multiple: false, datalist: "dl-cartes-armes", invite: "🔎 choisir une arme…" },
    defense: { catalogue: catalogueDefenses, multiple: false, datalist: "dl-cartes-defenses", invite: "🔎 choisir une défense…" },
    shell: { catalogue: catalogueShell, multiple: false, datalist: "dl-cartes-shell", invite: "🔎 choisir un Shell Control…" },
    mobAttaques: { catalogue: catalogueAttaquesDeMonstre, multiple: true, maximum: 12, datalist: "dl-cartes-mob-atk", invite: "🔎 ajouter une attaque…" },
    mobDefense: { catalogue: catalogueDefensesDeMonstre, multiple: false, datalist: "dl-cartes-mob-def", invite: "🔎 choisir une défense…" }
  };

  // ids sélectionnés dans la modale (listes pour les champs multiples)
  let selectionDeCartes = { sorts: [], arme: null, defense: null, shell: null, mobAttaques: [], mobDefense: null };

  function videSelectionDeCartes() {
    selectionDeCartes = { sorts: [], arme: null, defense: null, shell: null, mobAttaques: [], mobDefense: null };
  }

  /** Compare deux textes sans tenir compte de la casse, des accents ni des espaces. */
  function normaliser(valeur) {
    return String(valeur == null ? "" : valeur).toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/\s+/g, " ").trim();
  }
  /** Version sans aucune espace — pour comparer des dés (« 1D20 (+CTRL) »). */
  function normaliserSansEspace(valeur) {
    return normaliser(valeur).replace(/\s/g, "");
  }

  /** Retrouve une carte du catalogue d'un champ, par nom ou par id. */
  function carteDuChamp(nomDuChamp, recherche) {
    const cible = normaliser(recherche);

    if (!cible) return null;

    const catalogue = CHAMPS_DE_CARTES[nomDuChamp].catalogue();
    const correspondanceExacte = catalogue.find(carte =>
      normaliser(carte.nom) === cible || normaliser(carte.id) === cible);

    if (correspondanceExacte) return correspondanceExacte;

    // Filet de sécurité : une saisie partielle — ou le détail (dé, coût) qu'un
    // navigateur aurait inséré à la place du nom — n'est acceptée que si elle ne
    // désigne QU'UNE seule carte ; ambiguë, on refuse plutôt que de deviner.
    const cibleSansEspace = normaliserSansEspace(recherche);
    const candidats = catalogue.filter(carte =>
      normaliser(carte.nom).indexOf(cible) >= 0 ||
      normaliserSansEspace(carte.de) === cibleSansEspace ||
      normaliserSansEspace(detailDeCarte(carte)) === cibleSansEspace);

    if (candidats.length === 1) return candidats[0];

    return null;
  }

  /** Libellé court affiché sur la pastille d'une carte équipée. */
  function detailDeCarte(carte) {
    const details = [];

    if (carte.pa) details.push(esc(carte.pa) + " PA");

    if (carte.de) details.push(esc(carte.de));

    if (carte.provenance) details.push(esc(carte.provenance));

    return details.join(" · ");
  }

  /** (Re)dessine un sélecteur : son autocomplete + les cartes déjà choisies. */
  function renderSelecteurDeCartes(conteneur) {
    const nomDuChamp = conteneur.dataset.champ;
    const champ = CHAMPS_DE_CARTES[nomDuChamp];
    const valeur = selectionDeCartes[nomDuChamp];
    const identifiants = champ.multiple ? (valeur || []) : (valeur ? [valeur] : []);
    const pastilles = identifiants.map(identifiant => {
      const carte = champ.catalogue().find(entree => entree.id === identifiant);
      const nom = carte ? carte.nom : identifiant + " (carte introuvable)";
      const detail = carte ? detailDeCarte(carte) : "";
      return `<span class="cp-chip${carte ? "" : " manquante"}">
        <b>${esc(nom)}</b>${detail ? ` <em>${detail}</em>` : ""}
        <button type="button" class="cp-remove" data-champ="${nomDuChamp}" data-carte="${esc(identifiant)}" title="Retirer">✕</button>
      </span>`;
    }).join("");

    conteneur.innerHTML = `
      <input class="cp-input" data-champ="${nomDuChamp}" list="${champ.datalist}" placeholder="${champ.invite}"/>
      <div class="cp-chips">${pastilles || `<span class="cp-vide">— aucune carte —</span>`}</div>`;
  }

  function renderTousLesSelecteurs() {
    $$(".carte-picker").forEach(renderSelecteurDeCartes);
  }

  /** Remplit les listes d'autocomplétion de tous les champs. */
  function remplirListesDeCartes() {
    Object.keys(CHAMPS_DE_CARTES).forEach(nomDuChamp => {
      const liste = $("#" + CHAMPS_DE_CARTES[nomDuChamp].datalist);

      if (!liste) return;

      // UNIQUEMENT `value`, sans contenu ni `label` : selon les navigateurs, un
      // texte d'option peut être inséré à la place de la valeur — on se retrouvait
      // avec le dé (« 1D10(+INT) ») dans le champ au lieu du nom de la carte.
      liste.innerHTML = CHAMPS_DE_CARTES[nomDuChamp].catalogue()
        .map(carte => `<option value="${esc(carte.nom)}"></option>`).join("");
    });
  }

  /** Applique la carte saisie dans un autocomplete. */
  function appliquerCarteSaisie(saisie) {
    const nomDuChamp = saisie.dataset.champ;
    const champ = CHAMPS_DE_CARTES[nomDuChamp];
    const carte = carteDuChamp(nomDuChamp, saisie.value);

    if (!carte) {
      alert("Aucune carte « " + saisie.value + " » dans ce catalogue.\n" +
        "Crée-la d'abord dans l'onglet Éditeur.");
      saisie.value = "";
      return;
    }

    if (!champ.multiple) {
      selectionDeCartes[nomDuChamp] = carte.id;
    } else {
      const dejaChoisies = selectionDeCartes[nomDuChamp];

      if (dejaChoisies.indexOf(carte.id) >= 0) {
        saisie.value = "";
        return;
      }

      if (dejaChoisies.length >= champ.maximum) {
        alert(champ.maximum + " cartes maximum sur ce champ.");
        saisie.value = "";
        return;
      }

      dejaChoisies.push(carte.id);
    }

    renderTousLesSelecteurs();
    rafraichirApercuDeModale();
  }

  function retirerCarteChoisie(bouton) {
    const nomDuChamp = bouton.dataset.champ;

    if (CHAMPS_DE_CARTES[nomDuChamp].multiple) {
      selectionDeCartes[nomDuChamp] = selectionDeCartes[nomDuChamp].filter(identifiant => identifiant !== bouton.dataset.carte);
    } else {
      selectionDeCartes[nomDuChamp] = null;
    }

    renderTousLesSelecteurs();
    rafraichirApercuDeModale();
  }

  function rafraichirApercuDeModale() {
    if (!$("#pane-pj").classList.contains("hidden")) previewPJ();
    else previewMob();
  }

  /* ---- résolution des cartes portées par un monstre en jeu ----
   *  `c.attaques` contient des ids de cartes ; l'ancien format (objets décrits
   *  à la main) reste lu tel quel pour les combats déjà enregistrés. */
  function carteMonstreById(identifiant) {
    return (window.DB.cartesMonstres || []).find(carte => carte.id === identifiant) || null;
  }
  function attaquesDuMonstre(combattant) {
    return (combattant.attaques || [])
      .map(entree => (typeof entree === "string") ? carteMonstreById(entree) : entree)
      .filter(Boolean);
  }
  function defenseDuMonstre(combattant) {
    const defense = combattant.defense;

    if (!defense) return null;

    return (typeof defense === "string") ? carteMonstreById(defense) : defense;
  }

  /* ============================================================ Modale add/edit */
  function fillSelectClasses() {
    $("#pj-classe").innerHTML = (window.DB.classes||[]).map(k => `<option value="${k.id}">${esc(k.nom)}</option>`).join("");
    $("#mob-preset").innerHTML = `<option value="">— vierge —</option>` +
      (window.DB.monstres||[]).map(m => `<option value="${m.id}">${esc(m.nom)}</option>`).join("");
    remplirListesDeCartes();
    renderTousLesSelecteurs();
  }

  function bindAddForms() {
    $("#btn-add-pj").addEventListener("click", () => openModal("pj"));
    $("#btn-add-mob").addEventListener("click", () => openModal("mob"));
    $$("[data-close-modal]").forEach(b => b.addEventListener("click", closeModal));
    $("#modal-backdrop").addEventListener("click", e => { if (e.target.id==="modal-backdrop") closeModal(); });

    ["pj-classe","pj-level","pj-con","pj-for","pj-vit","pj-ctrl","pj-int","pj-vol"]
      .forEach(idn => $("#"+idn).addEventListener("input", previewPJ));

    $("#mob-preset").addEventListener("change", () => loadPreset($("#mob-preset").value));
    ["mob-level","mob-con","mob-for","mob-vit","mob-ctrl","mob-int","mob-vol"]
      .forEach(idn => $("#"+idn).addEventListener("input", previewMob));

    // sélecteurs de cartes (même comportement dans les deux formulaires)
    $("#modal-backdrop").addEventListener("change", evenement => {
      if (evenement.target.classList.contains("cp-input")) appliquerCarteSaisie(evenement.target);
    });
    $("#modal-backdrop").addEventListener("keydown", evenement => {
      if (evenement.target.classList.contains("cp-input") && evenement.key === "Enter") {
        evenement.preventDefault();
        appliquerCarteSaisie(evenement.target);
      }
    });
    $("#modal-backdrop").addEventListener("click", evenement => {
      if (evenement.target.classList.contains("cp-remove")) retirerCarteChoisie(evenement.target);
    });

    $("#form-pj").addEventListener("submit", e => { e.preventDefault(); submitPJ(); });
    $("#form-mob").addEventListener("submit", e => { e.preventDefault(); submitMob(); });
  }

  function openModal(which, prefill) {
    $("#modal-backdrop").classList.add("open");
    $("#pane-pj").classList.toggle("hidden", which !== "pj");
    $("#pane-mob").classList.toggle("hidden", which !== "mob");
    $("#form-pj").classList.toggle("hidden", which !== "pj");
    $("#form-mob").classList.toggle("hidden", which !== "mob");
    if (which === "pj") { if (!prefill) resetPJForm(); previewPJ(); }
    else { if (!prefill) resetMobForm(); previewMob(); }
  }
  function closeModal() { $("#modal-backdrop").classList.remove("open"); editId = null; $("#modal-title").textContent = ""; }

  function resetPJForm() {
    $("#pj-name").value=""; $("#pj-level").value=1; $("#pj-classe").selectedIndex=0;
    ["con","for","vit","ctrl","int","vol"].forEach(s=>$("#pj-"+s).value=0);
    videSelectionDeCartes();
    renderTousLesSelecteurs();
  }
  function resetMobForm() {
    $("#mob-preset").value=""; $("#mob-name").value=""; $("#mob-level").value=1;
    ["con","for","vit","ctrl","int","vol"].forEach(s=>$("#mob-"+s).value=0);
    $("#mob-passif").value="";
    videSelectionDeCartes();
    renderTousLesSelecteurs();
  }

  /** Preset du bestiaire : stats, passif, et les CARTES qu'il porte. */
  function loadPreset(id) {
    const monstre = (window.DB.monstres||[]).find(x => x.id === id);

    if (!monstre) return;

    $("#mob-name").value = monstre.nom;
    $("#mob-level").value = monstre.level || 1;
    Rules.STATS.forEach(s => $("#mob-"+s.toLowerCase()).value = monstre.stats[s] || 0);
    $("#mob-passif").value = monstre.passif || "";
    selectionDeCartes.mobAttaques = (monstre.attaques || [])
      .map(entree => (typeof entree === "string") ? entree : null).filter(Boolean);
    selectionDeCartes.mobDefense = (typeof monstre.defense === "string") ? monstre.defense : null;
    renderTousLesSelecteurs();
    previewMob();
  }

  function readPJ() {
    return {
      kind: "pj",
      name: $("#pj-name").value.trim() || "Nouveau PJ",
      classeId: $("#pj-classe").value, level: num($("#pj-level").value,1),
      bonus: { CON:num($("#pj-con").value,0), FOR:num($("#pj-for").value,0), VIT:num($("#pj-vit").value,0),
        CTRL:num($("#pj-ctrl").value,0), INT:num($("#pj-int").value,0), VOL:num($("#pj-vol").value,0) },
      armeId: selectionDeCartes.arme || null,
      loadout: {
        sorts: selectionDeCartes.sorts.slice(),
        defense: selectionDeCartes.defense || null,
        shell: selectionDeCartes.shell || null
      }
    };
  }
  function renderClasseInfo() {
    const k = classeById($("#pj-classe").value);
    $("#pj-classe-info").innerHTML = k ? `
      <div class="class-info-box">
        <em>${esc(k.desc||"")}</em>
        ${(k.passifs||[]).map(p=>`<div class="ci-passif">★ ${esc(p)}</div>`).join("")}
      </div>` : "";
  }

  function previewPJ() {
    const c = readPJ(), s = Store.statsOf(c), d = Rules.derive(s, c.level);
    renderClasseInfo();
    const total = Rules.STATS.reduce((a,k)=>a+(c.bonus[k]||0),0);
    $("#pj-preview").innerHTML = `
      <div class="prev-stats">${Rules.STATS.map(k=>`<span class="stat-chip"><b>${k}</b> ${s[k]} <i>(${Rules.fmtMod(d.mods[k])})</i></span>`).join("")}</div>
      <div class="prev-der">❤️ PV <b>${d.PV}</b> · 🎯 ${d.cases} cases + ${d.tours}t (abs ${d.casesABS}) · ⚖ ${d.poids}</div>
      <div class="prev-note ${total!==12?'warn':''}">Bonus perso : <b>${total}</b> / 12</div>`;
  }

  function readMob() {
    return {
      kind: "monstre",
      name: $("#mob-name").value.trim() || "Monstre",
      level: num($("#mob-level").value,1),
      stats: { CON:num($("#mob-con").value,0), FOR:num($("#mob-for").value,0), VIT:num($("#mob-vit").value,0),
        CTRL:num($("#mob-ctrl").value,0), INT:num($("#mob-int").value,0), VOL:num($("#mob-vol").value,0) },
      passif: $("#mob-passif").value.trim(),
      // ids de cartes (data/cartes-monstres.json), comme un PJ équipe ses sorts
      attaques: selectionDeCartes.mobAttaques.slice(),
      defense: selectionDeCartes.mobDefense || null
    };
  }
  function previewMob() {
    const c = readMob(), d = Rules.derive(c.stats, c.level);
    $("#mob-preview").innerHTML = `
      <div class="prev-stats">${Rules.STATS.map(k=>`<span class="stat-chip"><b>${k}</b> ${c.stats[k]} <i>(${Rules.fmtMod(d.mods[k])})</i></span>`).join("")}</div>
      <div class="prev-der">❤️ PV <b>${d.PV}</b> · 🎯 ${d.cases} cases + ${d.tours}t (abs ${d.casesABS}) · ⚖ ${d.poids}</div>`;
  }

  function submitPJ() {
    const data = readPJ();
    if (editId) { Store.updateCombatant(editId, data); Store.log(`${data.name} mis à jour.`); }
    else { Store.addCombatant(data); Store.log(`${data.name} rejoint le combat.`); }
    closeModal(); renderCombat();
  }
  function submitMob() {
    const data = readMob();
    if (editId) { Store.updateCombatant(editId, data); Store.log(`${data.name} mis à jour.`); }
    else { Store.addCombatant(data); Store.log(`${data.name} rejoint le combat.`); }
    closeModal(); renderCombat();
  }

  /* ---- édition d'un combattant existant ---- */
  function openEdit(id) {
    const c = Store.find(id); if (!c) return;
    editId = id;
    $("#modal-title").textContent = "Édition";
    videSelectionDeCartes();

    if (c.kind === "pj") {
      openModal("pj", true);
      $("#pj-name").value = c.name; $("#pj-level").value = c.level||1;
      $("#pj-classe").value = c.classeId;
      Rules.STATS.forEach(s => $("#pj-"+s.toLowerCase()).value = (c.bonus||{})[s]||0);
      const equipement = c.loadout || {};
      selectionDeCartes.arme = c.armeId || null;
      selectionDeCartes.sorts = (equipement.sorts || []).slice();
      selectionDeCartes.defense = equipement.defense || null;
      selectionDeCartes.shell = equipement.shell || null;
      renderTousLesSelecteurs();
      previewPJ();
    } else {
      openModal("mob", true);
      $("#mob-preset").value = "";
      $("#mob-name").value = c.name; $("#mob-level").value = c.level||1;
      Rules.STATS.forEach(s => $("#mob-"+s.toLowerCase()).value = (c.stats||{})[s]||0);
      $("#mob-passif").value = c.passif||"";
      // seules les cartes (ids) sont ré-éditables ; l'ancien format inline reste en jeu
      selectionDeCartes.mobAttaques = (c.attaques || []).filter(entree => typeof entree === "string");
      selectionDeCartes.mobDefense = (typeof c.defense === "string") ? c.defense : null;
      renderTousLesSelecteurs();
      previewMob();
    }
  }

  /* =================================================================== CARTES */
  /** Ajoute les actions de la galerie sur une carte : ✏️ éditer et 🗑 supprimer. */
  function withDelete(el, kind, id) {
    const editer = document.createElement("button");
    editer.className = "carte-edit";
    editer.title = "Modifier cette carte dans l'Éditeur";
    editer.textContent = "✏️";
    editer.addEventListener("click", evenement => {
      evenement.stopPropagation();
      ouvrirDansLEditeur(id);
    });
    el.appendChild(editer);

    const supprimer = document.createElement("button");
    supprimer.className = "carte-del";
    supprimer.title = "Supprimer cette carte";
    supprimer.textContent = "🗑";
    supprimer.addEventListener("click", evenement => {
      evenement.stopPropagation();
      deleteCard(kind, id);
    });
    el.appendChild(supprimer);
    return el;
  }

  /** Bascule sur l'onglet Éditeur avec la carte demandée déjà chargée. */
  function ouvrirDansLEditeur(identifiant) {
    if (!window.CardBuilder || !window.CardBuilder.editerCarte) return;

    const onglet = document.querySelector('.tab[data-view="editeur"]');

    if (onglet) onglet.click();

    window.CardBuilder.editerCarte(identifiant);
  }
  /** Galerie : deux catalogues séparés — cartes JOUEURS, puis cartes MONSTRES. */
  function renderCartes() {
    const typeFiltre = $("#carte-filter").value;
    const camp = $("#carte-camp") ? $("#carte-camp").value : "tous";
    const galerie = $("#cartes-gallery");
    galerie.innerHTML = "";
    const montreLesJoueurs = (camp === "tous" || camp === "pj");
    const montreLesMonstres = (camp === "tous" || camp === "monstre");

    function titreDeSection(texte) {
      const titre = document.createElement("h2");
      titre.className = "cartes-section";
      titre.textContent = texte;
      galerie.appendChild(titre);
    }

    if (montreLesJoueurs) {
      titreDeSection("🧙 Cartes joueurs");

      if (typeFiltre === "all" || typeFiltre === "arme") {
        catalogueArmes().forEach(arme => galerie.appendChild(withDelete(Cards.armeCard(arme), "arme", arme.id)));
      }

      (window.DB.sorts || []).forEach(sort => {
        if (typeFiltre === "all" || typeFiltre === sort.type) {
          galerie.appendChild(withDelete(Cards.sortCard(sort), "sort", sort.id));
        }
      });
    }

    if (montreLesMonstres) {
      titreDeSection("👹 Cartes monstres");
      (window.DB.cartesMonstres || []).forEach(carte => {
        const type = carte.type || "attaque";

        if (typeFiltre !== "all" && typeFiltre !== type) return;

        galerie.appendChild(withDelete(Cards.mobCard(carte, type), "carte-monstre", carte.id));
      });
    }
  }
  function deleteCard(kind, id) {
    if (!confirm("Supprimer définitivement cette carte des données ?\n(l'image éventuelle n'est pas supprimée)")) return;
    fetch("api/delete-card", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: kind, id: id })
    })
      .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)))
      .then(() => {
        const catalogues = {
          "arme": window.DB.armes || [],
          "sort": window.DB.sorts || [],
          "carte-monstre": window.DB.cartesMonstres || []
        };
        const catalogue = catalogues[kind] || [];
        const index = catalogue.findIndex(carte => carte.id === id);

        if (index >= 0) catalogue.splice(index, 1);

        remplirListesDeCartes();
        renderCartes();
      })
      .catch(err => alert("Suppression impossible (" + err.message + ").\nLance le serveur (lancer-simulateur.bat / .sh, ou node server.js)."));
  }
  function bindCartes() {
    $("#carte-filter").addEventListener("change", renderCartes);
    $("#carte-camp").addEventListener("change", renderCartes);
    $("#btn-print").addEventListener("click", () => window.print());
  }

  /* =============================================================== BIBLIOTHÈQUE */
  function renderLibrary() {
    const items = Store.getLibrary();
    const list = $("#lib-list");
    if (!items.length) { list.innerHTML = `<div class="empty">Bibliothèque vide. Cliquez 💾 sur une fiche pour l'enregistrer.</div>`; return; }
    list.innerHTML = items.map((t, i) => {
      const cl = t.kind === "pj" ? (classeById(t.classeId)||{}).nom : "Monstre";
      return `<div class="lib-item">
        <span class="kind-badge ${t.kind}">${t.kind==='pj'?'PJ':'PNJ'}</span>
        <span class="lib-name">${esc(t.name)}</span>
        <span class="lib-meta">${esc(cl||'')} · niv ${t.level||1}</span>
        <button class="btn primary mini lib-add" data-i="${i}">+ Combat</button>
        <button class="icon-btn lib-del" data-i="${i}" title="Supprimer">✕</button>
      </div>`;
    }).join("");
  }

  function bindLibrary() {
    $("#btn-library").addEventListener("click", () => { renderLibrary(); $("#lib-backdrop").classList.add("open"); });
    $$("[data-close-lib]").forEach(b => b.addEventListener("click", () => $("#lib-backdrop").classList.remove("open")));
    $("#lib-backdrop").addEventListener("click", e => { if (e.target.id === "lib-backdrop") $("#lib-backdrop").classList.remove("open"); });
    $("#lib-list").addEventListener("click", e => {
      const t = e.target;
      if (t.classList.contains("lib-add")) {
        const c = Store.addFromLibrary(num(t.dataset.i,0));
        if (c) Store.log(`${c.name} ajouté depuis la bibliothèque.`);
        renderCombat();
      }
      if (t.classList.contains("lib-del")) {
        if (confirm("Supprimer ce modèle de la bibliothèque ?")) { Store.removeFromLibrary(num(t.dataset.i,0)); renderLibrary(); }
      }
    });
  }

  /* =========================================== COMBATS PRÉ-ENREGISTRÉS */
  function renderCombatsPresets() {
    const combats = window.DB.combats || [];
    const liste = $("#combats-list");

    if (!combats.length) {
      liste.innerHTML = `<div class="empty">Aucun combat pré-enregistré. Ajoutez-en un dans <code>data/combats.js</code>.</div>`;
      return;
    }

    liste.innerHTML = combats.map(combat => {
      const nombreDeJoueurs = (combat.combattants || []).filter(fiche => fiche.kind === "pj").length;
      const nombreDEnnemis = (combat.combattants || []).length - nombreDeJoueurs;
      return `<div class="preset-item">
        <div class="preset-head">
          <span class="preset-name">${esc(combat.nom)}</span>
          <span class="lib-meta">${esc(combat.lieu || "")}</span>
        </div>
        <div class="preset-meta">difficulté ${combat.difficulte || "—"} · ${nombreDeJoueurs} PJ · ${nombreDEnnemis} ennemi(s)</div>
        <div class="preset-resume">${esc(combat.resume || "")}</div>
        <button class="btn primary mini preset-load" data-id="${esc(combat.id)}">⚔️ Charger ce combat</button>
      </div>`;
    }).join("");
  }

  function bindCombatsPresets() {
    $("#btn-combats").addEventListener("click", () => {
      renderCombatsPresets();
      $("#combats-backdrop").classList.add("open");
    });
    $$("[data-close-combats]").forEach(bouton =>
      bouton.addEventListener("click", () => $("#combats-backdrop").classList.remove("open")));
    $("#combats-backdrop").addEventListener("click", evenement => {

      if (evenement.target.id === "combats-backdrop") $("#combats-backdrop").classList.remove("open");
    });
    $("#combats-list").addEventListener("click", evenement => {
      const cible = evenement.target;

      if (!cible.classList.contains("preset-load")) return;

      const combatEnCours = Store.get().combatants.length > 0;

      if (combatEnCours && !confirm("Charger ce combat remplacera le combat en cours. Continuer ?")) return;

      const combat = Store.loadCombatPreset(cible.dataset.id);

      if (!combat) {
        alert("Combat introuvable dans data/combats.js.");
        return;
      }

      expandedPassifs.clear();
      $("#combats-backdrop").classList.remove("open");
      renderCombat();
    });
  }

  /* =============================================================== EXPORT / IMPORT */
  function download(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click();
    a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function bindExportImport() {
    $("#btn-export").addEventListener("click", () => {
      download(`combat-forteresse-T${Store.get().turn}.json`, Store.exportJSON());
    });
    $("#btn-import").addEventListener("click", () => $("#import-file").click());
    $("#import-file").addEventListener("change", e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          Store.importJSON(ev.target.result);
          expandedPassifs.clear();
          renderCombat();
          Store.log(`Combat importé (${Store.get().combatants.length} combattant(s)).`); Store.save();
        } catch (err) { alert("Import impossible : " + err.message); }
        $("#import-file").value = "";
      };
      reader.readAsText(f);
    });
  }

  /* ------------------------------------------------------------------- Init */
  function init() {
    Store.load();
    initTabs(); fillSelectClasses(); bindAddForms(); bindCombatEvents();
    bindTurnControls(); bindCartes(); bindLibrary(); bindCombatsPresets();
    bindExportImport(); renderCombat();
  }

  // initialisé par js/boot.js après chargement des données JSON
  /** Rafraîchit tout ce qui dépend des catalogues (après édition d'une carte). */
  function refreshCartes() {
    remplirListesDeCartes();

    if (window.CardBuilder && window.CardBuilder.remplirListeDesCartes) window.CardBuilder.remplirListeDesCartes();

    renderCartes();
    renderCombat();
  }

  window.App = { init: init, render: renderCombat, refreshCartes: refreshCartes };
})();
