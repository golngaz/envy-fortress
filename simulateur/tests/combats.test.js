/* =============================================================================
 *  TESTS UNITAIRES — Combats pré-enregistrés (data/combats.js)
 * -----------------------------------------------------------------------------
 *  Exécution :
 *   • Node       : `npm test` (ou `node tests/run.js`).
 *   • Navigateur : page dédiée `tests/index.html` (servie par le serveur).
 *
 *  Ces tests ne vérifient PAS une mécanique de jeu : ils vérifient que les
 *  fiches enregistrées en dur restent **cohérentes avec les règles et avec les
 *  autres fichiers de données**. Ils cassent donc si :
 *   • un sort / une arme / une classe référencé disparaît ou change d'id ;
 *   • un PJ n'a plus exactement 12 points de bonus, ou dépasse 6 sorts ;
 *   • un monstre pointe vers un preset absent du bestiaire ;
 *   • les stats dérivées (PV, cases) ne correspondent plus aux formules.
 * ===========================================================================*/
(function (root, factory) {
  "use strict";
  var T = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = T;
  if (typeof window !== "undefined") window.CombatsTests = T;
})(this, function () {
  "use strict";

  var enNode = (typeof module !== "undefined" && module.exports);

  /* --- Sous Node, `js/rules.js` et les `data/*.js` s'écrivent dans `window` :
   *     on leur fabrique cette portée puis on y relit ce dont on a besoin.
   *     Dans le navigateur, tout est déjà chargé par la page de tests.       --- */
  function chargerPortee() {

    if (!enNode) return window;

    var fs = require("fs");
    var path = require("path");
    var dossier = path.join(__dirname, "..");
    var portee = { DB: {} };
    ["js/rules.js", "data/classes.js", "data/monstres.js", "data/combats.js"].forEach(function (fichier) {
      var source = fs.readFileSync(path.join(dossier, fichier), "utf8");
      new Function("window", source)(portee);
    });
    portee.DB.sorts = JSON.parse(fs.readFileSync(path.join(dossier, "data/sorts.json"), "utf8"));
    portee.DB.armes = JSON.parse(fs.readFileSync(path.join(dossier, "data/armes.json"), "utf8"));
    portee.DB.cartesMonstres = JSON.parse(fs.readFileSync(path.join(dossier, "data/cartes-monstres.json"), "utf8"));
    return portee;
  }

  var portee = chargerPortee();
  var Rules = portee.Rules;
  var DB = portee.DB;

  var POINTS_DE_BONUS = 12;   // cf. gameplay/Création de personnage.md
  var SORTS_MAXIMUM = 6;      // 6 sorts + 1 défense + 1 Shell Control

  function identifiants(collection) {
    return (collection || []).map(function (entree) { return entree.id; });
  }

  function statsFinales(fichePersonnage) {
    var classe = (DB.classes || []).find(function (entree) { return entree.id === fichePersonnage.classeId; });

    if (!classe) return null;

    return Rules.statsPersonnage(classe, fichePersonnage.bonus || {});
  }

  /* --------------------------------------------------------------------------
   *  Chaque combat enregistré est valide et complet.
   * ------------------------------------------------------------------------ */
  function suiteIntegriteDesCombats(eq) {
    var combats = DB.combats || [];
    eq("au moins un combat pré-enregistré", combats.length > 0, true);

    var identifiantsDeSorts = identifiants(DB.sorts);
    var identifiantsDArmes = identifiants(DB.armes);
    var identifiantsDeClasses = identifiants(DB.classes);
    var identifiantsDeMonstres = identifiants(DB.monstres);

    combats.forEach(function (combat) {
      var prefixe = "combat « " + combat.id + " » : ";
      eq(prefixe + "a un nom", typeof combat.nom === "string" && combat.nom.length > 0, true);
      eq(prefixe + "a un résumé (solution express)", typeof combat.resume === "string" && combat.resume.length > 0, true);
      eq(prefixe + "a des combattants", (combat.combattants || []).length > 0, true);

      var nombreDeJoueurs = 0;
      var nombreDEnnemis = 0;

      (combat.combattants || []).forEach(function (fiche, index) {
        var nom = prefixe + "combattant " + index + " ";

        if (fiche.kind === "pj") {
          nombreDeJoueurs++;
          var totalDesBonus = Rules.STATS.reduce(function (somme, statistique) {
            return somme + ((fiche.bonus || {})[statistique] || 0);
          }, 0);
          eq(nom + "(" + fiche.name + ") a une classe connue",
            identifiantsDeClasses.indexOf(fiche.classeId) >= 0, true);
          eq(nom + "(" + fiche.name + ") répartit " + POINTS_DE_BONUS + " points",
            totalDesBonus, POINTS_DE_BONUS);
          eq(nom + "(" + fiche.name + ") a une arme connue",
            identifiantsDArmes.indexOf(fiche.armeId) >= 0, true);

          var equipement = fiche.loadout || {};
          eq(nom + "(" + fiche.name + ") équipe au plus " + SORTS_MAXIMUM + " sorts",
            (equipement.sorts || []).length <= SORTS_MAXIMUM, true);
          (equipement.sorts || []).forEach(function (identifiantDeSort) {
            eq(nom + "(" + fiche.name + ") connaît le sort " + identifiantDeSort,
              identifiantsDeSorts.indexOf(identifiantDeSort) >= 0, true);
          });
          eq(nom + "(" + fiche.name + ") a une défense connue",
            identifiantsDeSorts.indexOf(equipement.defense) >= 0, true);
          eq(nom + "(" + fiche.name + ") a un Shell Control connu",
            identifiantsDeSorts.indexOf(equipement.shell) >= 0, true);
          return;
        }

        nombreDEnnemis++;

        if (fiche.monstreId) {
          eq(nom + "pointe vers un monstre du bestiaire",
            identifiantsDeMonstres.indexOf(fiche.monstreId) >= 0, true);
          return;
        }

        eq(nom + "(monstre libre) a des stats", !!fiche.stats, true);
      });

      eq(prefixe + "oppose des PJ à des ennemis", nombreDeJoueurs > 0 && nombreDEnnemis > 0, true);
    });
  }

  /* --------------------------------------------------------------------------
   *  Le groupe du Soldat Bleu : stats dérivées attendues (garde-fou d'équilibrage).
   * ------------------------------------------------------------------------ */
  function suiteGroupeDuSoldatBleu(eq) {
    var combat = (DB.combats || []).find(function (entree) { return entree.id === "soldat-bleu"; });
    eq("le combat du Soldat Bleu existe", !!combat, true);

    if (!combat) return;

    var attendus = {
      Rempart: { PV: 14, casesABS: 2 },
      Sylve: { PV: 11, casesABS: 1 },
      Vif: { PV: 12, casesABS: 5 },
      Ombre: { PV: 12, casesABS: 4 }
    };

    Object.keys(attendus).forEach(function (nom) {
      var fiche = combat.combattants.find(function (entree) { return entree.name === nom; });
      eq(nom + " est dans le combat", !!fiche, true);

      if (!fiche) return;

      var derive = Rules.derive(statsFinales(fiche), fiche.level || 1);
      eq(nom + " a " + attendus[nom].PV + " PV", derive.PV, attendus[nom].PV);
      eq(nom + " avance de " + attendus[nom].casesABS + " cases", derive.casesABS, attendus[nom].casesABS);
    });

    var geant = (DB.monstres || []).find(function (entree) { return entree.id === "soldat-bleu"; });
    eq("le géant est au bestiaire", !!geant, true);

    if (!geant) return;

    // niveau 3 face à des PJ de niveau 1 : on fige la valeur calculée
    eq("le géant est de niveau 3", geant.level, 3);
    eq("le géant a 16 PV", Rules.derive(geant.stats, geant.level).PV, 16);
    eq("le géant avance d'1 case", Rules.derive(geant.stats, geant.level).casesABS, 1);
  }

  /* --------------------------------------------------------------------------
   *  Les monstres du bestiaire référencent des CARTES qui existent vraiment.
   * ------------------------------------------------------------------------ */
  function suiteCartesDesMonstres(eq) {
    var cartes = DB.cartesMonstres || [];
    var identifiantsDeCartes = identifiants(cartes);
    eq("le catalogue de cartes monstres n'est pas vide", cartes.length > 0, true);

    cartes.forEach(function (carte) {
      var prefixe = "carte monstre « " + carte.id + " » : ";
      eq(prefixe + "a un nom", typeof carte.nom === "string" && carte.nom.length > 0, true);
      eq(prefixe + "est une attaque ou une défense",
        ["attaque", "defense"].indexOf(carte.type) >= 0, true);
      eq(prefixe + "a des effets (html) ou une description",
        !!(carte.html || carte.desc), true);
    });

    (DB.monstres || []).forEach(function (monstre) {
      var prefixe = "monstre « " + monstre.id + " » : ";
      var attaques = monstre.attaques || [];
      eq(prefixe + "a au moins une attaque", attaques.length > 0, true);

      attaques.forEach(function (identifiantDAttaque) {
        eq(prefixe + "connaît la carte d'attaque " + identifiantDAttaque,
          identifiantsDeCartes.indexOf(identifiantDAttaque) >= 0, true);
      });

      eq(prefixe + "n'a qu'UNE défense (comme un PJ)", typeof monstre.defense === "string", true);
      eq(prefixe + "connaît sa carte de défense " + monstre.defense,
        identifiantsDeCartes.indexOf(monstre.defense) >= 0, true);
    });
  }

  /* --------------------------------------------------------------------------
   *  Toutes les cartes joueurs portent leurs effets en HTML éditable.
   * ------------------------------------------------------------------------ */
  function suiteEffetsEnHtml(eq) {
    var cartes = (DB.sorts || []).concat(DB.armes || []).concat(DB.cartesMonstres || []);

    cartes.forEach(function (carte) {
      var aDuHtml = typeof carte.html === "string" && carte.html.length > 0;
      var aUneVieilleTable = !!(carte.table || carte.tables);
      eq("carte « " + carte.id + " » : effets en html (plus de table structurée)",
        aUneVieilleTable === false, true);

      if (aDuHtml) {
        eq("carte « " + carte.id + " » : le html est équilibré (<table> fermées)",
          (carte.html.match(/<table/g) || []).length === (carte.html.match(/<\/table>/g) || []).length, true);
      }
    });
  }

  var SUITES = [
    suiteIntegriteDesCombats,
    suiteGroupeDuSoldatBleu,
    suiteCartesDesMonstres,
    suiteEffetsEnHtml
  ];

  return { SUITES: SUITES };
});
