# Rapport de projet - Tariq.ai

## 1. Introduction

Le projet Tariq.ai simule la creation d'une startup marocaine utilisant l'intelligence artificielle pour resoudre un probleme concret du transport routier de marchandises : la transformation d'informations brutes et disperses en decisions exploitables.

Le choix final du projet n'est pas une marketplace complete. La forme retenue pour le POC est un `assistant d'exploitation IA hybride`, plus faisable, plus stable et plus defendable dans un cadre academique.

## 2. Problematique

Le fret routier domestique souffre d'une coordination encore tres manuelle :

- les demandes arrivent par telephone, WhatsApp ou email,
- les informations essentielles sont souvent incompletes,
- la selection du transporteur depend de savoirs disperses,
- les preuves de livraison arrivent tard ou sous forme peu exploitable,
- les allers-retours a vide degradent les couts et l'empreinte carbone.

Le probleme principal n'est donc pas seulement le matching, mais la `mise en qualite de l'information`.

## 3. Solution proposee

Tariq.ai repond a cette problematique via un assistant ops web qui joue une boucle complete :

1. reception d'une demande brute,
2. extraction automatique des champs logistiques,
3. validation humaine de la demande structuree,
4. recommandation explicable des meilleurs transporteurs,
5. lecture d'une preuve de livraison,
6. reconciliation entre la preuve et la demande validee.

Cette approche garde la demo simple, montre clairement ou intervient l'IA et laisse a l'humain la validation finale.

## 4. Dimension IA

La partie IA ne repose pas sur l'entrainement d'un grand modele proprietaire. Le projet retient plutot une logique `understanding + decision support` :

- extraction LLM optionnelle pour comprendre une demande libre,
- fallback offline-first pour garantir la demo,
- generation LLM optionnelle du copilote,
- lecture structuree d'un document logistique textuel,
- moteur de scoring explicable pour le matching,
- alertes de coherence entre demande et preuve de livraison.

Ce choix est plus realiste qu'une automatisation complete : l'API montre une vraie IA generative, tandis que le fallback local evite qu'une panne reseau bloque la soutenance.

## 5. Faisabilite

### Faisabilite technique

Elevee pour un POC, car le produit peut fonctionner en `single-page`, avec un serveur IA optionnel, et sans internet grace au fallback.

### Faisabilite business

Bonne si le projet reste concentre sur un corridor pilote, un petit nombre de chargeurs et une promesse simple : `mieux comprendre, mieux choisir, mieux controler`.

### Faisabilite juridique

Bonne si Tariq.ai reste presente comme un outil SaaS et d'aide a la decision. Le risque augmente si le projet se presentait comme commissionnaire ou operateur de transport a part entiere.

## 6. Creation de l'entreprise

La structure retenue pour la simulation est une `SARL AU` ou une `SARL`. Le projet documente :

- la denomination,
- l'objet social,
- les statuts,
- les formalites de creation au Maroc,
- les politiques minimales de confidentialite et de conformite.

## 7. Business model

Le business model de reference reste `SaaS B2B` :

- abonnement pour chargeurs ou equipes ops,
- onboarding et parametres metier,
- reporting et tableaux de bord,
- options documentaires et controles avances.

La monetisation a la transaction et l'exploitation temps reel ne font pas partie du chemin critique du POC.

## 8. Prototype realise

Le depot contient un POC web local qui montre :

- une page unique de demonstration,
- un intake intelligent en francais,
- un serveur demo optionnel pour l'extraction LLM et la generation copilote,
- un panneau de copilote IA avec synthese, score de risque, questions client et message genere,
- un panneau d'impact business et de posture IA defendable,
- une validation humaine de la demande structuree,
- un matching explicable avec candidats exclus et score detaille,
- une fourchette de prix et un gain carbone de demonstration,
- une lecture de preuve de livraison,
- un OCR image local optionnel via Tesseract,
- une reconciliation documentaire avec alertes,
- une mini-evaluation locale du POC dans les tests,
- un support de pitch investisseur dans `docs/09_pitch-investisseur.md`.

## 9. Risques principaux

- manque de donnees reelles au depart,
- heterogeneite des messages et des documents,
- confusion entre recommandation IA et engagement contractuel,
- derive produit vers une plateforme trop complexe trop tot.

## 10. Conclusion

Tariq.ai est un projet credible pour un cadre academique car il combine :

- un probleme economique concret,
- une couche IA visible mais pragmatique,
- une implementation technique faisable rapidement,
- une simulation de creation d'entreprise ancree dans le contexte marocain.

Le pivot vers un `assistant d'exploitation hybride avec fallback offline-first` renforce la soutenabilite du projet : la demo devient stable, le cas d'usage est clair et la valeur de l'IA reste comprensible.

## 11. Annexes recommandees

- plan de realisation : `PLAN.md`
- dossier juridique et administratif : `docs/04_creation-societe-maroc.md`
- conformite donnees : `docs/05_conformite-cndp.md`
- cahier des charges : `docs/06_cahier-des-charges-poc.md`
- pitch investisseur : `docs/09_pitch-investisseur.md`
- POC : `poc/`
