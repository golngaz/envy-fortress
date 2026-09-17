/* =============================================================================
 *  ÉDITEUR DE CARTES  —  création ET modification, écriture dans data/
 * -----------------------------------------------------------------------------
 *  Une carte se compose ici puis se **sauvegarde sur le serveur** (upsert par
 *  `id` dans data/sorts.json, data/armes.json ou data/cartes-monstres.json).
 *
 *  Deux familles :
 *    • CARTES JOUEURS  — sorts (attaque/soin/utilitaire/défense/passif/shell)
 *      et armes ; ce sont elles qu'un PJ équipe.
 *    • CARTES MONSTRES — attaques et défenses de PNJ ; un monstre en référence
 *      plusieurs en attaque et UNE en défense, exactement comme un PJ.
 *
 *  Les EFFETS sont écrits en **HTML libre** (champ `html`) : on peut donc poser
 *  plusieurs tableaux sur une même carte (une table par condition d'état, cf.
 *  gameplay/Combat.md). L'éditeur de tableau plus bas n'est qu'un **générateur** :
 *  il fabrique le HTML d'un tableau, à insérer dans le champ.
 * ===========================================================================*/
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const escAttr = s => String(s == null ? "" : s).replace(/"/g, "&quot;");
  const num = (v, f) => { const n = parseInt(v, 10); return isNaN(n) ? f : n; };

  // état du GÉNÉRATEUR de tableau (sert seulement à produire du HTML à insérer)
  // en-tête de 1re colonne laissé VIDE : c'est le dé de la carte (ex. « 1D10(+INT) »),
  // saisi à la main — on n'écrit plus le sigle « DD », redondant sur une table de combat
  let table = { entetes: ["", "Effet"], lignes: [["1+", ""]] };

  let idEnCoursDEdition = null;   // id de la carte chargée (null = création)

  function slug(s) {
    return String(s || "").toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "carte";
  }

  /** Comparaison tolérante : casse, accents et espaces multiples ignorés. */
  function normaliser(valeur) {
    return String(valeur == null ? "" : valeur).toLowerCase()
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/\s+/g, " ").trim();
  }

  /* ==========================================================================
   *  Catalogues : quelle famille de carte on édite
   * ========================================================================*/

  /** Catégorie choisie : "sort" | "arme" | "monstre-attaque" | "monstre-defense". */
  function categorie() {
    return $("#eb-kind").value;
  }
  function estArme() { return categorie() === "arme"; }
  function estCarteDeMonstre() { return categorie().indexOf("monstre-") === 0; }

  /** Type de carte serveur (`kind` de l'API) pour la catégorie courante. */
  function kindServeur() {
    if (estArme()) return "arme";

    if (estCarteDeMonstre()) return "carte-monstre";

    return "sort";
  }

  /** Tableau de la session (window.DB) qui contient cette famille de cartes. */
  function catalogueCourant() {
    window.DB = window.DB || {};

    if (estArme()) return (window.DB.armes = window.DB.armes || []);

    if (estCarteDeMonstre()) return (window.DB.cartesMonstres = window.DB.cartesMonstres || []);

    return (window.DB.sorts = window.DB.sorts || []);
  }

  /* ==========================================================================
   *  Chargement d'une carte existante (édition)
   * ========================================================================*/

  /** Tous les catalogues, avec la catégorie d'édition correspondante. */
  function tousLesCatalogues() {
    window.DB = window.DB || {};
    return [
      { categorie: "sort", cartes: window.DB.sorts || [] },
      { categorie: "arme", cartes: window.DB.armes || [] },
      { categorie: null, cartes: window.DB.cartesMonstres || [] }   // déduite du type
    ];
  }

  /** Catégorie d'édition d'une carte de monstre (attaque ou défense). */
  function categorieDeCarteMonstre(carte) {
    return carte.type === "defense" ? "monstre-defense" : "monstre-attaque";
  }

  /** Remplit l'autocomplétion avec TOUTES les cartes, tous catalogues confondus :
   *  on peut charger n'importe quelle carte sans choisir sa catégorie d'abord. */
  function remplirListeDesCartes() {
    const liste = $("#dl-eb-cartes");

    if (!liste) return;

    const options = [];
    tousLesCatalogues().forEach(source => {
      source.cartes.forEach(carte => {
        // pas de contenu ni de `label` : certains navigateurs insèrent le texte
        // de l'option à la place de sa valeur (on récupérait le dé au lieu du nom)
        options.push(`<option value="${escAttr(carte.nom)}"></option>`);
      });
    });
    liste.innerHTML = options.join("");
  }

  /** Retrouve une carte dans N'IMPORTE quel catalogue, par nom ou par id.
   *  Renvoie { carte, categorie } pour que l'éditeur bascule tout seul. */
  function trouverCarte(recherche) {
    const cible = normaliser(recherche);

    if (!cible) return null;

    let trouvee = null;
    tousLesCatalogues().forEach(source => {
      if (trouvee) return;

      const carte = source.cartes.find(entree =>
        normaliser(entree.nom) === cible || normaliser(entree.id) === cible);

      if (carte) trouvee = { carte: carte, categorie: source.categorie || categorieDeCarteMonstre(carte) };
    });

    if (trouvee) return trouvee;

    // saisie partielle : acceptée seulement si elle ne désigne qu'une seule carte
    const candidats = [];
    tousLesCatalogues().forEach(source => {
      source.cartes.forEach(carte => {
        if (normaliser(carte.nom).indexOf(cible) >= 0) {
          candidats.push({ carte: carte, categorie: source.categorie || categorieDeCarteMonstre(carte) });
        }
      });
    });

    if (candidats.length === 1) return candidats[0];

    return null;
  }

  /** Recopie une carte dans le formulaire pour la modifier (bascule la catégorie). */
  function chargerCarte(carte, categorieDeLaCarte) {
    if (!carte) return;

    if (categorieDeLaCarte) $("#eb-kind").value = categorieDeLaCarte;

    idEnCoursDEdition = carte.id;
    $("#eb-id").value = carte.id;
    $("#eb-nom").value = carte.nom || "";
    $("#eb-image").value = carte.image || "";
    $("#eb-de").value = carte.de || "";
    $("#eb-flavor").value = carte.flavor || "";
    $("#eb-desc").value = carte.desc || "";
    $("#eb-html").value = carte.html || htmlDepuisTables(carte);
    $("#eb-notes").value = (carte.notes || []).join("\n");

    if (estArme()) {
      $("#eb-prov").value = carte.provenance || "depart";
      $("#eb-poids").value = carte.poids || 0;
      $("#eb-nivmin").value = carte.niveauMin || 0;
    } else if (!estCarteDeMonstre()) {
      $("#eb-type").value = carte.type || "attaque";
      $("#eb-niveau").value = carte.niveau || 1;
      $("#eb-pa").value = carte.pa || "";
    }

    setMsg("Carte « " + carte.nom + " » chargée — modifie puis 💾 Sauvegarder.");
    refresh();
  }

  /** Convertit d'anciennes données `table`/`tables` en HTML éditable. */
  function htmlDepuisTables(carte) {
    if (!window.Cards || !window.Cards.tablesEnHtml) return "";

    return window.Cards.tablesEnHtml(carte);
  }

  /** Repart d'une carte vierge. */
  function nouvelleCarte() {
    idEnCoursDEdition = null;
    ["eb-id", "eb-nom", "eb-image", "eb-de", "eb-flavor", "eb-desc", "eb-html", "eb-notes", "eb-pa"]
      .forEach(identifiant => { const champ = $("#" + identifiant); if (champ) champ.value = ""; });
    setMsg("");
    refresh();
  }

  /* ==========================================================================
   *  Générateur de tableau → HTML
   * ========================================================================*/
  function renderTableEditor() {
    const nombreDeColonnes = table.entetes.length;
    const colonnes = `repeat(${nombreDeColonnes}, 1fr) auto`;
    let h = `<div class="ebt-row ebt-head" style="grid-template-columns:${colonnes}">`;
    table.entetes.forEach((entete, ci) =>
      h += `<input class="ebt-h" data-ci="${ci}" value="${escAttr(entete)}" placeholder="En-tête ${ci + 1}"/>`);
    h += `<span class="ebt-corner">en-têtes</span></div>`;
    table.lignes.forEach((ligne, ri) => {
      h += `<div class="ebt-row" style="grid-template-columns:${colonnes}">`;
      for (let ci = 0; ci < nombreDeColonnes; ci++)
        h += `<input class="ebt-c" data-ri="${ri}" data-ci="${ci}" value="${escAttr(ligne[ci] || "")}" placeholder="…"/>`;
      h += `<button type="button" class="ebt-delrow" data-ri="${ri}" title="Supprimer la ligne">✕</button></div>`;
    });
    $("#eb-table").innerHTML = h;
  }

  function addCol() { table.entetes.push(""); table.lignes.forEach(l => l.push("")); refresh(); }
  function delCol() {
    if (table.entetes.length <= 1) return;
    table.entetes.pop(); table.lignes.forEach(l => l.pop()); refresh();
  }
  function addRow() { table.lignes.push(table.entetes.map(() => "")); refresh(); }

  /** Fabrique le HTML du tableau en cours de composition. */
  function tableEnHtml() {
    const entetes = table.entetes.map(entete => `<th>${esc(entete.trim())}</th>`).join("");
    const lignes = table.lignes
      .map(ligne => `    <tr>${ligne.map(cellule => `<td>${esc(cellule.trim())}</td>`).join("")}</tr>`)
      .join("\n");

    return `<table class="carte-table">\n  <thead><tr>${entetes}</tr></thead>\n  <tbody>\n${lignes}\n  </tbody>\n</table>`;
  }

  /** Ajoute le tableau généré (précédé de son titre d'état s'il y en a un). */
  function insererTableau() {
    const titre = $("#eb-table-titre").value.trim();
    const champ = $("#eb-html");
    const morceaux = [];

    if (champ.value.trim()) morceaux.push(champ.value.trim());

    if (titre) morceaux.push(`<div class="carte-table-titre">${esc(titre)}</div>`);

    morceaux.push(tableEnHtml());
    champ.value = morceaux.join("\n");
    flash($("#eb-table-insert"), "✓ Inséré");
    renderPreview();
  }

  function copierTableau() {
    copierTexte(tableEnHtml());
    flash($("#eb-table-copy"), "✓ Copié");
  }

  /* ==========================================================================
   *  Lecture du formulaire → objet carte
   * ========================================================================*/
  function buildCard() {
    const nom = $("#eb-nom").value.trim() || "Nouvelle carte";
    const identifiantSaisi = $("#eb-id").value.trim();
    const image = $("#eb-image").value.trim();
    const de = $("#eb-de").value.trim();
    const flavor = $("#eb-flavor").value.trim();
    const desc = $("#eb-desc").value.trim();
    const html = $("#eb-html").value.trim();
    const carte = { id: identifiantSaisi || slug(nom), nom: nom };

    if (estArme()) {
      carte.provenance = $("#eb-prov").value;
      carte.poids = num($("#eb-poids").value, 0);
      const niveauMinimum = num($("#eb-nivmin").value, 0);

      if (niveauMinimum) carte.niveauMin = niveauMinimum;
    } else if (estCarteDeMonstre()) {
      carte.type = categorie() === "monstre-defense" ? "defense" : "attaque";
      carte.camp = "monstre";
    } else {
      carte.type = $("#eb-type").value;
      carte.niveau = num($("#eb-niveau").value, 1);
      const pointsDAction = $("#eb-pa").value.trim();

      if (pointsDAction) carte.pa = pointsDAction;
    }

    if (de) carte.de = de;

    if (flavor) carte.flavor = flavor;

    if (desc) carte.desc = desc;

    if (image) carte.image = image;

    if (html) carte.html = html;

    const notes = $("#eb-notes").value.split("\n").map(s => s.trim()).filter(Boolean);

    if (notes.length) carte.notes = notes;

    return carte;
  }

  /* ==========================================================================
   *  Aperçu
   * ========================================================================*/
  // aperçu d'image « à la volée » : data URL du fichier uploadé (preview uniquement)
  let uploadDataUrl = null, uploadName = null;

  function renderPreview() {
    const carte = buildCard();
    // pour l'aperçu seulement, si l'image == fichier uploadé, on utilise la data URL
    const carteApercu = (uploadDataUrl && uploadName && carte.image === uploadName)
      ? Object.assign({}, carte, { image: uploadDataUrl }) : carte;
    let element = null;

    if (estArme()) {
      element = window.Cards.armeCard(carteApercu);
    } else if (estCarteDeMonstre()) {
      element = window.Cards.mobCard(carteApercu, carteApercu.type);
    } else {
      element = window.Cards.sortCard(carteApercu);
    }

    const apercu = $("#eb-preview");
    apercu.innerHTML = "";
    apercu.appendChild(element);
    $("#eb-json").value = JSON.stringify(carte, null, 2);
  }

  function refresh() { renderTableEditor(); toggleKindFields(); renderPreview(); }

  function toggleKindFields() {
    const arme = estArme();
    const monstre = estCarteDeMonstre();
    $$(".eb-sort-only").forEach(e => e.style.display = (arme || monstre) ? "none" : "");
    $$(".eb-arme-only").forEach(e => e.style.display = arme ? "" : "none");
    $("#eb-type-wrap").style.display = (arme || monstre) ? "none" : "";
    $("#eb-cible-fichier").textContent = "data/" + fichierCible();
  }

  function fichierCible() {
    if (estArme()) return "armes.json";

    if (estCarteDeMonstre()) return "cartes-monstres.json";

    return "sorts.json";
  }

  /* ==========================================================================
   *  Export / sauvegarde
   * ========================================================================*/
  function copierTexte(texte) {
    try {
      navigator.clipboard.writeText(texte);
    } catch (e) {
      const zone = document.createElement("textarea");
      zone.value = texte;
      document.body.appendChild(zone);
      zone.select();
      document.execCommand("copy");
      zone.remove();
    }
  }

  function copyJSON() {
    copierTexte($("#eb-json").value);
    flash($("#eb-copy"), "✓ Copié");
  }

  function downloadJSON() {
    const carte = buildCard();
    const blob = new Blob([JSON.stringify(carte, null, 2)], { type: "application/json" });
    const lien = URL.createObjectURL(blob);
    const ancre = document.createElement("a");
    ancre.href = lien;
    ancre.download = carte.id + ".json";
    document.body.appendChild(ancre);
    ancre.click();
    ancre.remove();
    setTimeout(() => URL.revokeObjectURL(lien), 1500);
  }

  function addToSession() {
    const carte = buildCard();
    const catalogue = catalogueCourant();
    const index = catalogue.findIndex(entree => entree.id === carte.id);

    if (index >= 0) catalogue[index] = carte; else catalogue.push(carte);

    remplirListeDesCartes();
    flash($("#eb-session"), "✓ Ajoutée (onglet Cartes)");
  }

  function flash(bouton, texte) {
    const ancien = bouton.textContent;
    bouton.textContent = texte;
    setTimeout(() => { bouton.textContent = ancien; }, 1400);
  }

  function setMsg(texte, erreur) {
    const message = $("#eb-msg");
    message.textContent = texte || "";
    message.className = "eb-msg" + (erreur ? " err" : (texte ? " ok" : ""));
  }

  /* ----------------------------------------------- upload image (serveur) */
  function onUpload(e) {
    const fichier = e.target.files && e.target.files[0];

    if (!fichier) return;

    $("#eb-image").value = fichier.name;       // on ne stocke que le nom
    uploadName = fichier.name;
    const lecteur = new FileReader();          // aperçu instantané
    lecteur.onload = ev => { uploadDataUrl = ev.target.result; renderPreview(); };
    lecteur.readAsDataURL(fichier);
    // envoi au serveur (assets/cartes/<nom>)
    setMsg("Envoi de l'image…");
    fetch("api/upload-image?name=" + encodeURIComponent(fichier.name), { method: "POST", body: fichier })
      .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)))
      .then(res => setMsg("✓ image enregistrée : assets/cartes/" + res.name))
      .catch(err => setMsg("⚠️ Upload impossible (" + err.message + ") — aperçu local OK, mais lance le serveur (lancer-simulateur.bat / .sh, ou node server.js) pour enregistrer le fichier.", true));
  }

  /* ----------------------------------------------- sauvegarde sur serveur */
  function saveToServer() {
    const carte = buildCard();
    const renomme = idEnCoursDEdition && idEnCoursDEdition !== carte.id;
    setMsg("Sauvegarde…");
    fetch("api/save-card", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: kindServeur(), card: carte })
    })
      .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)))
      .then(res => {
        // reflète aussi dans la session courante (onglet Cartes)
        const catalogue = catalogueCourant();
        const index = catalogue.findIndex(entree => entree.id === carte.id);

        if (index >= 0) catalogue[index] = carte; else catalogue.push(carte);

        idEnCoursDEdition = carte.id;
        remplirListeDesCartes();
        let message = "✓ Sauvegardé dans data/" + res.file + " — " +
          (res.replaced ? "carte remplacée" : "carte ajoutée") + " (" + res.countInFrieze + " au total).";

        if (renomme) message += " ⚠️ L'id a changé : l'ancienne carte existe toujours, supprime-la depuis l'onglet Cartes.";

        setMsg(message);

        if (window.App && window.App.refreshCartes) window.App.refreshCartes();
      })
      .catch(err => setMsg("⚠️ Sauvegarde impossible (" + err.message +
        "). Lance le serveur (lancer-simulateur.bat / .sh, ou node server.js).", true));
  }

  /* --------------------------------------------------------------- init */
  function init() {
    if (!$("#view-editeur")) return;

    // ré-écoute toutes les saisies du formulaire
    $(".eb-form").addEventListener("input", e => {
      const cible = e.target;

      if (cible.classList.contains("ebt-h")) table.entetes[num(cible.dataset.ci, 0)] = cible.value;
      else if (cible.classList.contains("ebt-c")) table.lignes[num(cible.dataset.ri, 0)][num(cible.dataset.ci, 0)] = cible.value;

      // ne pas re-render le tableau pendant la frappe (perte de focus) :
      if (cible.classList.contains("ebt-h") || cible.classList.contains("ebt-c")) { renderPreview(); return; }

      if (cible.id === "eb-charger") return;   // l'autocomplétion se valide au change

      refresh();
    });

    $(".eb-form").addEventListener("change", e => {
      const cible = e.target;

      if (cible.id === "eb-kind") { remplirListeDesCartes(); nouvelleCarte(); return; }

      if (cible.id === "eb-charger") {
        const trouvee = trouverCarte(cible.value);

        if (!trouvee) { setMsg("Aucune carte « " + cible.value + " » dans les catalogues.", true); return; }

        cible.value = "";
        chargerCarte(trouvee.carte, trouvee.categorie);
      }
    });

    $(".eb-form").addEventListener("click", e => {
      const cible = e.target;

      if (cible.id === "eb-add-col") addCol();

      if (cible.id === "eb-del-col") delCol();

      if (cible.id === "eb-add-row") addRow();

      if (cible.id === "eb-table-insert") insererTableau();

      if (cible.id === "eb-table-copy") copierTableau();

      if (cible.id === "eb-nouvelle") nouvelleCarte();

      if (cible.classList.contains("ebt-delrow")) {
        table.lignes.splice(num(cible.dataset.ri, 0), 1);

        if (!table.lignes.length) table.lignes.push(table.entetes.map(() => ""));

        refresh();
      }
    });

    $("#eb-upload").addEventListener("change", onUpload);
    $("#eb-save").addEventListener("click", saveToServer);
    $("#eb-copy").addEventListener("click", copyJSON);
    $("#eb-download").addEventListener("click", downloadJSON);
    $("#eb-session").addEventListener("click", addToSession);
    remplirListeDesCartes();
    refresh();
  }

  /** Ouvre une carte dans l'éditeur depuis ailleurs (bouton ✏️ de la galerie). */
  function editerCarte(identifiant) {
    const trouvee = trouverCarte(identifiant);

    if (!trouvee) return false;

    chargerCarte(trouvee.carte, trouvee.categorie);
    return true;
  }

  // initialisé par js/boot.js après chargement des données JSON
  window.CardBuilder = {
    init: init,
    remplirListeDesCartes: remplirListeDesCartes,
    editerCarte: editerCarte
  };
})();
