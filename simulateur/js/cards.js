/* =============================================================================
 *  CARTES  —  sorts & armes, recto/verso, format imprimable
 * -----------------------------------------------------------------------------
 *  Direction artistique « Arcane Glitch » — voir ART_DIRECTION.md / css/cards.css.
 *  Chaque carte a une ZONE ILLUSTRATION (.carte-art) : si l'objet possède un
 *  champ `image` (URL/chemin), il est utilisé en fond ; sinon un glyphe arcanique
 *  animé sert de placeholder. Le verso porte le tableau de résolution.
 * ===========================================================================*/
window.Cards = (function () {

  const TYPE_LABEL = {
    attaque: "Attaque", defense: "Défense", soin: "Soin",
    passif: "Passif", shell: "Shell Control", utilitaire: "Utilitaire", arme: "Arme"
  };
  const TYPE_GLYPH = {
    attaque: "✦", defense: "❖", soin: "✚", passif: "✸",
    utilitaire: "⚙", shell: ">_", arme: "⚔"
  };

  // Dossier de base des illustrations : on ne stocke QUE le nom du fichier dans
  // les données (champ `image`), le render concatène le chemin ici.
  const IMG_BASE = "assets/cartes/";

  /** Construit l'URL d'image : juste un nom -> IMG_BASE+nom ; chemin/URL -> tel quel. */
  function imgUrl(name) {
    if (!name) return null;
    name = String(name).trim();
    if (!name) return null;
    if (/^(https?:|data:|\/)/i.test(name) || name.indexOf("/") >= 0) return name;
    return IMG_BASE + name;
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderTable(table) {
    if (!table || !table.entetes || !table.lignes) return "";
    const head = table.entetes.map(h => `<th>${esc(h)}</th>`).join("");
    const rows = table.lignes.map(l =>
      `<tr>${l.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("");
    return `<table class="carte-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  }

  /* --- Une table = UN SEUL jet dans UN SEUL contexte (cf. gameplay/Combat.md).
   *     Une condition d'ÉTAT (armure portée, phase de combat…) ne se met donc pas
   *     en ligne : l'entrée porte alors `tables: [{ titre, entetes, lignes }, …]`,
   *     une table par état. `table` (au singulier) reste accepté. --- */

  /* --- EFFETS : le champ `html` est la forme éditable de référence (tableaux
   *     écrits directement en HTML, autant qu'on veut sur une même carte).
   *     `tables` / `table` restent lus pour les données non migrées. --- */

  /** Vrai si la carte a quelque chose à afficher au verso. */
  function aDesEffets(entree) {
    if (!entree) return false;

    if (entree.html && String(entree.html).trim()) return true;

    return aUneTable(entree);
  }

  /** Rend les effets d'une carte : HTML libre en priorité, sinon les tables. */
  function renderEffets(entree) {
    if (!entree) return "";

    if (entree.html && String(entree.html).trim()) return `<div class="carte-html">${entree.html}</div>`;

    return renderTables(entree);
  }

  /** Vrai si l'entrée porte au moins une table de résolution. */
  function aUneTable(entree) {
    if (!entree) return false;

    if (Array.isArray(entree.tables) && entree.tables.length) return true;

    return !!(entree.table && entree.table.entetes);
  }

  /** Rend toutes les tables d'une entrée, chacune précédée du titre de son état. */
  function renderTables(entree) {
    if (!entree) return "";

    if (!Array.isArray(entree.tables) || !entree.tables.length) return renderTable(entree.table);

    return entree.tables.map(table => {
      let titre = "";

      if (table.titre) titre = `<div class="carte-table-titre">${esc(table.titre)}</div>`;

      return titre + renderTable(table);
    }).join("");
  }

  /** Zone illustration : image de fond OU glyphe arcanique animé. */
  function artHtml(type, image) {
    const url = imgUrl(image);
    if (url) {
      // background-image en inline direct (var(--img) peu fiable, notamment sous Firefox)
      return `<div class="carte-art has-img"><div class="carte-art-img" style="background-image:url('${esc(url)}')"></div></div>`;
    }
    return `<div class="carte-art no-img">
      <div class="carte-art-glow"></div>
      <span class="carte-art-glyph">${TYPE_GLYPH[type] || "✶"}</span>
    </div>`;
  }

  /** Carte de sort. */
  function sortCard(s) {
    const type = s.type || "utilitaire";
    const meta = [];
    if (s.pa && s.pa !== "—") meta.push(`<span class="badge badge-pa">${esc(s.pa)} PA</span>`);
    if (s.de) meta.push(`<span class="badge badge-de">${esc(s.de)}</span>`);

    const recto = `
      <div class="carte-face carte-recto type-${type}">
        ${artHtml(type, s.image)}
        <div class="carte-coin">N${s.niveau || 1}</div>
        <div class="carte-body">
          <div class="carte-type">${TYPE_LABEL[type] || type}</div>
          <h3 class="carte-nom">${esc(s.nom)}</h3>
          <div class="carte-meta">${meta.join(" ")}</div>
          ${s.flavor ? `<p class="carte-flavor">« ${esc(s.flavor)} »</p>` : ""}
          ${s.desc ? `<p class="carte-desc">${esc(s.desc)}</p>` : ""}
          <div class="carte-flip-hint">↻ retourner</div>
        </div>
      </div>`;

    const verso = `
      <div class="carte-face carte-verso type-${type}">
        <div class="carte-body verso-body">
          <div class="carte-type">${esc(s.nom)}</div>
          ${s.desc && aDesEffets(s) ? `<p class="carte-desc small">${esc(s.desc)}</p>` : ""}
          ${renderEffets(s)}
          ${(s.notes || []).map(n => `<p class="carte-note">ℹ︎ ${esc(n)}</p>`).join("")}
          ${!aDesEffets(s) ? `<p class="carte-desc">${esc(s.desc || "")}</p>` : ""}
          <div class="carte-flip-hint">↻ recto</div>
        </div>
      </div>`;

    return wrap(recto, verso, type, "sort");
  }

  /** Carte d'arme. */
  function armeCard(a) {
    const recto = `
      <div class="carte-face carte-recto type-arme">
        ${artHtml("arme", a.image)}
        <div class="carte-coin">${esc(a.poids)}⚖</div>
        <div class="carte-body">
          <div class="carte-type">Arme · ${esc(a.provenance || "")}</div>
          <h3 class="carte-nom">${esc(a.nom)}</h3>
          <div class="carte-meta">${a.niveauMin ? `<span class="badge">Niv. min ${a.niveauMin}</span>` : ""}</div>
          ${a.flavor ? `<p class="carte-flavor">« ${esc(a.flavor)} »</p>` : ""}
          <div class="carte-flip-hint">↻ retourner</div>
        </div>
      </div>`;
    const verso = `
      <div class="carte-face carte-verso type-arme">
        <div class="carte-body verso-body">
          <div class="carte-type">${esc(a.nom)}</div>
          ${renderEffets(a)}
          <div class="carte-flip-hint">↻ recto</div>
        </div>
      </div>`;
    return wrap(recto, verso, "arme", "arme");
  }

  /** Carte d'attaque/défense de monstre. type = "attaque" | "defense". */
  function mobCard(entry, type) {
    const label = type === "defense" ? "Défense (PNJ)" : "Attaque (PNJ)";
    const recto = `
      <div class="carte-face carte-recto type-${type}">
        ${artHtml(type, entry.image)}
        <div class="carte-body">
          <div class="carte-type">${label}</div>
          <h3 class="carte-nom">${esc(entry.nom)}</h3>
          <div class="carte-meta">${entry.de ? `<span class="badge badge-de">${esc(entry.de)}</span>` : ""}</div>
          ${entry.desc ? `<p class="carte-desc">${esc(entry.desc)}</p>` : ""}
          <div class="carte-flip-hint">↻ retourner</div>
        </div>
      </div>`;
    const verso = `
      <div class="carte-face carte-verso type-${type}">
        <div class="carte-body verso-body">
          <div class="carte-type">${esc(entry.nom)}</div>
          ${renderEffets(entry)}
          ${!aDesEffets(entry) ? `<p class="carte-desc">${esc(entry.desc || "")}</p>` : ""}
          <div class="carte-flip-hint">↻ recto</div>
        </div>
      </div>`;
    return wrap(recto, verso, type, "mob");
  }

  function wrap(recto, verso, type, kind) {
    const el = document.createElement("div");
    el.className = "carte type-border-" + type;
    el.dataset.kind = kind;
    el.dataset.type = type;
    el.innerHTML = `<div class="carte-inner">${recto}${verso}</div>`;
    el.addEventListener("click", () => el.classList.toggle("flipped"));
    return el;
  }

  /** Convertit d'anciennes données `table`/`tables` en HTML éditable (migration
   *  d'une carte ouverte dans l'Éditeur). */
  function tablesEnHtml(entree) {
    return renderTables(entree);
  }

  return { sortCard, armeCard, mobCard, tablesEnHtml, TYPE_LABEL, TYPE_GLYPH };
})();
