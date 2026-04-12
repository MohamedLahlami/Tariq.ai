# Tariq.ai

Tariq.ai est un projet academique de startup marocaine orientee `logistique + IA`.
La forme de POC retenue dans ce depot est un `assistant d'exploitation IA offline-first` qui aide un operateur a :

- transformer une demande brute en demande exploitable,
- expliquer un matching transporteur,
- lire une preuve de livraison,
- signaler les incoherences avant validation humaine.

L'ambition business reste B2B, mais la demonstration se concentre volontairement sur un scenario unique, simple et defendable pour le jury.

## Contenu du depot

- `tariqai.md` : brouillon initial en anglais.
- `PLAN.md` : plan V2 retenu pour le POC.
- `docs/` : dossier documentaire en francais.
- `poc/` : POC web statique `single-page` et `offline-first`.

## Dossier documentaire

- `docs/01_positionnement-produit.md`
- `docs/02_faisabilite-technique-et-ia.md`
- `docs/03_business-plan.md`
- `docs/04_creation-societe-maroc.md`
- `docs/05_conformite-cndp.md`
- `docs/06_cahier-des-charges-poc.md`
- `docs/07_procedures-operatoires.md`
- `docs/08_rapport-projet.md`
- `docs/SOURCES.md`
- `docs/modeles/`

## Utiliser le POC

Le POC ne depend d'aucune API externe, mais il doit etre servi via un petit serveur HTTP local pour charger les modules ES.

1. Depuis la racine du depot, lancer `python3 -m http.server 8012`.
2. Ouvrir `http://127.0.0.1:8012/poc/`.
3. Jouer le scenario de demo : `Demande brute -> Demande structuree -> Decision engine -> Preuve de livraison`.

## Tester le POC

- Verification logique : `node poc/test.mjs`
- Verification syntaxique du bootstrap : `node --check poc/app.mjs`

## Limites assumees

- Le POC ne cree pas de contrat de transport et ne remplace pas une validation humaine.
- La tarification est indicative et explicable, pas predictive au sens industriel.
- La lecture documentaire repose sur du texte OCR brut et sur des regles offline-first; l'image reste optionnelle dans cette version.
- Le matching est un outil d'aide a la decision, pas une promesse d'orchestration temps reel.
- Les modeles juridiques sont des brouillons de travail pour la simulation academique; ils doivent etre valides localement avant tout usage reel.
