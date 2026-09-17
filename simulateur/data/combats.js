/* =============================================================================
 *  COMBATS PRÉ-ENREGISTRÉS  —  La Forteresse de l'Envie
 * -----------------------------------------------------------------------------
 *  Rencontres prêtes à charger d'un clic (bouton « ⚔️ Combats »). Charger un
 *  combat REMPLACE l'état courant : les combattants sont recréés à neuf (PV au
 *  max, PA/Shell à 0, aucun jeton, roue réinitialisée case 1).
 *
 *  Pour ajouter un combat, copiez un bloc et changez les champs :
 *
 *    id          : identifiant unique (sans espace)
 *    nom         : nom affiché dans la liste
 *    lieu        : où se déroule la rencontre (affiché en sous-titre)
 *    difficulte  : entier, reprend le `difficulty` de la fiche de combat du vault
 *    resume      : la « Solution express » — comment on gagne, en une phrase
 *    notes       : [] conseils de mise en place lus au chargement (journal)
 *    combattants : [] les fiches, dans l'ordre d'ajout
 *
 *  Un combattant PJ    : { kind:"pj", name, classeId, level, bonus{}, armeId,
 *                          loadout:{ sorts[], defense, shell } }
 *  Un combattant monstre : { kind:"monstre", name, level, stats{}, passif,
 *                          attaques[], defense{} }  — ou monstreId pour
 *                          reprendre tel quel un preset de data/monstres.js.
 *
 *  Les identifiants de sorts/armes sont ceux de data/sorts.json et
 *  data/armes.json ; les classes celles de data/classes.js.
 * ===========================================================================*/
window.DB = window.DB || {};
window.DB.combats = [
  {
    id: "soldat-bleu",
    nom: "Le Soldat Bleu",
    lieu: "La Couronne — Plaine de l'ennui (tout premier combat)",
    difficulte: 1,
    resume: "Le géant bloque TOUT tant qu'il porte son armure spirituelle. On ne le tue pas au " +
      "bourrinage : on la contourne (Lame vibrante, dégâts bruts, jetons) ou on attend qu'il " +
      "lance Bannissement, qui la lui fait perdre définitivement.",
    notes: [
      "Départ solo : dans la fiction, un seul PJ touche le monolithe et ouvre le combat ; les autres meurent de chaud dans la plaine et réapparaissent un par un. Pour le rejouer ainsi, marquez 3 PJ « ⛔ Bloqué » et débloquez-les au fil des tours.",
      "Passif : dès qu'il est attaqué pendant le tour des joueurs, il s'équipe de son armure spirituelle APRÈS l'attaque — le premier coup passe donc toujours.",
      "Coup de chance scripté : au tout premier coup encaissé, le fragment de la cage se fissure et tombe. Les PJ qui meurent réapparaissent au nord, dans le combat, en boucle.",
      "Le géant est de niveau 3 (16 PV) face à des PJ de niveau 1, mais sa difficulté tient d'abord à sa défense : tant que l'armure tient, la réserve de vie ne sert à rien."
    ],
    combattants: [
      /* --------------------------- les 4 PJ ---------------------------- */
      {
        kind: "pj",
        name: "Rempart",
        classeId: "chevalier",
        level: 1,
        // 6 + 6 = 12 points de bonus → CON 12 (+1), FOR 12 (+1), VIT 3, VOL 3
        bonus: { CON: 6, FOR: 6, VIT: 0, CTRL: 0, INT: 0, VOL: 0 },
        armeId: "epee-courte-usee",
        loadout: {
          sorts: ["benediction-chevaliere", "organisation-strategique", "benediction-magicien"],
          defense: "defense-simple",
          shell: "courage-artificiel"
        }
      },
      {
        kind: "pj",
        name: "Sylve",
        classeId: "mage",
        level: 1,
        // 5 + 5 + 2 = 12 → CTRL 12 (+1), INT 12 (+1), VOL 4, VIT 2
        bonus: { CON: 0, FOR: 0, VIT: 2, CTRL: 5, INT: 5, VOL: 0 },
        armeId: "vieux-baton",
        loadout: {
          sorts: ["hall-humettes", "decharge-opportuniste", "surcharge-mage", "explosion-sismique"],
          defense: "reflet",
          shell: "acces-gratuit"
        }
      },
      {
        kind: "pj",
        name: "Vif",
        classeId: "dueliste",
        level: 1,
        // 5 + 5 + 2 = 12 → FOR 12 (+1), VIT 12 (+1), CON 6 (0)
        bonus: { CON: 2, FOR: 5, VIT: 5, CTRL: 0, INT: 0, VOL: 0 },
        armeId: "lame-vibrante",
        loadout: {
          sorts: ["opportuniste", "affaiblissement"],
          defense: "esquive-opportuniste",
          shell: "speed-hack"
        }
      },
      {
        kind: "pj",
        name: "Ombre",
        classeId: "scelerat",
        level: 1,
        // 6 + 4 + 2 = 12 → CTRL 12 (+1), VIT 10 (0), CON 6 (0)
        bonus: { CON: 2, FOR: 0, VIT: 4, CTRL: 6, INT: 0, VOL: 0 },
        armeId: "dague-double-tranchant",
        loadout: {
          sorts: ["ordonner", "evolution", "sous-pression"],
          defense: "tendre-autre-joue",
          shell: "controle-cible"
        }
      },
      /* ---------------------------- le géant ---------------------------- */
      {
        kind: "monstre",
        monstreId: "soldat-bleu"
      }
    ]
  }
];
