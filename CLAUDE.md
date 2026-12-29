# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Nature du dépôt

Ce dépôt est un **vault Obsidian** (pas un projet logiciel) qui sert de wiki à un
JDR homebrew en français : *La Forteresse de l'Envie*. Le contenu, les noms de
fichiers et les notes sont en **français** — rédige et nomme les fichiers en français.
Le lecteur est soit le **MJ** (Maître du Jeu), soit les joueurs.

## Outillage & commandes

Il n'y a ni build, ni lint, ni suite de tests. La « tooling » se résume à :

- **Synchronisation** : le plugin `obsidian-git` auto-commite avec le message
  `vault backup: {{date}}` (format `YYYY-MM-DD HH:mm:ss`), `pullBeforePush` actif,
  fusion via `merge`. Le travail normal se fait depuis Obsidian ; en CLI, fais des
  commits classiques sur `main`.
- **Simulation de la roue** : la mécanique de la roue d'initiative (ordre de jeu
  basé sur la Vitesse) vit désormais dans le **moteur testé** `simulateur/js/wheel.js`
  (validé par `simulateur/tests/`, lancé via `npm test` ou la page **Tests** de
  l'outil). Il modélise la mécanique décrite dans
  `gameplay/Système de Vitesse (Roue d’Initiative).md`.
- **Simulateur de combat (web)** : dossier `simulateur/` — calculateur/fiche de
  combat en HTML/CSS/JS vanilla (aucun build), serveur **Node zéro dépendance**
  (`server.js`), tout **dockerisé**. C'est une **aide de jeu, pas un moteur** : il
  ne lance aucun dé et ne décide d'aucune victoire — le MJ saisit à la main les
  résultats des jets faits à la table. Détail complet (lancement, architecture,
  formules, roue, fonctionnalités, conventions et style de code) dans la section
  **« Simulateur de combat »** en fin de fichier.
- **Export** : plugin `better-export-pdf` pour générer des PDF de règles/fiches.
- `.gitignore` exclut les caches de workspace Obsidian ; `.gitattributes` force `eol=lf`.
- `jdr.rar` est une archive binaire volumineuse (~22 Mo) — ne pas modifier.

## Organisation du contenu

Dossiers de premier niveau (chacun est une catégorie de wiki) :

- `gameplay/` — règles centrales. **Point d'entrée** : `Livret - Règles à flatifier.md`
  (liste des pages « flatifiées » en un manuel imprimable). Aussi `Glossaire.md` (réf. des
  termes), `traits/` (les 6 stats), `jets/` (jets de dés par stat), `mécaniques/`, `dégats/`.
- `classes/` — classes jouables (Mage, Chevalier, Scélérat, Architecte, Dueliste).
- `cartes/sorts/Niveau N/` — sorts rangés par niveau, avec sous-dossiers thématiques
  (`soin/`, `défense/`, `sorts passifs/`, `Shell control/`).
- `Altérations/` — jetons d'état / statuts (`Jeton …`).
- `cartes/armes/{départ,loot,drop}/` — armes selon leur provenance.
- `monstres/` — bestiaire (+ `monstres/sorts/` pour leurs capacités).
- `campagne/` — contenu de la campagne en cours : `scenarios/`, `combats/` (par
  étage/lieu), `personnages/` (PJ et PNJ).
  - **Fiches de combat** (`combats/…`, suffixées `(combat)` quand le nom entre en
    collision avec un monstre/lore) : chaque fiche **détaille les monstres qui la
    composent** (nombre + wikilinks vers `monstres/`), les **loots spéciaux**
    éventuels, la **musique** d'ambiance et le **contexte** (lieu, déclencheur, lien
    vers le scénario). Frontmatter `difficulty`. Liens externes (audio/vidéo)
    **autorisés ici** (≠ livret). Chaque fiche **s'ouvre sur un résumé très condensé
    de la stratégie/solution** (callout `> [!abstract] Solution express (MJ)`, à lire
    en premier) : en 3-4 lignes, comment on gagne, pour qu'un MJ saisisse la rencontre
    d'un coup d'œil avant le détail.
  - **Système de combat = J-RPG en tour par tour** : on **cible des cibles** (PJ,
    monstres, sbires, victimes), point. **Pas de zones, de positions, de
    portée/déplacement tactique, de couverture/cachettes, ni d'« actions spéciales »
    improvisées** (secouer, escalader, renverser un décor…). Une **AOE** = **plusieurs
    cibles désignées** d'un coup, pas une aire géographique. Pour **retirer une
    altération** à une cible (p. ex. réveiller un charmé), un **allié la frappe** — il
    n'existe pas de manipulation hors-attaque. Conçois les combats dans ce cadre.
  - **Combats = puzzles** : conçois chaque rencontre comme un *combat-puzzle*. Une
    stratégie basique (« on tape la cible la plus proche / la plus en avant jusqu'à
    ce qu'elle tombe ») doit être **volontairement sous-optimale**. Le combat doit
    récompenser la lecture d'un **mécanisme** : une boucle à briser (boss intouchable
    tant que ses serviteurs vivent → cf. [[Maître de la tour]], [[Croque mort gardien]]),
    une **condition** d'ouverture (humilier/isoler une clé de voûte, rompre une
    formation, épuiser une réserve de défense), un ordre d'actions, un usage de l'AOE
    ou d'une altération. Le passif du monstre **est** l'énigme ; explicite
    la solution en note MJ sans la rendre triviale.
  - **Les scénarios renvoient toujours aux combats** par wikilink : un combat n'est
    jamais détaillé dans le scénario, seulement référencé.
- `LORE/` — univers, lieux (étages de la forteresse), familles (`Famille Sombreval`).
- `assets/` — ressources non-wiki : `images/`, `musique/`, `police/`, `bases/`, et les
  sources Photoshop des fiches (`fiche-personnage*.psb`). Référencé par les notes, pas
  du contenu rédigé.
- **Notes de travail à la racine** (méta, hors-wiki) : `TODO.md`, `Equilibrage.md`,
  `brainstorm - idées.md`, `INSPIRATIONS.md`, `Matériel à concevoir.md`, `Musiques.md`,
  `Cheat sheet Obsidian.md`. Ce sont des aide-mémoire de conception, pas des pages de
  jeu — ne pas les traiter comme du wiki ni les inclure dans le livret.

## Conventions à respecter

**Statistiques** — six stats de base partout : `CON` (Constitution), `FOR` (Force),
`VIT` (Vitesse), `CTRL` (Contrôle), `INT` (Intelligence), `VOL` (Volonté). Les classes
et monstres les portent dans le frontmatter YAML. Le **modificateur** d'une stat =
`(stat / 6) - 1`, arrondi à l'inférieur (cf. `gameplay/Création de personnage.md`).

**Frontmatter YAML** — porteur de données structurées, pas que décoratif :
- `joueur: visible` marque une note consultable par les joueurs (sinon réservée au MJ).
- Classes/monstres : `CON/CTRL/FOR/INT/VIT/VOL` + `level`.
- Sorts : `PA` (coût en Points d'Action), `type` (`attaque` · `soin` · `utilitaire` ·
  `défense` · `passif` · `shell` — même vocabulaire que le champ `type` de
  `simulateur/data/sorts.json`) et `cible` (`ennemi` · `ennemis` = **zone/AOE** ·
  `allié` · `alliés` · `soi` · `au choix`). **C'est `cible` qui décide de la défense
  adverse** : `ennemi` → l'ennemi résout sa défense **même si le sort ne fait aucun
  dégât** ; `ennemis` (AOE) et toutes les autres valeurs → **aucune défense** ;
  `au choix` → selon la cible désignée au moment du lancer. Cf. `gameplay/Combat.md`.
- Cartes à charges **uniquement** : `charge` = nombre d'utilisations entre deux Safe zones,
  soit un nombre, soit `niveau` (= niveau du personnage). Ne pas répéter les charges dans
  le texte de la carte. Cf. `gameplay/Safe zones.md`.
- Altérations : `Négatif` (bool), `max` (nb de jetons cumulables).
- Combats : `difficulty`.

**Liens Obsidian** — utilise massivement les wikilinks `[[Nom de note]]` pour relier
sorts, jetons, items et personnages, et les embeds `![[Nom]]` pour inclure une note
(p. ex. l'attaque d'un monstre embarque sa fiche d'arme). Garde ces liens cohérents
quand tu renommes ou crées des notes.

**Mise en forme** — callouts Obsidian (`> [!tip]`, `> [!abstract]`, `> [!info]`,
`> [!danger]`) pour passifs et encadrés ; tableaux de résolution dont la **première
colonne porte le dé seul** (`1D10`, `1D6+1D4(+CTRL)`) et liste les effets par palier
(`4+`, `8`, `10+`…).

**Une table = un seul jet, dans un seul contexte** — les lignes d'une table sont des
**paliers de dé** (chaque ligne remplace la précédente). Une **condition d'état**,
vraie ou fausse **avant** le jet et qui change toute la résolution (armure portée,
phase de combat, jeton subi), n'est **jamais une ligne** : on écrit **une table par
état**, sous un titre `###` qui **nomme l'état** (cf. `monstres/Le Soldat Bleu.md`,
« Avec l'armure spirituelle » / « Sans l'armure »). Une **condition de ligne**, qui
n'affine qu'un seul palier, reste **dans** la table en colonne `Condition`. Côté
simulateur, cela se traduit par `tables: [{ titre, entetes, lignes }, …]` au lieu de
`table` (attaques, défenses, sorts et armes ; `table` reste accepté).

**Fichiers `.base`** — bases de données Obsidian (vues tabulaires), pas du markdown.

## Vocabulaire clé (voir `gameplay/Glossaire.md`)

`PJ` joueur · `PNJ`/`MJ` · `PA` Point d'Action · `PV` Points de Vie · `JdS` Jet de
Sauvegarde · `DD` Degré de Difficulté · **Altération** = état symbolisé par un jeton ·
**Phases de progression** (temps réel) vs **Phases de combat** (tour par tour) ·
**Safe zone** (repos / changement d'équipement).

**Vocabulaire imposé (ne pas dévier)** :
- **Durée d'un jeton** : il **perd 1 tour** / **gagne 1 tour** (jamais « descend »,
  « réduit », « décale d'un cran ») ; à 0 il **expire**. `case` reste réservé à la
  **roue d'initiative**. **Retirer** un jeton = l'enlever **avant terme** ; **perdre
  1 jeton** = en enlever un d'une pile (cumul). Piste : **P + 1→7 tours**, et un tour
  est un tour **du porteur** (un rapide décompte deux fois par tour global).
- **PV** : on en **perd** / on en **gagne** (jamais « descendent », « récupèrent »).
- **Tables de combat** : en-tête `1D6+1D4(+CTRL)` — **le(s) dé(s) seul(s)**, puis le
  modificateur facultatif entre parenthèses. **Jamais de sigle `DD` en tête de
  colonne** : toute table de combat en est une, l'info était parasite. Le sigle `DD`
  ne s'écrit plus que pour un **seuil** de JdS (`(DD8)`).
- **Jets de sauvegarde** : `JdS 1D10(DD4)(+CON)` — dé facultatif (**1D20** par
  défaut), DD facultatif (**DD10** par défaut), puis le modificateur. Les jets de
  combat (sorts/attaques/défense) **ne sont pas des JdS**.
- **Type de jet nommé → on ne détaille pas** : si le jet porte un nom, on écrit
  **seulement le wikilink du jet** (`[[Jet de résistance (CON)]] (DD8)`, le DD
  uniquement s'il n'est pas celui par défaut) — jamais `JdS (…)([[Jet …|+CON]])`.
  La syntaxe `JdS …` ne sert qu'aux jets **sans type nommé**.
- **Modificateur** : toujours **préfixé**, `+CON` / `+CTRL` (jamais `CON+`).

## Règle d'écriture — pages du livret
> Ce livret est **aplati** (« flatifié ») en un seul document imprimable. Les pages listées ci-dessous doivent donc être **autonomes**, comme un vrai manuel — pas comme un wiki :
> - **Aucun lien externe** (URL `http`, audio, vidéo YouTube, `iframe`) : inutile sur papier, et cela casse l'export PDF. Réserve-les aux fiches de scénario/ambiance, jamais aux règles du livret.
> - **Évite les wikilinks vers des pages hors-livret** : un `[[…]]` qui pointe ailleurs devient du **texte mort** une fois imprimé. Si une notion est nécessaire, **réécris-la sur place** (version condensée) au lieu d'y renvoyer — comme la règle de fuite, condensée dans [[Combat]].
> - **Embeds `![[…]]`** tolérés (leur contenu est inséré), mais le bloc inséré doit lui-même respecter ces règles — et **éviter les `.base`** (bases de données qui ne s'impriment pas).

---

# Simulateur de combat (`simulateur/`)

Aide-mémoire pour tout travail **dans le dossier `simulateur/`**. Sauf mention
contraire, les chemins de cette section sont **relatifs à `simulateur/`**.

## Rôle de l'outil

Calculateur / fiche de combat web pour *La Forteresse de l'Envie*. Ce **n'est pas**
un moteur de jeu automatique : il ne décide d'aucune victoire/défaite et ne lance
**aucun dé**. Les jets sont faits à la vraie table, et le MJ saisit les résultats à
la main. L'outil sert à éviter de tout gérer sur papier pendant les tests (PV, PA,
jetons, ordre sur la roue). Inspiration UX : l'app *Lotus* (compteurs Magic).

## Lancer l'outil

Aucun build. **Serveur en Node** (`server.js`, **zéro dépendance npm** : modules
natifs `http`/`fs`/`path`) et tout est **dockerisé** — rien à installer sur la
machine hôte au-delà de Docker. Le simulateur doit être **servi** (les sorts/armes
sont des `.json` chargés par `fetch`, bloqué en `file://`) ; le serveur expose aussi
les trois endpoints d'écriture de l'Éditeur :

- **Docker (recommandé)** : `docker compose up serve` → `http://localhost:8123`
- **Node direct** : `npm start` (ou `node server.js`) depuis `simulateur/`
- **Lanceurs** : `lancer-simulateur.bat` (Windows) / `./lancer-simulateur.sh`
  (Linux-macOS) — ils préfèrent Docker, basculent sur Node, ouvrent le navigateur.

`server.js` écoute `8123` par défaut ou `$PORT` si défini (la preview
`.claude/launch.json` met `autoPort` → un port libre si 8123 est pris). Il sert les
fichiers statiques ET expose `save-card`, `delete-card`, `upload-image` (voir plus
bas). Ouvert en `file://`, le combat marche mais sorts/armes/cartes restent vides
(bandeau d'avertissement). `boot.js` ajoute un cache-bust au `fetch` des JSON :
après édition d'un `.json`, un simple rechargement suffit.

**Tests** : `docker compose run --rm test` (ou `npm test` → `node tests/run.js`),
ou la **page dédiée** servie à `/tests/` (onglet **Tests** de l'outil). Ils valident
le moteur de la roue (`js/wheel.js`).

L'état du combat est **persisté dans `localStorage`** (clé `fdle-simu-v1`).

## Architecture (vanilla JS, pas de framework)

```
simulateur/
├─ index.html          structure + ordre de chargement des scripts (+ onglet Tests → /tests/)
├─ server.js           serveur Node statique + API (save-card / delete-card / upload-image ; port $PORT|8123) ; zéro dépendance
├─ package.json        scripts npm : `start` (serveur), `test` (tests roue)
├─ Dockerfile          image node:alpine
├─ docker-compose.yml  services `serve` (port 8123) et `test`
├─ lancer-simulateur.bat / .sh   lanceurs (Windows / Linux-macOS) → Docker, sinon Node
├─ ART_DIRECTION.md     direction artistique des cartes + prompts IA
├─ css/
│  ├─ styles.css         thème sombre, UI combat/modales/éditeur, impression
│  └─ cards.css          cartes « Arcane Glitch » (flip, zone image, animations)
├─ data/
│  ├─ jetons.js          jetons/altérations (.js commenté : logo, couleur, max…)
│  ├─ classes.js         5 classes + stats de base + passifs (.js commenté)
│  ├─ monstres.js        bestiaire (.js commenté : stats + passif + IDS de cartes)
│  ├─ combats.js         combats pré-enregistrés (.js commenté : PJ + monstres prêts à charger)
│  ├─ sorts.json         CARTES JOUEURS — sorts (JSON ; `image` = nom de fichier seul)
│  ├─ armes.json         CARTES JOUEURS — armes (JSON)
│  └─ cartes-monstres.json  CARTES MONSTRES — attaques et défenses de PNJ (JSON)
├─ js/
│  ├─ rules.js           calculs de stats dérivées (cf. persos.base)
│  ├─ wheel.js           MOTEUR roue d'initiative (pur, testable, typé JSDoc ; positions absolues + ligne de flèche `arrowLine`)
│  ├─ store.js           état + persistance localStorage + bibliothèque + export/import
│  ├─ cards.js           rendu des cartes (zone image + glyphe ; IMG_BASE)
│  ├─ cardbuilder.js     éditeur de cartes manuel + export JSON (onglet Éditeur)
│  ├─ app.js             UI (combat, modale d'ajout, roue, cartes) — expose window.App
│  ├─ outils.js          onglet Outils : menu latéral + calculateur de jets de dés
│  └─ boot.js            charge sorts/armes/cartes-monstres (fetch) puis App.init()
└─ tests/
   ├─ harness.js         harnais de test minimal (Node + navigateur)
   ├─ wheel.test.js      suites de tests de la roue (fonctions `suite*`)
   ├─ combats.test.js    intégrité des données (combats, cartes, monstres)
   ├─ run.js             runner Node (`npm test`)
   └─ index.html         page de tests dédiée (servie à /tests/)
```

- **Deux familles de cartes, deux catalogues** : `data/sorts.json` + `data/armes.json`
  (**cartes joueurs** : ce qu'un PJ équipe) et `data/cartes-monstres.json` (**cartes
  monstres** : attaques et défenses de PNJ). JSON pur, chargés par `fetch` dans
  `boot.js`, tous éditables depuis l'onglet **Éditeur** (qui les réécrit via le serveur).
- **Effets d'une carte = champ `html`** : le verso s'écrit en **HTML libre**, ce qui
  permet **plusieurs tableaux sur une même carte** (une table par condition d'état,
  cf. `gameplay/Combat.md`). Classe à utiliser : `carte-table`, et
  `<div class="carte-table-titre">…</div>` pour nommer l'état. Les anciens champs
  `table` / `tables` restent **lus** (rétrocompatibilité) mais ne sont plus produits.
- **Un monstre ne décrit plus ses effets** : `data/monstres.js` ne porte que des **ids
  de cartes** — `attaques: ["id", …]` (plusieurs) et `defense: "id"` (**une seule**,
  comme un PJ). Modifier une carte se répercute sur tous les monstres qui la portent.
  Créer un monstre se fait donc **en deux temps** : d'abord ses cartes dans l'Éditeur,
  ensuite le monstre qui les référence.
- **`jetons.js`, `classes.js`, `monstres.js`** : restent du `.js` commenté
  (assignent dans `window.DB`, chargés en `<script>` synchrone) car ils servent de
  config documentée et ne passent pas par l'Éditeur.
- **Datalists** : les `<option>` d'autocomplétion ne portent **que** `value`, sans
  contenu textuel ni `label` — certains navigateurs insèrent le texte de l'option à la
  place de sa valeur (on récupérait le **dé** au lieu du **nom** de la carte). La
  résolution d'une saisie tolère en plus une correspondance partielle, mais seulement
  si elle ne désigne **qu'une** carte.
- **Champ `image`** : on ne met que le **nom du fichier** (ex. `foudre.png`) ;
  `cards.js` préfixe `IMG_BASE` (`assets/cartes/`). Une URL ou un chemin complet
  (avec `/`, `http`, `data:`) est gardé tel quel. Sinon → glyphe arcanique par type.

## Formules de stats dérivées (source : `campagne/personnages/persos.base`)

- `mod(stat)   = floor(stat/6) − 1`
- `PV          = 8 + 4·level + ceil(mod(CON)·level·1.5)`
- `casesABS    = floor(1 + VIT/3)` → **déplacement par tour global** sur la roue
- `Tours       = floor(casesABS/6)` · `cases = casesABS % 6`
- `Poids       = 30 + 3·CON + level·10`
- PJ : stats finales = stats de **classe** + **bonus perso** (12 pts à répartir).

> ⚠️ **Décision de règle** : le doc `Système de Vitesse (Roue d'Initiative).md`
> contient un ancien modèle de déplacement (« +2 bonus ») contredit par
> `persos.base`. C'est **`persos.base` qui fait foi** (ce sont les fiches réelles),
> donc `casesABS = floor(1 + VIT/3)`. Si la règle évolue, modifier `js/rules.js`
> (`casesABS`) et `js/wheel.js`.

## Roue d'initiative (`js/wheel.js`)

Moteur **pur et testable** (`Wheel.createEngine()`), validé par `tests/` (page
`/tests/`, ou `npm test` / `docker compose run --rm test`). `store.js` ne fait que
le **piloter** : il construit la liste des pions depuis les combattants (`pawnList`),
appelle le moteur (`syncEngine`/`pullEngine`), et persiste son état dans `state.wheel`.
Le modèle complet est documenté en tête de `js/wheel.js` ; en résumé :

- **Positions ABSOLUES** : chaque combattant porte `c.wa` côté Store (entier cumulé),
  reflété sur `positionAbsolue` côté pion. Case visible (0..5) = `Wheel.caseOf(c)` =
  `((wa % 6) + 6) % 6`. L'absolu sert à compter les **tours** ; l'ordre et l'affichage
  de la flèche raisonnent en cases visibles.
- **Flèche, deux quantités** : `arrowCase` (case affichée 0..5) = la queue de course —
  au tour global, la case du pion le plus en retard ; un **recul** depuis la case de
  la flèche la fait **suivre** le pion reculé ; sinon elle ne remonte pas vers l'avant
  tant que sa case reste occupée. Et `arrowLine` (ligne en **absolu**, prise en
  **minimum courant** du tour) = la référence stable pour les tours : un pion lapé qui
  ré-avance **ne fait pas disparaître** les tours gagnés par les autres, mais un
  lappeur qui recule reperd les siens (compte **live** sur `positionAbsolue`).
- **Ordre** : le plus loin de la flèche (vers l'avant, en cases) joue d'abord, le
  pion collé à la flèche en dernier ; égalité → VIT la plus haute, puis **PJ**.
- **Cubes bonus** en fin de frise, dans l'ordre : **(1) tours**
  `⌊(positionAbsolue − arrowLine)/6⌋` journalisés (`lapCubes`) donc **chronologiques** ;
  **(2) sous-tours** (un pion qui partait derrière/sur la flèche la dépasse par
  l'avant) ; **(3) recaptures** (un pion devant la flèche, repoussé dessus/derrière,
  fait rejouer la flèche).
- **Base de frise FIGÉE** : l'ordre de jeu se (re)fixe au **tour global** (et à
  l'ajout/retrait) ; un déplacement **manuel** (avance/repousse) **ne réordonne pas**
  la frise — il ne fait qu'ajouter des **cubes bonus** à la fin sur un dépassement de
  flèche (les tours déjà gagnés restent : *sticky*, jamais retirés au recul).
- **Modèle « un seul tour »** : tout repart au tour global suivant. La mémoire
  (high-water, `arrowLine`, `lapCubes`) est remise à zéro **et** les positions sont
  **repliées sur une seule fenêtre de tour** (`collapseToOneLap`, cases visibles
  préservées) : les écarts multi-tours accumulés s'effacent, donc **les cubes bonus
  disparaissent d'un tour sur l'autre** — seuls ceux gagnés pendant le tour en cours
  restent.
- **Réinitialisation** (`engine.reset`, piloté par `Store.resetWheel`) : tous les
  pions case 1 (`positionAbsolue = 0`), tour 1, flèche et frise à neuf ; les PV/PA/
  jetons des combattants sont **conservés** (gérés côté Store).
- Tout est **ajustable à la main** dans l'UI (boutons *repousser / avancer* sur
  l'acteur actif) pour gérer Repousser, effets spéciaux, ou corriger le MJ.
- **Typage** : `js/wheel.js` est entièrement typé en **JSDoc** (typedefs `Pion`,
  `CubeFrise`, `EtatRoue`, `Moteur` + `@param`/`@returns` sur chaque fonction). Le
  champ d'état interne s'appelle `self`. **Cette version de la logique est gelée** :
  les `tests/wheel.test.js` (143/143) en sont le contrat — toute modif doit les
  garder verts.

## Fonctionnalités

- **Multi-combattants** PJ & monstres, avec stats de base et **stats dérivées**
  affichées (PV, cases/tours, poids, modificateurs).
- **PV / PA / Shell Control** modifiables **à tout moment** (boutons ± ou saisie
  directe), utile en début de combat. PV borné par PV max ; Shell 0–10.
- **Bloqué** (bouton ⛔ sur la fiche, `c.blocked`) : marque un combattant hors
  combat / incapable d'agir → **fiche en rouge**, actions remplacées par une note,
  ses boutons d'action masqués. Il **reste présent sur la roue et dans la frise**
  (pion et cube marqués en rouge/barrés), il n'en est **pas** retiré.
- **Équipement (bouton ⚙ sur la fiche, ou à la création)** :
    Tout ce qui s'équipe passe par le **même sélecteur de cartes** : un
    **autocomplete** (on tape, on choisit) qui **applique la carte** — on ne saisit
    jamais d'effets à la main. Les cartes choisies s'affichent en pastilles, ✕ pour
    retirer.
  - **PJ** : arme, **jusqu'à 6 sorts**, **1 sort de défense**, **1 Shell Control**
    (cartes de `sorts.json` / `armes.json`).
  - **Monstre** : **plusieurs attaques** et **UNE défense** — exactement comme un PJ —
    prises dans `cartes-monstres.json`, plus le **passif** (texte) affiché en encadré.
    Préréglages depuis `data/monstres.js`. Un monstre ne se crée donc **pas** d'un
    seul jet : on crée d'abord ses cartes dans l'onglet **Éditeur**.
- **Jetons sur piste de durée** : colonnes **P (permanent) + 1→7 tours**
  (`Store.MAX_DUR`, les colonnes CSS s'adaptent toutes seules). On pose un jeton
  (palette `data/jetons.js`) à la durée voulue ; bouton **« −1 tour »** pour faire
  **perdre 1 tour** à toute la piste (décompte **manuel**, comme à la table) — les
  jetons du slot 1 **expirent**. `max` respecté, couleur + logo.
- Chaque fiche affiche le **déplacement par tour** décomposé en **cases + tours**
  (ex. 8 cases ⇒ « 2 cases + 1 tour »), via `Rules.derive` (cases = casesABS%6,
  tours = ⌊casesABS/6⌋).
- **Roue d'initiative** visuelle (SVG persistant, thème arcanique : halo, anneaux
  runiques tournants, jetons lumineux colorés PJ/PNJ portant les **2 premières
  lettres** du nom). Les pions **s'animent** vers leur nouvelle case (transition CSS)
  et un **éclat magique** se déclenche à chaque tour global. + liste d'ordre
  cliquable + journal d'actions.
  - **Modèle (cf. `js/wheel.js`)** : positions **absolues** `c.wa` (case visible via
    `Wheel.caseOf`). La **flèche** = aiguille pivotant vers le **pion le plus en
    retard** (`a` minimal) = le dernier de la course ; un **recul** la fait suivre le
    pion reculé. Voir la section *Roue d'initiative* ci-dessus pour le détail des
    rejeux (dépassement avant / pass arrière).
  - **Frise de priorité** (`state.frieze`, cubes colorés sous la roue) = l'ordre de
    jeu du tour : un cube par combattant (le plus éloigné de la flèche d'abord), puis
    **un cube bonus à la TOUTE FIN** pour chaque **dépassement de flèche** (au tour
    global comme aux déplacements **manuels** avance/repousse via `Store.nudge`).
    Toute la logique vit dans le moteur `Wheel` (testé) ; `store.js` le pilote.
    Cliquer un cube (ou la liste d'ordre) sélectionne l'acteur ; « Acteur suivant »
    avance le curseur.
  - Ajustement manuel **±1 case** (repousser / avancer) sur l'acteur actif.
- **Flux d'action** (les dés restent faits à la table) :
  - PJ **✨ Sort** → liste les sorts équipés. **Aucun PA n'est décompté** au clic :
    le coût réel dépend du jet fait à la table (le journal ne fait que rappeler le
    coût annoncé sur la carte). Tout se saisit au moment de **Résoudre**.
  - PJ **🗡️ Attaquer** → utilise l'**arme équipée**.
  - PJ **🛡️ Défense** / **🎮 Shell** (Shell consomme 10 points — coût fixe, lui
    **est** décompté).
  - Monstre **⚔️ Attaque** → liste ses attaques + bouton **🎲** (tirage aléatoire),
    sans PA. Monstre **🛡️ Défense**.
  - Après le choix, on sélectionne une **cible**, l'**AOE équipe adverse**, ou
    « sans cible ». La **zone de Résolution** affiche alors la carte jouée
    (sort/arme) **face à la carte de défense de la/des cible(s)**.
  - **✅ Résoudre** (bas de la zone de Résolution) : une ligne par combattant
    impliqué (l'acteur — *attaquant* ou *défenseur* — puis chaque cible, AOE
    comprise) avec deux champs **facultatifs**, **PV** et **PA** *perdus*. Un
    nombre **négatif** en fait **gagner** (soin, regain de PA). Le bouton applique
    tout d'un coup (PV bornés par PV max, rien ne descend sous 0), écrit le détail
    au journal et referme la zone. Rien n'est jamais déduit automatiquement :
    `Store.appliquerPertes` est le seul chemin qui touche aux ressources ici.
  - Plus **+1 PA**, **Concentration (+2)**, **Potion**.
- **Passif de classe** : cliquer le nom de classe sur la fiche déplie ses passifs ;
  ils s'affichent aussi en direct dans la modale d'ajout/édition (le passif du
  monstre, lui, est toujours visible en encadré).
- **Combats pré-enregistrés** (bouton ⚔️ **Combats**, `data/combats.js`) : rencontres
  prêtes à jouer (les PJ **et** leurs adversaires). Charger un combat **remplace**
  l'état courant par des fiches neuves (PV au max, PA/Shell à 0, roue case 1) et
  pousse le résumé + les notes de mise en place dans le **journal**. Une fiche de
  monstre peut se réduire à `{ kind:"monstre", monstreId:"…" }` : le reste est repris
  du bestiaire (`data/monstres.js`). Premier combat enregistré : **Le Soldat Bleu**
  (4 PJ niveau 1 équilibrés + le géant) — cf. `campagne/combats/plaine/`.
- **Bibliothèque** (bouton 📚) : 💾 sur une fiche enregistre un **modèle** (PJ ou
  monstre, ressources réinitialisées) ; on le réinjecte ensuite dans n'importe quel
  combat. **⧉ Duplique** un combattant existant (ex. plusieurs monstres identiques).
  Stockée à part dans `localStorage` (clé `fdle-simu-lib-v1`), survit au « Tout effacer ».
- **Export / Import du combat complet** : **⬇️ Exporter** télécharge un **JSON** de
  tout l'état (combattants, PV/PA/Shell, jetons, roue, journal) ; **⬆️ Importer**
  recharge ce JSON. Idéal pour sauvegarder une session et la reprendre plus tard.
- **Cartes** (onglet *Cartes*) : galerie en **deux sections** — 🧙 **cartes joueurs**
  (sorts, Shell Control, armes) puis 👹 **cartes monstres** (attaques, défenses) —
  avec un filtre **Camp** et un filtre par type. Recto/verso avec **flip 3D**,
  **imprimables** (recto+verso côte à côte) pour servir d'aide-mémoire aux joueurs. Direction artistique « Arcane
  Glitch » (bleu-violet, glitch subtil, accent coloré par type) décrite dans
  `ART_DIRECTION.md` — ce fichier contient aussi **2 prompts IA** (style maître +
  template par carte) pour générer les visuels.
  - Style des cartes isolé dans **`css/cards.css`** (structure flip, zone image,
    animations : halo pulsé, scanlines, shimmer, glitch du titre).
  - **Zone image** : champ optionnel `image` (URL/chemin) sur un sort/arme/attaque ;
    sinon un glyphe arcanique par type sert de placeholder.
  - ⚠️ **Compat Firefox** : `.carte-face` (l'élément retourné en 3D) ne doit porter
    NI pseudo-élément, NI `mix-blend-mode`, NI `filter`, sinon Firefox casse le
    `backface-visibility` (on ne voyait plus le dos). Les effets vivent dans des
    enfants non-3D (`.carte-art`, `.carte-body`).
- **Éditeur de cartes** (onglet *Éditeur*, `js/cardbuilder.js`) : crée une carte à
  la main (sort ou arme), aperçu live dans le vrai cadre.
  - **Créer OU modifier** : le champ **✏️ Modifier une carte existante** (autocomplete)
    recharge **n'importe quelle carte des trois catalogues** — la catégorie bascule
    toute seule selon la carte trouvée. Même chose via le bouton **✏️** au survol d'une
    carte dans l'onglet *Cartes*. On modifie, on sauvegarde, le fichier est réécrit. Le champ **`id`** est éditable (vide = généré
    depuis le nom) — le changer crée une **nouvelle** carte, l'ancienne reste à supprimer.
  - **Catégorie** : 🧙 Joueurs (Sort / Arme) ou 👹 Monstres (Attaque / Défense) — elle
    décide du fichier cible, rappelé sous le titre.
  - **Effets en HTML libre** (`html`) : un grand champ où l'on écrit directement les
    tableaux — donc **autant de tables qu'on veut** sur une carte. Le **générateur de
    tableau** juste en dessous ne sert qu'à ça : on compose une table, on l'**insère**
    dans le champ HTML (ou on copie son HTML). Il n'est jamais enregistré tel quel.
  - **💾 Sauvegarder sur le serveur** : `POST /api/save-card` → upsert (par `id`)
    dans `data/sorts.json`, `data/armes.json` ou `data/cartes-monstres.json`
    (nécessite `server.js`).
  - **Upload d'image à la volée** : choisir un fichier → aperçu instantané (data URL)
    + `POST /api/upload-image?name=…` qui l'écrit dans `assets/cartes/`. Pas de
    recadrage ni de vérif — format conseillé **portrait 3:4 (ex. 600×800), PNG/JPG**.
  - Sinon, **export JSON** (copier / télécharger / ajouter à la session) reste
    disponible pour une intégration manuelle.
  - Endpoints servis par `server.js` uniquement ; avec un simple serveur statique
    (lecture seule), ces boutons renvoient une erreur explicite.
- **Onglet Outils** (`js/outils.js`) : boîte à outils MJ avec **menu latéral**
  (registre `OUTILS` en tête de fichier — ajouter une entrée suffit à créer un
  nouvel outil). Premier outil : le **calculateur de jets de dés** — on compose
  une combinaison (nombre de dés par type D2→D100 + bonus fixe, max 30 dés) et
  l'outil calcule la distribution **exacte** des totaux par **convolution** :
  espérance, écart-type, étendue, graphique SVG maison (barres ≤ 120 totaux,
  courbe au-delà ; infobulle au survol : « exactement » / « au moins ») et
  tableau complet des probabilités. Un champ **Palier** (ex. un DD) affiche la
  **chance d'atteindre au moins ce total** (tuile dédiée + ligne de repère cyan
  sur le graphe, posée sur la frontière du « au moins »). Fonctions pures
  exposées sur `window.OutilsDes` (et en `module.exports` pour Node). Les
  onglets acceptent un **deep-link par hash** (ex. `index.html#outils`).
- **Éditer / supprimer une carte** : dans l'onglet *Cartes*, au survol, **✏️** ouvre la
  carte dans l'Éditeur et **🗑** appelle `POST /api/delete-card` (retire l'entrée par
  `id` du JSON).
  L'**image n'est pas supprimée** du dossier `assets/cartes/` (volontaire).
- **Affichage image** : le fond est posé en **`background-image` inline direct**
  (pas via une variable CSS `--img`, peu fiable sous Firefox). Les images
  s'affichent donc partout : galerie, aperçu de l'Éditeur et zone de Résolution.

## Conventions d'édition

- Ajouter un **jeton** : copier un bloc dans `data/jetons.js` (`id`, `nom`, `icone`
  emoji, `couleur` hex, `negatif`, `max`, `desc`).
- Ajouter/modifier une **carte** (sort, arme, attaque ou défense de monstre) : passer
  par l'onglet **Éditeur** — il écrit dans le bon fichier. À la main, respecter la
  structure : `id`, `nom`, `type`, et les effets dans `html`.
- **Plusieurs tables sur une même carte** : quand une **condition d'état** change
  toute la résolution (armure portée ou non, phase de combat), on remplace `table`
  par `tables: [{ titre, entetes, lignes }, …]` — une table par état, `titre` nomme
  l'état. Vaut pour les sorts, armes, attaques et défenses ; `table` (singulier)
  reste accepté pour les cartes à résolution unique. Cf. la règle « Une table = un
  seul jet » plus haut et `monstres/Le Soldat Bleu.md`.
- Ajouter un **monstre** au bestiaire (`data/monstres.js`) : `stats`, `level`,
  `passif` (texte), `attaques: ["id-de-carte", …]` et `defense: "id-de-carte"` — les
  cartes doivent exister dans `data/cartes-monstres.json`. Sélectionnable comme
  préréglage dans la modale.
- Toute nouvelle **formule** dérivée → `js/rules.js`, en gardant `persos.base`
  comme référence.
- Garder le **français** partout (noms, libellés, commentaires).

## Style de code (OBLIGATOIRE)

- **TOUJOURS nommer les variables en entier** — jamais d'abréviation. Écrire
  `options` (pas `opts`), `vitesse` (pas `vit`), `pion` (pas `p`), `numeroCase`
  (pas `c`), `self`/`etat` (pas `E`), `index` (pas `i`/`r`), `candidats` (pas `cands`),
  etc. Seul `id` (identifiant) est toléré car c'est aussi un nom de propriété
  partagé. Les noms doivent se lire comme une phrase.
- **Une seule instruction par ligne** : jamais deux `;` sur la même ligne, jamais
  un `if` collé à une autre instruction.
- **Une ligne vide avant un `if`** (sauf s'il est la première instruction d'un bloc).
- **Pas de ternaire imbriqué** : un seul ternaire est déjà limite — préférer une
  **variable intermédiaire bien nommée** ou un `if/else` explicite. Pour toute
  condition non triviale, créer une variable (`var transfertLegitime = …`) plutôt
  qu'un ternaire en ligne.
- Code **aéré** : grouper par sections commentées, espacer les blocs logiques.
