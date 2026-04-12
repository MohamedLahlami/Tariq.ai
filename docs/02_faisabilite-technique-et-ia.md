# Faisabilite technique et strategie IA

## 1. Verdict

Le projet est `hautement faisable` pour un `POC V2 offline-first`, et `moderement faisable` pour une exploitation industrielle a grande echelle.

### Evaluation rapide

- `POC web statique single-page` : faisabilite elevee.
- `Parser offline-first de demande brute` : faisabilite elevee.
- `Matching explicable avec score breakdown` : faisabilite elevee.
- `Tarification heuristique et carbone` : faisabilite elevee.
- `Lecture de preuve de livraison via texte OCR brut` : faisabilite elevee.
- `OCR image local robuste` : faisabilite moyenne seulement.
- `Prediction de prix industrielle` : faisabilite moyenne a faible faute d'historique reel.

## 2. Choix IA retenu

La strategie recommandee est `understanding + decision support` avec une execution `offline-first`.

### Pourquoi

- un POC academique n'a ni le corpus ni le temps necessaire pour entrainer un grand modele utile,
- la valeur pedagogique vient surtout de la transformation `message brut -> demande exploitable` puis `document brut -> controle exploitable`,
- un moteur explicable est plus defendable qu'une boite noire pour un jury et pour un cadre juridique marocain.

## 3. Les deux moments IA visibles du POC

### A. Intake intelligent

Objectif :

- transformer un message WhatsApp, email ou texte libre en `ShipmentIntakeDraft`.

Approche retenue :

- dictionnaires de villes marocaines,
- alias de vehicules,
- termes d'urgence,
- regex pour dates, tonnage et vocabulaire logistique,
- extraction conservative : si le doute est fort, le champ reste manquant.

Valeur creee :

- reduction de la saisie manuelle,
- visibilite sur les champs manquants,
- badges de confiance par champ,
- correction humaine avant validation finale.

### B. Lecture et reconciliation documentaire

Objectif :

- lire une preuve de livraison textuelle et la comparer a la demande validee.

Approche retenue :

- parsing d'un texte OCR brut,
- extraction du numero de document, du transporteur, des lieux, de la date, de la quantite et du statut,
- comparaison avec la demande et le transporteur retenu,
- rendu simple : `conforme`, `a verifier`, `incoherent`.

Valeur creee :

- controle documentaire rapide,
- mise en evidence des ecarts critiques,
- trace claire de la part IA et de la part humaine.

## 4. Ce que l'on ne fait pas en V2

- pas d'entrainement d'un modele de base,
- pas de backend obligatoire,
- pas d'API externe sur le chemin critique,
- pas d'OCR image impose,
- pas de GPS temps reel,
- pas de paiement.

Ces exclusions augmentent fortement la stabilite de la demo.

## 5. Matching, prix et carbone

### Matching

- filtres durs : type de vehicule, capacite, couverture,
- bonus : corridor prefere, retour compatible, fiabilite, disponibilite,
- sortie : `MatchSuggestion` avec score, raisons et blockers.

### Prix

- fourchette basee sur distance, vehicule, urgence et tonnage,
- sortie indicative et explicable,
- aucune promesse de prix de marche exact.

### Carbone

- estimation transparente du gain potentiel si un retour compatible est exploite,
- usage en aide a la decision et en reporting de demonstration,
- pas de portee reglementaire dans le POC.

## 6. Faut-il entrainer ou etendre un modele

### Option retenue pour la demo

Non. Le meilleur choix est de `wrapper` des regles et des contrats internes clairs.

### Option acceptable si le cours exige une "partie modele"

- un petit classifieur `compatible / non compatible`,
- ou un mini modele de ranking des transporteurs,
- entraine sur des donnees synthetiques issues des scenarios du POC.

Ce composant doit rester `secondaire`, interchangeable et non bloquant.

## 7. Architecture recommandee

### POC actuellement implemente dans ce depot

- interface web statique,
- modules JS separes pour parser, matching, documents et stockage local,
- donnees de demonstration embarquees,
- `localStorage` pour memoriser le dernier scenario,
- adaptateur IA local qui pourra plus tard brancher une API sans changer les contrats.

### Architecture cible apres validation

- `Front` : assistant ops web + ecrans metier additionnels,
- `Back` : API facultative pour utilisateurs, historique et audit,
- `Storage` : demandes, transporteurs, documents, evenements,
- `AI adapters` : OCR, LLM, ranking optionnel,
- `Console ops` : validation, litiges, pilotage.

## 8. Regles de pivot

- si l'OCR image locale devient instable, on garde `image preview + texte OCR brut`,
- si une API ralentit ou fragilise la demo, elle sort du chemin critique,
- si le matching devient trop abstrait, on remet l'accent sur l'intake et le controle documentaire,
- si la modularisation ralentit la livraison, on garde une structure simple mais clairement separee.

## 9. Critere de reussite du POC

Le POC est considere reussi si :

1. un message brut peut etre transforme en demande structuree avec niveaux de confiance,
2. l'operateur peut corriger puis valider la demande,
3. au moins une recommandation compatible est expliquee,
4. une preuve de livraison textuelle peut etre analysee puis comparee a la demande,
5. le tout fonctionne sans internet ni API externe critique.

## 10. Sources

- Voir `docs/SOURCES.md`.
