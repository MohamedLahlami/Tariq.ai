# Faisabilite technique et strategie IA

## 1. Verdict

Le projet est `hautement faisable` au niveau `POC`, et `moderement faisable` au niveau d'une exploitation industrielle.

### Evaluation rapide

- `POC web local` : faisabilite elevee.
- `Moteur de matching explicable` : faisabilite elevee.
- `Suggestion tarifaire heuristique` : faisabilite elevee.
- `Lecture de preuve de livraison` : faisabilite moyenne a elevee si l'on s'appuie sur un OCR existant.
- `Prediction de prix de marche robuste` : faisabilite moyenne seulement, faute de donnees historiques.
- `Mise en production reglementee` : faisabilite moyenne, car elle depend du cadrage juridique et operationnel.

## 2. Choix IA retenu

La strategie recommandee est `wrap + logique metier`.

### Pourquoi

- un POC academique n'a ni le volume de donnees ni le temps necessaire pour entrainer un modele fondamental utile,
- la valeur de Tariq.ai vient surtout de l'orchestration : structurer la demande, scorer les transporteurs, expliquer la recommandation et fiabiliser les documents,
- les utilisateurs attendent de la `rapidite` et de la `lisibilite`, pas un moteur "mystique".

## 3. Modules IA du projet

### A. OCR et extraction documentaire

Objectif :

- lire un bon de livraison, un bon de transport ou une facture logistique,
- extraire les champs minimaux utiles a l'exploitation.

Approche recommandee :

- `POC` : parsing d'un texte OCR brut ou d'un exemple pre-rempli, avec validation humaine,
- `V2` : branchement d'un OCR existant (ex. Tesseract, OCR cloud ou brique documentaire equivalente),
- `V3` : modele d'extraction specialise sur les formats documentaires observes.

Champs minimaux a extraire :

- numero de document,
- expediteur,
- transporteur,
- origine,
- destination,
- date de livraison,
- quantite / tonnage,
- statut de livraison,
- observations.

### B. Normalisation de la demande

Objectif :

- transformer une saisie libre, un message vocal transcrit ou un texte WhatsApp en demande structuree.

Approche recommandee :

- dictionnaires de villes et de types de vehicules,
- regles de normalisation metier,
- recours optionnel a un petit LLM pour reformater en JSON metier.

### C. Matching explicable

Objectif :

- proposer les meilleurs transporteurs disponibles pour une demande donnee.

Approche recommandee :

- score compose de regles metier : type de vehicule, capacite, zone couverte, compatibilite trajet, fenetre de disponibilite, fiabilite, avantage retour a vide,
- conservation d'un `journal de decision` expliquant le score.

### D. Suggestion tarifaire

Objectif :

- afficher une `fourchette tarifaire` defendable.

Approche recommandee :

- formule simple basee sur distance, type de vehicule, urgence, tonnage et multiplicateurs de marche internes,
- refus de presenter ce prix comme un tarif "garanti" tant qu'il n'existe pas d'historique suffisant.

### E. Estimation carbone

Objectif :

- convertir l'usage d'un trajet retour compatible en economie carbone approximative.

Approche recommandee :

- methode reglee, transparente et documentee,
- usage commercial : reporting interne et aide a la decision,
- pas de certificat reglementaire dans le POC.

## 4. Pourquoi ne pas entrainer un grand modele

Ce serait une mauvaise allocation de ressources pour trois raisons :

- absence de corpus proprietaire significatif au depart,
- cout et temps de mise au point disproportionnes,
- faible valeur pedagogique par rapport a un systeme explicable et defendable.

## 5. Option "modele etendu" acceptable pour le cours

Si l'encadrant exige une partie d'apprentissage propre au projet, l'extension raisonnable est :

- un petit modele de `ranking` des transporteurs,
- ou un classifieur binaire `compatible / non compatible`,
- entraine sur des donnees synthetiques ou annotees a la main.

Ce composant doit rester `secondaire` par rapport au moteur metier principal.

## 6. Architecture recommandee

### POC actuellement implemente dans ce depot

- interface web statique,
- donnees de demonstration embarquees,
- moteur de score cote navigateur,
- simulation de lecture documentaire.

### Architecture cible apres validation

- `Front` : web dashboard pour chargeur / ops, PWA legere pour transporteur,
- `Back` : API REST ou GraphQL,
- `Base de donnees` : demandes, transporteurs, trajets, preuves de livraison,
- `Service IA` : OCR, normalisation, scoring, journal de decision,
- `Console ops` : validation humaine et suivi des litiges.

## 7. Donnees necessaires

Pour sortir du simple POC, il faudra collecter :

- catalogue reel de transporteurs et de vehicules,
- zones desservies,
- historiques de demandes,
- historiques de prix negocies,
- exemples de documents reels anonymises,
- historique des retours compatibles.

## 8. Risques techniques

- documents heterogenes et peu lisibles,
- faible qualite des donnees terrain,
- confusion entre suggestion IA et engagement contractuel,
- derive produit vers une marketplace trop lourde trop tot.

## 9. Contre-mesures

- validation humaine obligatoire sur les documents sensibles,
- journaliser les justifications des scores,
- afficher les fourchettes et non des prix figes,
- limiter le POC a un corridor et a trois types de vehicules.

## 10. Critere de reussite du POC

Le POC est considere reussi si :

1. une demande de transport peut etre saisie de bout en bout,
2. au moins trois suggestions de transporteurs peuvent etre affichees avec explication,
3. une fourchette de prix et une estimation carbone sont generees,
4. une preuve de livraison textuelle peut etre analysee et transformee en champs lisibles,
5. le tout reste coherent avec une posture `SaaS` et non `commissionnaire`.

## 11. Sources

- Voir `docs/SOURCES.md`.
