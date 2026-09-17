/* =============================================================================
 *  MONSTRES (bestiaire pré-rempli)  —  La Forteresse de l'Envie
 * -----------------------------------------------------------------------------
 *  Stats de base + passif + attaques + défense (cartes / sélection d'action).
 *  PV et cases sont calculés par le simulateur (mêmes formules que les PJ).
 *
 *    passif   : texte affiché en encadré sur la fiche
 *    attaques : [ "id-de-carte", … ] — cartes du catalogue data/cartes-monstres.json
 *    defense  : "id-de-carte" — UNE seule défense, comme les PJ
 *
 *  Un monstre ne décrit plus ses effets lui-même : il **référence des cartes**.
 *  On crée d'abord la carte (onglet Éditeur → « Attaque de monstre » / « Défense
 *  de monstre »), puis on l'attache ici ou via l'autocomplétion de la modale.
 *  Modifier la carte met à jour tous les monstres qui la portent.
 * ===========================================================================*/
window.DB = window.DB || {};
window.DB.monstres = [
  {
    id: "soldat-bleu", nom: "Le Soldat Bleu", level: 3,
    stats: { CON: 0, FOR: 10, VIT: 0, CTRL: 0, INT: 0, VOL: 2 },
    passif: "Apparence de géant vulnérable + casque magique. Lorsqu'il est attaqué pendant le tour des joueurs, il s'équipe de son Armure spirituelle APRÈS l'attaque (Jet d'observation INT pour la repérer). Après avoir lancé Bannissement, il perd définitivement l'armure.",
    attaques: ["morgenstern-du-geant-bleu", "bannissement-du-soldat-bleu"],
    defense: "garde-du-geant",
    notes: ""
  },
  {
    id: "lapin-rouge", nom: "Lapin rouge aux yeux bleus (exemple)", level: 10,
    stats: { CON: 10, FOR: 10, VIT: 0, CTRL: 0, INT: 10, VOL: 2 },
    passif: "Fiche d'exemple. Les stats servent surtout aux Jets de sauvegarde (JdS).",
    attaques: ["coup-de-boule", "feu-infernal"],
    defense: "tu-as-ose",
    notes: ""
  }
];
