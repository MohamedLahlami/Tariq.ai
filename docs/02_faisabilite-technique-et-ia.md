# Faisabilite technique et strategie IA

## 1. Verdict

Le projet est `hautement faisable` pour un `POC V3 hybride IA reelle + fallback offline-first`, et `moderement faisable` pour une exploitation industrielle a grande echelle.

### Evaluation rapide

- `POC web statique single-page` : faisabilite elevee.
- `Parser offline-first de demande brute` : faisabilite elevee.
- `Extraction LLM de demande brute` : faisabilite elevee avec serveur local et cle API.
- `Generation LLM du copilote` : faisabilite elevee avec fallback local.
- `Matching explicable avec score breakdown` : faisabilite elevee.
- `Tarification heuristique et carbone` : faisabilite elevee.
- `Lecture de preuve de livraison via texte OCR brut` : faisabilite elevee.
- `OCR image local robuste` : faisabilite moyenne seulement.
- `Prediction de prix industrielle` : faisabilite moyenne a faible faute d'historique reel.

## 2. Choix IA retenu

La strategie recommandee est `understanding + decision support` avec une execution `hybride` :

- LLM reel pour l'extraction de demande et la generation du copilote quand la cle API est disponible,
- fallback offline-first pour garder une demo stable,
- validation humaine obligatoire avant toute decision operationnelle.

### Pourquoi

- un POC academique n'a ni le corpus ni le temps necessaire pour entrainer un grand modele utile,
- la valeur pedagogique vient surtout de la transformation `message brut -> demande exploitable` puis `document brut -> controle exploitable`,
- un moteur explicable est plus defendable qu'une boite noire pour un jury et pour un cadre juridique marocain.

## 3. Les moments IA visibles du POC

### A. Intake intelligent

Objectif :

- transformer un message WhatsApp, email ou texte libre en `ShipmentIntakeDraft`.

Approche retenue :

- appel LLM optionnel via `poc/server.mjs`,
- normalisation locale des champs retournes par le modele,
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

### B. Generation copilote par LLM

Objectif :

- produire une synthese, des questions client, un raisonnement de recommandation et un message client.

Approche retenue :

- generation LLM quand `OPENAI_API_KEY` est configure,
- prompt contraint en JSON,
- merge avec le rapport local pour conserver le score de risque, l'impact business et les garde-fous,
- fallback local si l'API est lente, absente ou en erreur.

Valeur creee :

- demonstration honnete d'une IA generative au centre du workflow,
- formulation client plus naturelle,
- maintien d'un workflow auditable et explicable.

### C. Lecture et reconciliation documentaire

Objectif :

- lire une preuve de livraison textuelle et la comparer a la demande validee.

Approche retenue :

- parsing d'un texte OCR brut,
- OCR image local optionnel via Tesseract si le serveur Node est utilise,
- extraction du numero de document, du transporteur, des lieux, de la date, de la quantite et du statut,
- comparaison avec la demande et le transporteur retenu,
- rendu simple : `conforme`, `a verifier`, `incoherent`.

Valeur creee :

- controle documentaire rapide,
- mise en evidence des ecarts critiques,
- trace claire de la part IA et de la part humaine.

## 4. Ce que l'on ne fait pas en V3

- pas d'entrainement d'un modele de base,
- pas de backend produit complet,
- pas d'API externe critique sans fallback,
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

Non pour l'entrainement. Le meilleur choix est de `wrapper` un LLM existant derriere des contrats internes clairs.

Le POC implemente maintenant cette option :

- `POST /api/ai/intake` pour extraire une demande avec un modele,
- `POST /api/ai/copilot` pour generer le rapport copilote,
- `POST /api/ocr/image` pour tenter un OCR local Tesseract,
- fallback local si une dependance est absente.

### Option acceptable si le cours exige une "partie modele"

- un petit classifieur `compatible / non compatible`,
- ou un mini modele de ranking des transporteurs,
- entraine sur des donnees synthetiques issues des scenarios du POC.

Ce composant doit rester `secondaire`, interchangeable et non bloquant.

## 7. Architecture recommandee

### POC actuellement implemente dans ce depot

- interface web statique,
- serveur local optionnel `poc/server.mjs`,
- modules JS separes pour parser, matching, documents, copilote IA, evaluation et stockage local,
- donnees de demonstration embarquees,
- `localStorage` pour memoriser le dernier scenario,
- adaptateur IA qui branche un LLM reel sans exposer la cle API au navigateur,
- panneau `Copilote IA` qui genere synthese, questions client, score de confiance operationnelle, justification et message client,
- indicateurs d'impact business : temps gagne, qualite de demande, cout indicatif, risque documentaire et prochaine action.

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
5. le copilote produit une synthese et un message client exploitables,
6. l'impact business du scenario est lisible pour un jury investisseur,
7. le mode LLM peut etre active avec une cle API,
8. le tout fonctionne aussi sans internet ni API externe critique grace au fallback local.

## 10. Sources

- Voir `docs/SOURCES.md`.
