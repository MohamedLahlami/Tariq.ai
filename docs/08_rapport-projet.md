# Rapport de projet - Tariq.ai

## 1. Introduction

Le projet Tariq.ai vise a simuler la creation d'une startup marocaine utilisant l'intelligence artificielle dans le secteur du transport routier de marchandises. L'objectif n'est pas de reproduire une entreprise de transport complete, mais de proposer une plateforme numerique credibile, faisable et coherent avec le contexte marocain.

## 2. Problematique

Le fret routier domestique souffre d'une coordination encore tres manuelle. Les demandes circulent entre telephone, messages et documents papier. Cette organisation favorise les trajets a vide, ralentit la prise de decision et rend le suivi documentaire difficile.

## 3. Solution proposee

Tariq.ai repond a cette problematique via une plateforme SaaS qui :

- centralise les demandes,
- structure les informations utiles,
- propose des suggestions de matching,
- genere une fourchette tarifaire indicative,
- lit les preuves de livraison,
- produit des indicateurs operationnels.

## 4. Dimension IA

La partie IA ne repose pas sur l'entrainement d'un grand modele proprietaire. Le projet retient plutot :

- des briques existantes d'OCR,
- des regles metier de normalisation,
- un moteur de scoring explicable,
- une option future d'apprentissage sur des donnees synthetiques ou reelles anonymisees.

Ce choix est plus realiste, plus defendable et plus utile pedagogiquement.

## 5. Faisabilite

### Faisabilite technique

Elevee pour un POC, car les composants requis sont simples a demonstrer.

### Faisabilite business

Bonne si le projet reste concentre sur quelques chargeurs pilotes et un corridor unique.

### Faisabilite juridique

Bonne en phase `plateforme SaaS`, moyenne a faible si le projet se presentait d'emblee comme un commissionnaire de transport operationnel.

## 6. Creation de l'entreprise

La structure retenue pour la simulation est une `SARL AU` ou une `SARL`. Le projet documente :

- la denomination,
- l'objet social,
- les statuts,
- les formalites de creation,
- les politiques minimales de conformite.

## 7. Business model

Le business model retenu est un modele `SaaS B2B` :

- abonnement chargeur,
- onboarding,
- reporting premium,
- options avancees.

La monetisation a la transaction est repoussee a une phase ulterieure pour rester coherente avec le cadre choisi.

## 8. Prototype realise

Le depot contient un POC web local qui montre :

- la saisie d'une demande de transport,
- la selection de transporteurs compatibles,
- le calcul d'une fourchette de prix,
- l'estimation d'un gain carbone,
- l'extraction des champs d'une preuve de livraison.

## 9. Risques principaux

- manque de donnees reelles au depart,
- adoption terrain,
- glissement reglementaire si la proposition de valeur est mal formulee,
- qualite variable des documents.

## 10. Conclusion

Tariq.ai est un projet credible pour un cadre academique car il combine :

- un probleme economique concret,
- une couche IA realiste,
- une mise en oeuvre technique accessible,
- une simulation de creation d'entreprise ancree dans le contexte marocain.

## 11. Annexes recommandees

- plan de realisation : `PLAN.md`
- dossier juridique et administratif : `docs/04_creation-societe-maroc.md`
- conformite donnees : `docs/05_conformite-cndp.md`
- cahier des charges : `docs/06_cahier-des-charges-poc.md`
- POC : `poc/`
