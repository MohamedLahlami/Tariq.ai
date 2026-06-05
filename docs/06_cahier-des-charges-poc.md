# Cahier des charges du POC Tariq.ai

## 1. Objet

Ce POC doit demontrer qu'un `assistant d'exploitation IA hybride` peut :

- recevoir une demande de transport au format libre,
- l'extraire en champs logistiques structures avec un niveau de confiance,
- laisser un humain corriger puis valider la demande,
- proposer un matching transporteur explicable,
- lire une preuve de livraison textuelle,
- tenter un OCR image local quand le serveur Node et Tesseract sont disponibles,
- comparer la preuve a la demande pour signaler les ecarts.

## 2. Perimetre fonctionnel

### Inclus

- page unique de demonstration,
- parser local de demande brute,
- extraction LLM optionnelle de demande brute,
- generation LLM optionnelle du copilote,
- formulaire structure avec badges de confiance,
- moteur de matching avec score breakdown,
- fourchette tarifaire indicative,
- estimation carbone de demonstration,
- lecture d'une preuve de livraison via texte OCR brut,
- OCR image local optionnel via Tesseract,
- reconciliation documentaire,
- memorisation du dernier scenario via `localStorage`.

### Exclu

- backend produit complet,
- paiement,
- geolocalisation temps reel,
- OCR image comme prerequis,
- application chauffeur complete,
- integration avec des transporteurs reels,
- apprentissage lourd d'un modele dedie.

## 3. Utilisateur principal

- `Operateur Tariq.ai` : colle le message brut, valide la demande, choisit une option et controle la preuve de livraison.

## 4. Contrats fonctionnels

| Entite | Champs minimum |
| --- | --- |
| ShipmentIntakeDraft | rawText, origin, destination, shipmentDate, vehicleType, tonnage, cargoDescription, urgency, confidenceByField, missingFields |
| ShipmentRequest | version validee manuellement, canonique, isValid, missingFields |
| MatchSuggestion | carrierId, score, scoreBreakdown, reasons, blockers, estimatedPrice, estimatedCarbonSaving, eta |
| ProofOfDeliveryDraft | rawText, documentNumber, carrier, origin, destination, deliveryDate, quantity, status, confidenceByField |
| ConsistencyAlert | severity, field, message, expected, actual |

## 5. Regles metier du POC

### Intake intelligent

- l'extraction utilise un LLM si `OPENAI_API_KEY` est configure,
- les sorties du LLM sont normalisees localement,
- les dictionnaires et regex restent le fallback de demonstration,
- si un champ reste ambigu, il doit remonter en `manquant` ou en `alerte`,
- le systeme ne doit pas inventer une route, une date ou un tonnage.

### Copilote IA

- le copilote genere une synthese, des questions, un raisonnement de recommandation et un message client,
- la generation peut venir d'un LLM reel,
- le score de risque, l'impact business et les garde-fous restent calcules localement,
- le fallback local doit conserver la demo jouable sans internet.

### Matching

- filtres durs : vehicule, capacite, couverture,
- bonus : corridor prefere, retour compatible, fiabilite, disponibilite,
- les candidats exclus doivent afficher leurs blockers.

### Prix

- le prix est derive d'une distance de reference,
- il est module par type de vehicule, urgence et tonnage,
- l'affichage final est une fourchette indicative.

### Carbone

- l'estimation repose sur une methode simple et transparente,
- le calcul compare un trajet dedie a un retour compatible potentiel.

### Preuve de livraison

- l'extraction doit detecter au minimum le numero de document, les lieux, la date, le transporteur, la quantite et le statut,
- la reconciliation doit signaler les ecarts d'origine, destination, date, tonnage ou transporteur,
- le rendu final doit etre `conforme`, `a verifier` ou `incoherent`.

## 6. Ecran attendu

Le POC doit rester `single-page` avec un panneau central de copilote IA et quatre blocs metier :

### Panneau central : Copilote IA

- synthese operationnelle,
- score de confiance operationnelle,
- questions a poser au client,
- justification de la recommandation,
- message client genere,
- preuves mesurables du POC,
- impact business estime,
- posture IA defendable.

### Bloc 1 : Demande brute

- zone de texte libre,
- exemples realistes,
- resume d'analyse,
- alertes,
- champs manquants.

### Bloc 2 : Demande structuree

- champs extraits,
- badges de confiance,
- corrections manuelles,
- bouton de validation.

### Bloc 3 : Decision engine

- synthese de la demande retenue,
- top suggestions,
- candidats exclus,
- journal de decision,
- fourchette tarifaire,
- gain carbone,
- option retenue.

### Bloc 4 : Preuve de livraison

- apercu image facultatif,
- tentative OCR locale sur image si disponible,
- zone de texte OCR brut,
- extraction des champs,
- statut de reconciliation et alertes.

## 7. Critere d'acceptation

- la demo se joue de bout en bout en moins de 3 minutes,
- un message complet produit une demande exploitable sans correction lourde,
- un message incomplet ou ambigu remonte des manques et des alertes explicites,
- une demande validee produit au moins une suggestion compatible,
- l'utilisateur comprend pourquoi un transporteur est mieux classe,
- le copilote IA genere une synthese, des questions client et un message exploitable,
- le mode LLM peut etre active sans exposer la cle API dans le navigateur,
- le POC affiche une estimation d'impact business et la prochaine action recommandee,
- la preuve de livraison peut etre lue sans infrastructure externe via texte OCR brut,
- l'OCR image reste optionnel et ne bloque pas le scenario,
- un ecart majeur entre demande et preuve est detecte.

## 8. Livrable technique dans ce depot

Le dossier `poc/` constitue la version V3 du livrable technique.
