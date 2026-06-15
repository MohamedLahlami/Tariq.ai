# Tariq.ai

Tariq.ai est un projet academique de startup marocaine orientee `logistique + IA`.
Le livrable technique actuel est un POC web `hybride IA reelle + fallback offline-first` qui montre comment un copilote IA peut aider un operateur a qualifier une demande de transport, recommander une option, puis controler une preuve de livraison.

Le projet n'est pas presente comme une marketplace complete ni comme un commissionnaire de transport en production. La version actuelle defend un cas d'usage plus etroit et plus robuste : `assistant d'exploitation IA pour le fret routier`.

## Equipe

| Membre | Responsabilite principale | Taches confiees |
| --- | --- | --- |
| Mohamed Lahlami | Lead technique et integration POC | architecture du prototype, modules IA offline-first, matching explicable, tests, GitHub, preparation demo technique |
| Salma Jermoun | Business plan et strategie marche | analyse marche, concurrence, go-to-market, hypotheses commerciales, compte de resultat previsionnel, plan de financement |
| Abir Zennir | Dossier juridique, conformite et experience demo | creation de societe, CNDP, procedures operatoires, coherence documentaire, script video, preparation Q&A |

## Proposition de valeur

Tariq.ai cible les chargeurs marocains et les equipes operations qui gerent encore beaucoup de demandes par telephone, WhatsApp, email et documents papier.

Le POC montre une boucle complete :

1. reception d'une demande brute,
2. extraction de champs logistiques,
3. questions automatiques sur les informations manquantes,
4. validation humaine,
5. recommandation de transporteurs avec score explicable,
6. estimation indicative du prix et du gain carbone,
7. lecture d'une preuve de livraison textuelle,
8. reconciliation documentaire,
9. generation d'un message client.

## Point central IA

La demonstration met l'IA au centre via un `Copilote IA` :

- synthese operationnelle de la demande,
- score de confiance operationnelle,
- questions a poser au client,
- justification de la recommandation,
- message client genere,
- indicateurs mesurables du POC.
- impact business estime : temps gagne, qualite de demande, cout, risque documentaire et prochaine action.

La version actuelle peut utiliser un vrai modele LLM pour l'extraction de demande et la generation du copilote quand `OPENAI_API_KEY` est configure. Les regles locales restent le fallback de demo. L'OCR image peut aussi fonctionner localement via Tesseract quand le serveur Node est utilise.

## Plan du repository

| Chemin | Role |
| --- | --- |
| `README.md` | point d'entree GitHub et guide de lancement |
| `BP_Tariq.ai.pdf` | dossier business principal : marche, produit, strategie, concurrence, juridique, CNDP, previsionnel financier et sources |
| `presentation-demo/tariq-ai-presentation.pptx` | support de presentation pour la video de pitch et la demonstration |
| `presentation-demo/tariq-ai-demo-agent-script.md` | script detaille pour enregistrer le segment demo produit en 2 minutes |
| `poc/` | prototype web, adaptateurs IA et serveur demo optionnel |
| `automation/` | scripts experimentaux d'automatisation autour du workflow demo |
| `docs/` | notes de travail historiques ayant servi a construire le business plan; le document de reference a presenter reste `BP_Tariq.ai.pdf` |

## Technologies

- HTML, CSS et JavaScript modules.
- Prototype web servi soit en statique, soit via `node poc/server.mjs` pour activer les endpoints IA.
- IA reelle optionnelle : endpoints OpenAI/OpenAI-compatible pour intake et copilote.
- IA offline-first : parseurs, lexiques, scoring, reconciliation documentaire et copilote local en fallback.
- OCR local optionnel : Tesseract via le serveur Node si le binaire est installe.
- `localStorage` pour restaurer le dernier scenario.
- Tests Node.js sans dependance externe.
- Impact business visible : temps gagne, cout indicatif, risque documentaire et prochaine action.

## Lancer le POC

Le POC doit etre servi via HTTP pour charger les modules ES.

### Mode recommande pour la soutenance : IA reelle + fallback

Configurer la cle localement, sans la committer. Le serveur lit aussi le fichier local `.env` quand il existe :

```bash
OPENAI_API_KEY="sk-..." OPENAI_MODEL="gpt-4o-mini" PORT=8012 node poc/server.mjs
```

Option OpenAI-compatible avec Mistral :

```bash
OPENAI_API_KEY="..." OPENAI_BASE_URL="https://api.mistral.ai/v1" OPENAI_MODEL="mistral-small-latest" PORT=8012 node poc/server.mjs
```

Option OCR image locale pour la demo :

```bash
brew install tesseract tesseract-lang
TESSERACT_LANG="fra+eng" PORT=8012 node poc/server.mjs
```

L'OCR accepte des images propres (`png`, `jpg`, `webp`) de bons de livraison. Les PDF ne sont pas traites directement dans le POC actuel; utiliser une image ou coller le texte OCR brut.

Puis ouvrir :

```text
http://127.0.0.1:8012/poc/
```

Sans `OPENAI_API_KEY`, le meme serveur demarre en fallback local. Si le port est occupe :

```bash
PORT=8013 node poc/server.mjs
```

### Mode statique de secours

```bash
python3 -m http.server 8012
```

Scenario recommande pour la video :

1. ouvrir le POC,
2. cliquer sur `Demarrer la qualification`,
3. coller une demande client brute dans l'etape `Demande`,
4. lancer l'analyse IA et montrer les champs extraits,
5. valider humainement la demande structuree,
6. montrer la recommandation `Atlas Retour`, le score explicable, le prix indicatif et le gain carbone,
7. coller le texte du bon de livraison dans l'etape `Preuve`,
8. montrer la reconciliation documentaire puis le message client genere dans la synthese.

Le script complet du segment demo est dans `presentation-demo/tariq-ai-demo-agent-script.md`. Il contient le texte exact a coller, la preuve de livraison conforme, une scene optionnelle de preuve incoherente et les points visuels a verifier avant l'enregistrement.

## Tester le POC

```bash
node --check poc/app.mjs
node --check poc/server.mjs
node poc/test.mjs
```

Les tests couvrent :

- extraction d'une demande complete,
- detection de champs manquants,
- detection d'ambiguites,
- precedence d'une date explicite sur une date relative,
- matching transporteur,
- reconciliation documentaire conforme/incoherente,
- rapport du copilote IA,
- normalisation des sorties IA,
- fallback local de l'adaptateur navigateur,
- mini-evaluation du POC.

## Documents requis

| Livrable | Etat actuel | Lien |
| --- | --- | --- |
| Prototype POC | disponible | `poc/` |
| Business plan complet | disponible | `BP_Tariq.ai.pdf` |
| Rapport projet, strategie, finance, juridique et sources | encapsules dans le business plan | `BP_Tariq.ai.pdf` |
| Pitch/slides | disponible | `presentation-demo/tariq-ai-presentation.pptx` |
| Script demo produit | disponible | `presentation-demo/tariq-ai-demo-agent-script.md` |
| Video pitch/demo finale | a produire | lien a ajouter apres depot |

Les fichiers sous `docs/` restent utiles comme notes de travail et historique de construction, mais ils ne doivent pas etre consideres comme les livrables principaux. Pour la lecture finale, utiliser en priorite `BP_Tariq.ai.pdf`, le prototype `poc/` et la presentation PowerPoint.

## Points forts du POC

- Parcours de demonstration guide en une page.
- Fonctionnement defendable avec ou sans API externe.
- Vrai LLM branchable pour l'intake et la generation copilote.
- Cle API jamais exposee dans le navigateur.
- OCR image local optionnel via Tesseract.
- IA visible dans la qualification, les questions, la recommandation, la reconciliation et le message client.
- Matching explicable avec score, raisons et candidats exclus.
- Controle documentaire qui detecte les ecarts critiques.
- Posture investisseur plus claire : impact business, unit economics et pitch dedie.
- Tests locaux simples et rapides.

## Axes d'amelioration

- Ajouter un backend persistant apres la soutenance pour journaliser les appels IA et auditer les corrections humaines.
- Ajouter plus de jeux de test et de cas terrain.
- Ajouter un mode multi-demandes et historique.
- Ajouter une vraie base de donnees et une journalisation auditable.
- Valider les hypotheses business avec des entretiens chargeurs/transporteurs.
- Continuer a renforcer le business plan PDF avec des sources et calculs detailles lorsque de nouvelles validations terrain sont disponibles.

## Perspectives produit

Phase suivante recommandee :

1. consolider le POC pour la soutenance,
2. produire la video de pitch/demo demandee,
3. utiliser `BP_Tariq.ai.pdf` comme dossier de reference pour le jury et l'ameliorer avec les retours terrain,
4. tester le prototype avec 3 a 5 utilisateurs cibles,
5. ajouter un backend leger uniquement apres validation du workflow.

## Limites assumees

- Le POC ne cree pas de contrat de transport.
- La validation finale reste humaine.
- La tarification est indicative.
- Le matching est une aide a la decision, pas une orchestration temps reel.
- Le mode LLM depend d'une cle API locale et d'un acces reseau.
- L'OCR image depend d'un binaire Tesseract local et des donnees `fra+eng`; il reste un confort, pas un prerequis.
- Les elements juridiques et CNDP du business plan sont des travaux academiques a valider avant usage reel.
