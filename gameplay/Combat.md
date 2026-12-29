---
joueur: visible
---

Les PJ remettent les [[Point d'action|PA]] à zéro. Les PJ ne perdent ni ne gagnent de `PV` en dehors des combats, donc ils gardent ce qu'ils avaient, de même pour les points de [[Shell Control]]. La [[Système de Vitesse (Roue d’Initiative)|Roue d'initiative]] est réinitialisée sur la première case.

# Points d'action

![[Point d'action#^b74d02]]
![[Point d'action#^d2621e]]
# Tour global
 
 ![[tour global#^c5a7a4]]

## Déplacements

Le tour commence avec les déplacements. Voir [[Système de Vitesse (Roue d’Initiative)]] afin de placer ou déplacer les joueurs et ennemis.

## Tour individuel

### Joueur

1. Le joueur gagne +1 PA
2. Le joueur applique les effets des différents jetons de statuts (dégâts, altérations, températures, etc.). Ainsi que les bonus lui permettant de gagner des PA ou autre gains. On applique les effets dans l'ordre désiré par le joueur.
3. Il **décompte ses jetons** : chacun **perd 1 tour** (on le décale d'une colonne sur la piste de durée de la fiche). Un jeton qui atteint 0 **expire** — on le retire. Les jetons posés sur la case **Permanent (P)** ne perdent jamais de tour. Cf. [[Jetons et statuts]].
4. Il peut effectuer une [[#Action]]. et une [[#Action bonus]], dans l'ordre qu'il souhaite.

#### Action

Le joueur peut faire 1 action par défaut, au choix

* Utiliser un sort (-x PA)
* [[Attaquer]]
* Utiliser une potion
* Se concentrer (+2 PA)

#### Action bonus

Le joueur peut aussi utiliser son sort de [[Shell Control]] s'il consomme les 10 points de [[Shell Control]] qu'il a accumulé.

##### Utiliser un sort

Le joueur peut utiliser un des 6 sorts équipés afin d'attaquer un ennemi préalablement désigné par le joueur. Le joueur **dépense le coût en PA** du sort à utiliser (ou autres conditions).
Il est nécessaire de regarder les conditions éventuelles du sort, chaque sort est unique.
Généralement il est nécessaire de lancer un dé, le dé à prendre est précisé dans la première colonne de la table, en en-tête, sous la forme **`1D20(+INT)`** : on lance un dé 20 et on y ajoute le modificateur de `INT`. Le modificateur est facultatif (`1D10` = 1D10 sans modificateur), et plusieurs dés peuvent être demandés (`1D6+1D4(+CTRL)` = on lance 1D6 **et** 1D4, on additionne, puis on ajoute `+CTRL`). Puis l'on regarde dans chaque ligne les effets à appliquer selon le résultat obtenu : sur `4+` on applique l'effet de la ligne si le total atteint 4 ou plus.
Lorsqu'un effet est présent sous un autre effet, dans la même colonne. On ignore alors les autres lignes. (généralement, un sort cumule des effets en + ou fait grossir les "conséquences").

> [!tip] Une table = **un seul jet, dans un seul contexte**
> Les lignes d'une table sont des **paliers de dé** : on les lit de haut en bas et chaque ligne **remplace** la précédente. Une **condition d'état** — vraie ou fausse **avant** le jet, et qui change toute la résolution (porter une armure, être sous un jeton, une phase de combat) — n'est donc **jamais une ligne de table**. On écrit **une table par état**, chacune sous un titre qui **nomme l'état** :
>
> **Avec l'armure spirituelle**
>
> | 1D10 | Effet                  |
> | ------- | ---------------------- |
> | 1+      | Bloque tous les dégâts |
>
> **Sans l'armure**
>
> | 1D10 | Effet    |
> | ------- | -------- |
> | 10+     | Bloque 5 |
>
> Ainsi aucune ligne ne semble « remplacer » l'autre : ce sont deux résolutions **exclusives**, on choisit d'abord la table, puis on lance.
>
> À ne pas confondre avec une **condition de ligne**, qui n'affine **qu'un seul palier** sans toucher au reste (« *si la cible a fait 10 ou moins au tour précédent* ») : celle-là **reste dans la table**, en colonne `Condition`.

Si le résultat d'un sort est négatif ou "ne fait rien". Le cout en PA aura quand même été dépensé et ne peut être remboursé.

Les modificateurs de sorts doivent **toujours** s'appliquer (même en négatif !).

> [!warning] Coût conditionnel : tenter le sort est un **pari**
> Certains sorts ont un **coût variable**. Il peut être réduit ou annulé :
> - par le **résultat du jet** — **Ordonner** : 3 PA, 2 PA sur `10+`, gratuit sur `20` ;
> - par une **condition connue d'avance** — **Décharge opportuniste** : 2 PA, ou 0 PA si le lanceur a au moins 6 PA (aucun doute au moment d'annoncer).
>
> Le pari ne concerne que le **premier cas** : on **peut annoncer** un tel sort sans avoir de quoi payer son **coût plein**, en misant sur le dé.
> - **Le jet accorde la réduction** et le joueur peut payer → le sort part, il **perd** le coût réduit en PA.
> - **Le jet ne l'accorde pas** et le joueur **n'a pas assez de PA** → **le sort échoue à se lancer** : aucun effet, **aucune ligne** du tableau ne s'applique, même celles qu'il aurait atteintes, et la cible **ne résout aucune défense** (rien ne l'a visée). Il ne **perd aucun PA** — on ne paie pas ce qu'on n'a pas — mais son **action est consommée** : son tour d'action s'arrête là. Son [[#Action bonus]], si elle est encore disponible, reste jouable.
>
> À ne pas confondre avec un sort **qu'on peut payer** : celui-là part toujours, et un résultat inutile ne « rate » pas le lancement — les PA restent dépensés (voir juste au-dessus).

> [!info] Un jet de combat n'est pas un [[Jet de sauvegarde|JdS]]
> Les jets de **sorts, d'attaques et de défense** faits pendant un combat sont une **mécanique propre au combat**, pas des jets de sauvegarde : ils gardent leur modificateur **même négatif**, et le total peut donc tomber **à 0 ou en dessous** (le sort ne fait alors rien, et les PA restent dépensés). La règle du **plancher à 0** ne concerne que les **JdS**, qui restent dus quand un sort en demande un.

> [!warning] Echec critique
> Si un joueur obtient 1, c'est un échec critique, ce qui signifie qu'on **ne prends pas compte des modificateurs** dans ce cas là.

##### Sorts passifs

Les sort dit passifs s'équipent de la même manière que les autres sorts, et sont toujours valable tant que leurs conditions sont respecté et qu'il est équipé.

> [!tip] Info
> Le coût en PA est écrit sur le sort en question, sauf indication contraire, chaque utilisation nécessite d'avoir les PA nécessaires, les sorts de défenses peuvent coûter des PA où avoir des effets supplémentaires en dépensant d'éventuels PA.

##### Attaquer

![[Attaquer#^9f4a2d]]


##### Se concentrer

Passe son tour au joueur et gagne 2 PA.


#### Défense ennemie

Après une attaque ou un sort, l'ennemi utilise sa compétence de défense s'il en a une et la résout selon le tableau (l'ennemi pourra alors contre attaquer, renvoyer une partie des dégâts, attaquer à chaque dégâts reçus, ou simplement **réduire** tout ou parti des dégâts qu'il allait recevoir).
L'ennemi utilise forcément sa défense en [[Mode normal]] et le MJ peut décider de ne pas l'utiliser en [[Mode difficile]]. Un ennemi (comme les PJ) est toujours obligé de lancer les Jets de sauvegardes.

> [!important] Ce qui déclenche une défense, c'est **la cible** — pas les dégâts
> - **Tout sort ou attaque qui vise un ennemi déclenche sa défense**, même s'il ne lui inflige **aucun dégât** : poser une altération, imposer un [[Jet de sauvegarde|JdS]], le repousser… La cible résout sa table de défense normalement, et cette table **peut riposter** (infliger des dégâts, poser une altération, contre-attaquer). Un sort « inoffensif » n'est donc **jamais sans risque** : le sort **Affaiblissement**, qui ne fait que poser un jeton, expose son lanceur à toute la défense adverse.
> - **Une attaque ou un sort qui rate déclenche quand même la défense** : jet insuffisant, échec critique, résultat qui « ne fait rien » — la cible visée **résout sa défense normalement**, et cette défense peut **riposter**. C'est le fait d'**être visé** qui l'ouvre, jamais le résultat du jet. Rater son attaque n'est donc pas neutre : on s'expose à la contre-attaque sans avoir rien infligé.
> - **Un sort qui ne vise aucun ennemi ne déclenche rien** : soin, renfort, sort lancé sur soi-même ou sur un allié. Ce sont les sorts marqués `type: soin` et `type: utilitaire` en tête de leur carte.
> - **Un sort de zone (AOE) ne déclenche jamais de défense** — ni chez les ennemis, ni chez les alliés pris dedans (voir l'encadré plus bas). Les **JdS** du sort, eux, restent dus.
> - Un sort qui peut viser **n'importe qui** (`cible: au choix`) suit la même règle : la défense se déclenche **si et seulement si** la cible désignée est un ennemi.
>
> **Seule exception** : un sort qui **n'a pas pu être lancé** (coût conditionnel raté, faute de PA — voir plus haut) ne déclenche rien, puisqu'il n'a **jamais visé** personne. Un sort **lancé mais raté**, lui, déclenche bien la défense.
>
> **Comment le lire sur une carte de sort** : l'attribut `cible` en tête de page tranche —
> `ennemi` → défense déclenchée · `ennemis` (zone) → aucune défense · `allié` / `alliés` /
> `soi` / `aucune` → aucune défense · `au choix` → selon la cible désignée.

#### Défense

Le joueur possède aussi une unique compétence de défense qu'il aura équipé au préalable. Le joueur **peut** résoudre sa compétence de défense, comme les ennemis, et contrer,  renvoyer, réduire etc. en réaction à une attaque (ennemi comme allié).
Généralement, il lance un dé selon le DD affiché et applique les effets annoncés dans le tableau.
En cas de doute, les sorts de défense fonctionnent de la même manière que les sorts normaux, au détail près qu'ils ne coûtent *généralement* pas de PA.

La règle est **symétrique** à celle des ennemis : **tout ce qui vise le joueur** lui ouvre sa défense, y compris un sort qui ne lui inflige **aucun dégât** (altération, JdS, repoussement). À l'inverse, un sort qui **ne le cible pas** ne lui ouvre rien.

> [!warning] Sorts de zone (AOE) → aucune défense
> Un **sort de zone** (AOE), qui frappe **plusieurs cibles** à la fois, **ne provoque pas de tour de défense** : aucune cible ne peut résoudre sa **compétence de défense** en réaction (ni un ennemi, ni un PJ pris dans la zone). En revanche, les **Jets de sauvegarde** éventuels du sort **restent dus** — ils font partie du sort lui-même. Terme défini dans le [[Glossaire]].

##### Jet de défense

Dépend de la défense du personnage, en général il est possible de diviser/bloquer un certains nombre de dégâts selon les différentes conditions et DD annoncés.

voir [[Arrondis]]

chaque ligne remplace la précédente sur **la même colonne**. Si la case est vide, elle **applique** la ligne précédente sur la même colonne

> [!example] Exemple
> 
> 
> | 1D20 | Effet              | Effet 2      | Effet 3     |
> |-----------|--------------------|---------------------------|-------------|
> | 5+        | Bloque le nombre   |                           |             |
> | 8+        | Bloque le nombre   | 1 Brûlure à l'attaquant   |             |
> | 11+       | Dégâts / 2         | 2 Brûlures à l'attaquant  |             |
> | 20        | Annule les dégâts  | 2 Brûlures à l'attaquant  | Soigne de 5 |
> 
> * Sur un DD 20, si le personnage fait 13, il subit des dégâts réduits de moitié et inflige 2 brûlures à l’attaquant
> * Si le personnage fait 20, les dégâts sont annulés et il se soigne de 5, sans appliquer de brûlure
> * Sur un 9, le joueur bloque le nombre et applique 1 brûlure à l’attaquant
> * Sur un 1, le joueur ne bloque rien et n’applique aucun effet

> [!warning]
> ![[Bruts]]

> [!example] Exemple
> une attaque fait 4 dégâts + 1 dégât brut. La défense bloque 3 : on perd 1 + 1 = 2 PV. Si elle bloque tout, on perd quand même 1 PV. Si on esquive l'attaque, on ne perd rien.*

### Ennemis

1. L'ennemi attaque un joueur aléatoirement en [[Mode normal]]. C'est le MJ qui choisie la meilleure décision d'après lui en [[Mode difficile]].
2. L'ennemi lance un dé pour déterminer une attaque s'il en a plusieurs (attaque avec son arme ou sort, le choix est précisé sur la fiche du monstre). S'il n'en a qu'une, il l'utilise à chaque tour.

3. Le joueur ciblé **peut** alors utiliser son sort spécial de défense — **même si l'attaque a raté** : c'est le fait d'être visé qui ouvre la défense, pas le résultat du jet adverse. Certains sorts possèdent des [[Jet de sauvegarde|Jets de sauvegardes]] à réussir afin d'éviter un sort, le joueur **peut** annuler l'effet d'un sort s'il réussi son jet. C'est **cette étape qui détermine** si l'attaque touche.

4. On applique enfin le résultat :
	* Si le joueur est touché, il applique les altérations d'état **s'il y en a** en posant le jeton correspondant sur la **piste de durée** de sa fiche de personnage, sur la colonne correspondant au **nombre de tours** à appliquer (ou sur **Permanent (P)** si le jeton ne se décompte pas). (Certaines altérations nécessiteront des jets de dés).
	* Si le joueur n'est pas touché — l'attaque a raté, ou il a bloqué/esquivé/réduit 100% des dégâts — les altérations ne s'appliquent généralement pas, sauf si précisé. Dans le cas des attaques bloqués, cela dépends des types d'[[Altérations.base|Altérations]].

# Entrée/Sortie d'un joueur

Les joueurs ne peuvent pas quitter librement un combat en cours. Mais un combat peut **s'arrêter**, ou un personnage **fuir**, dans les cas ci-dessous.

> [!info] Arrêter ou fuir un combat
> Possible si l'**une** de ces conditions est réunie **et** que le MJ la valide :
> - **un camp ne veut plus se battre** (reddition, supplication, désengagement mutuel) ;
> - **les conditions s'y prêtent** : voie de fuite, objectif atteint, ennemi neutralisé ou sans intérêt à se battre, distance suffisante sur la roue ;
> - **le MJ le décide**.
>
> **Trêve** (les deux camps renoncent) : le combat s'arrête aussitôt, on repasse en temps réel et on applique la fin de combat habituelle.
> **Fuite** (un seul personnage) : déclarée à son tour. Hors de portée de tout ennemi → il part sans jet ; sinon, **JdS (+VIT)** pour rompre le contact (échec = tour perdu, il reste engagé). Un ennemi peut le poursuivre ou le laisser filer.

Un combat peut débuter sans que tous les joueurs y participent. Les joueurs absents sont tout de même représentés sur la [[Système de Vitesse (Roue d’Initiative)|Roue d'initiative]] et se déplacent normalement selon leurs statistiques de [[Vitesse (VIT)]]. Ils ne peuvent cependant ni être ciblés, ni attaquer. Lorsque c'est leur tour dans le combat, ils peuvent interagir avec l'environnement extérieur au combat pour une séquence d'actions équivalant à une dizaine de secondes environ — c'est le MJ qui tranche en cas de doute.

Si le joueur se rapproche et est vue par un ennemi qui était en combat avec les PJ, il rejoint alors le combat et met fin à son tour.

Le joueur hors combat ne pourra jamais influencer le combat en cours, même en servant d'éléments de la map (faire effondrer un objet sur un ennemi, le pousser quand il ne vous voit pas etc...). Ce qu'il peut toujours faire pour agir sur des ennemis ou carte éloigné(s) du combat.

> [!example] Exemple
>  Le combat débute avec les joueurs A et C ainsi que l'ennemi X. Le joueur B n'y participe pas, mais est tout de même placé sur la roue. Lorsque son tour arrive, il décide de courir vers ses alliés : le MJ estime qu'il parcourt une cinquantaine de mètres. B souhaite ensuite actionner un levier pour rejoindre la salle du combat, mais le MJ considère qu'il n'a plus le temps — il devra attendre son prochain tour pour le faire.

Il est possible, dans certains cas, d'exploiter tout de même cette situation pour en effet, par exemple, pour activer un levier et mettre fin au combat. Mais dans ce cas, le levier **fera "parti"** du combat (ennemi "levier" ayant ses propres mécaniques avec qui les ennemis pourront interagir à chaque tour).
# Fin du combat

* Les PJ reçoivent les loots
	* Pièces de bronze, argent ou or de chacun des ennemis
	* Armes des ennemis
	* loots des monstres + loot du combat

* Les PJ gardent les PV actuels, ils peuvent retirer tous les jetons d'altération
* Les PJ gardent leurs points de [[Shell Control]].