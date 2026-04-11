# Cahier des charges du POC Tariq.ai

## 1. Objet

Ce POC doit demontrer qu'une plateforme simple peut :

- recevoir une demande de transport,
- calculer des suggestions de matching,
- produire une fourchette tarifaire,
- estimer un gain carbone,
- exploiter une preuve de livraison.

## 2. Perimetre fonctionnel

### Inclus

- formulaire de demande chargeur,
- catalogue transporteurs de demonstration,
- score de matching explicable,
- journal de decision,
- fourchette tarifaire indicative,
- estimation carbone,
- lecture d'une preuve de livraison textuelle.

### Exclu

- paiement,
- geolocalisation temps reel,
- gestion contractuelle,
- application mobile complete,
- reseau multi-tenant securise,
- interfacage avec des transporteurs reels.

## 3. Utilisateurs

- `Chargeur` : saisit une demande.
- `Operateur Tariq.ai` : verifie les suggestions.
- `Transporteur` : apparait dans le catalogue et peut etre retenu.

## 4. Entites principales

| Entite | Champs minimum |
| --- | --- |
| ShipmentRequest | origine, destination, date, tonnage, type vehicule, urgence, description |
| CarrierProfile | nom, ville actuelle, zones, type vehicule, capacite, fiabilite, note, bonus retour |
| MatchSuggestion | transporteur, score, raisons, prix estime, delai |
| PriceSuggestion | distance, base, min, max, facteurs |
| ProofOfDelivery | numero, expediteur, transporteur, origine, destination, date, statut |
| CarbonSavingEstimate | distance, economie potentielle, hypothese |

## 5. Regles metier du POC

### Matching

- le type de vehicule doit etre compatible,
- la capacite doit couvrir la charge,
- un trajet ou retour compatible augmente fortement le score,
- la fiabilite et la disponibilite bonifient la recommandation.

### Prix

- le prix est derive d'une distance de reference,
- il est module par le type de vehicule et l'urgence,
- l'affichage final est une fourchette.

### Carbone

- l'estimation repose sur une methode simple et documentee,
- le calcul compare un trajet dedie a un retour compatible.

### Preuve de livraison

- l'extraction doit detecter au minimum le numero de document, les lieux, la date, le transporteur et le statut.

## 6. Ecrans attendus

### Ecran 1 : Tour de controle

- resume du projet,
- KPIs de demonstration,
- rappel du corridor pilote.

### Ecran 2 : Saisie de demande

- formulaire simple,
- bouton `Charger un exemple`,
- bouton `Analyser la demande`.

### Ecran 3 : Resultats IA

- carte de synthese du trajet,
- top transporteurs suggeres,
- journal de decision,
- fourchette tarifaire,
- estimation carbone.

### Ecran 4 : Lecture documentaire

- zone de texte OCR brut ou exemple,
- extraction des champs,
- affichage propre de la preuve de livraison.

## 7. Critere d'acceptation

- une demande validee produit au moins une suggestion exploitable,
- l'utilisateur comprend pourquoi un transporteur est mieux classe,
- le prix est justifie par des facteurs lisibles,
- l'estimation carbone est coherente avec l'idee de retour compatible,
- la preuve de livraison est lisible sans intervention technique.

## 8. Livrable technique dans ce depot

Le dossier `poc/` constitue la premiere version du livrable technique.
