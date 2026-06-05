# Plan de realisation de Tariq.ai

## Resume

- La direction la plus faisable pour la demo n'est pas une marketplace complete, mais un `assistant d'exploitation IA hybride`.
- Le POC doit rester `single-page`, avec `serveur IA optionnel`, `sans dependance API critique`, pour garantir une demonstration stable.
- L'IA visible sera portee par deux moments forts :
  - `intake intelligent` sur une demande libre,
  - `lecture et reconciliation documentaire` sur une preuve de livraison,
  - `generation copilote` avec LLM quand une cle API est configuree.
- Le matching, la tarification et le carbone restent importants, mais comme `decision support explicable`, pas comme promesse de prediction industrielle.

## Direction produit retenue

- Recentrer la demo sur un scenario unique et complet :
  1. un operateur colle un message brut de type WhatsApp ou email,
  2. le systeme extrait les champs logistiques avec un niveau de confiance,
  3. l'operateur valide ou corrige la demande structuree,
  4. le moteur propose et explique les meilleurs transporteurs,
  5. une preuve de livraison est analysee puis comparee a la demande pour detecter les ecarts.
- Garder la langue `francais d'abord`.
- Ne pas poursuivre dans cette iteration :
  - backend produit complet,
  - paiement,
  - GPS temps reel,
  - vraie OCR image comme prerequis,
  - apprentissage lourd d'un modele dedie.

## Travaux a mener

- `Repositionnement produit` : presenter Tariq.ai comme un assistant ops web qui structure l'information et assiste la decision sans pretendre automatiser tout le transport.
- `Implementation POC` : construire une page unique avec quatre blocs :
  - `Copilote IA`
  - `Demande brute`
  - `Demande structuree`
  - `Decision engine`
  - `Preuve de livraison`
- `Contrats internes` : figer les objets `ShipmentIntakeDraft`, `ShipmentRequest`, `MatchSuggestion`, `ProofOfDeliveryDraft` et `ConsistencyAlert`.
- `Couche IA offline-first` :
  - dictionnaires de villes, vehicules et urgences,
  - regex et regles de normalisation,
  - extraction conservative,
  - endpoints reels pour API LLM et OCR local sans les rendre bloquants.
- `Moteur de decision` :
  - filtres durs sur vehicule, capacite et couverture,
  - bonus de score lisibles,
  - blockers visibles pour les candidats exclus,
  - prix indicatif et estimation carbone documentes.
- `Lecture documentaire` :
  - extraction du numero de document, des lieux, de la date, du transporteur, de la quantite et du statut,
  - OCR image local optionnel via Tesseract si le serveur Node est lance,
  - comparaison avec la demande validee et le transporteur retenu,
  - rendu simple : `conforme`, `a verifier`, `incoherent`.
- `Impact investisseur` : afficher dans le POC le temps gagne, la qualite de la demande, le cout indicatif, le risque documentaire et la prochaine action.
- `Dossier documentaire` : maintenir le business plan, la creation de societe au Maroc, la conformite CNDP, les procedures operatoires, le rapport projet et le pitch investisseur en coherence avec ce POC recentre.
- `Mode IA reelle` : lancer `node poc/server.mjs` avec `OPENAI_API_KEY` pour activer l'extraction LLM et la generation du copilote.

## Strategie IA et regles de pivot

- L'IA centrale du POC est definie comme `understanding + decision support` :
  - comprendre une demande libre,
  - comprendre un document logistique,
  - assister la decision via ranking et alertes.
- Si une extension IA est exigee academiquement, elle doit rester secondaire :
  - petit modele de ranking,
  - ou classifieur `compatible / non compatible`,
  - entraine sur donnees synthetiques ou annotees en interne.
- Regles de pivot obligatoires :
  - si l'OCR image locale devient lourde ou instable, rester sur `image preview + texte OCR brut`,
  - si une integration API ajoute latence, cout ou risque de panne, laisser le fallback local hors chemin critique,
  - si la structure du code devient trop complexe, garder une architecture simple mais modulaire,
  - si le matching parait trop abstrait pour le jury, remettre l'accent sur `message brut -> demande exploitable` et `document brut -> preuve controlee`.

## Test plan

- `Extraction demande brute`
  - message simple en francais,
  - message incomplet avec champs manquants,
  - message avec vocabulaire logistique varie,
  - message ambigu ou contradictoire qui doit remonter une alerte plutot qu'une extraction fausse.
- `Matching`
  - exclusion correcte sur incompatibilite vehicule ou capacite,
  - bonus visible pour retour compatible,
  - score breakdown coherent et stable,
  - absence de faux positifs quand la demande est hors perimetre.
- `Lecture documentaire`
  - extraction des champs essentiels,
  - detection d'un document conforme,
  - detection d'un ecart entre demande et preuve.
- `Robustesse demo`
  - fonctionnement complet sans internet,
  - conservation du dernier scenario via `localStorage`,
  - smoke tests HTML, CSS et JS,
  - verifications Node sur les modules de parsing et de scoring.
- `Acceptance demo`
  - la demo doit pouvoir etre jouee de bout en bout en moins de 3 minutes,
  - l'utilisateur doit comprendre ou l'IA intervient et ou l'humain valide,
  - aucun element critique ne doit dependre d'une API externe sans fallback.

## Hypotheses verrouillees

- `Assistant ops web` retenu comme forme du POC.
- `Hybride IA reelle + fallback offline-first` retenu comme mode d'execution.
- `Francais d'abord` retenu pour les entrees.
- Les deux moments IA retenus sont `intake + documents`; le matching reste la consequence visible de cette structuration.
- Le copilote IA devient le point central de demonstration : synthese, questions client, risque, recommandation, impact business et message client.
- La preuve de livraison image n'est pas un prerequis de succes.
- La tarification reste indicative, le matching reste une aide a la decision et toute validation finale reste humaine.
