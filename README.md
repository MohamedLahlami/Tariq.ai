# Tariq.ai

Tariq.ai est un projet academique de startup marocaine orientee `logistique + IA`.
Le positionnement retenu dans ce depot est celui d'une `plateforme SaaS B2B` de mise en relation et d'aide a la decision pour le fret routier domestique, avec un corridor pilote `Casablanca <-> Agadir`.

## Contenu du depot

- `tariqai.md` : brouillon initial en anglais.
- `PLAN.md` : plan de realisation retenu.
- `docs/` : dossier documentaire en francais.
- `poc/` : premier prototype web local du `dashboard assiste`.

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

Le POC est autonome et ne demande pas d'installation.

1. Ouvrir `poc/index.html` dans un navigateur.
2. Charger l'exemple de demande ou saisir une demande manuellement.
3. Observer les suggestions de matching, la fourchette tarifaire, l'estimation carbone et la lecture de preuve de livraison.

## Limites assumees

- Le POC ne cree pas de contrat de transport.
- La tarification est indicative et explicable, pas predictive au sens industriel.
- La lecture OCR est simulee via parsing de texte extrait; l'integration d'un vrai moteur OCR est documentee dans `docs/02_faisabilite-technique-et-ia.md`.
- Les modeles juridiques sont des brouillons de travail pour la simulation academique; ils doivent etre valides localement avant tout usage reel.
