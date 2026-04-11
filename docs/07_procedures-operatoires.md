# Procedures operatoires de Tariq.ai

## SOP-01 : Onboarding chargeur

### Objectif

Creer une fiche client exploitable sans surcollecte.

### Etapes

1. Collecter raison sociale, contact principal, telephone, email, ville.
2. Identifier les flux principaux : origine, destination, frequence, type de marchandise.
3. Valider les types de vehicules habituellement demandes.
4. Activer l'acces de demonstration.
5. Archiver la fiche d'onboarding.

## SOP-02 : Onboarding transporteur

### Objectif

Creer une fiche transporteur standardisee.

### Etapes

1. Recueillir identite de contact, telephone et zone de circulation.
2. Enregistrer le ou les types de vehicules et la capacite.
3. Renseigner les disponibilites habituelles.
4. Evaluer un score initial de fiabilite interne.
5. Marquer clairement la fiche comme `demo` ou `verifiee`.

## SOP-03 : Publication d'une demande

### Objectif

Transformer une demande brute en objet exploitable.

### Etapes

1. Verifier origine, destination, date, charge et type de vehicule.
2. Corriger les champs ambigus.
3. Enregistrer la demande dans le systeme.
4. Lancer l'analyse et recuperer les suggestions.
5. Conserver le journal de decision.

## SOP-04 : Validation d'un matching

### Objectif

Eviter qu'une suggestion IA soit confondue avec une decision engageante sans controle humain.

### Etapes

1. Examiner le top 3 des suggestions.
2. Verifier la compatibilite metier et documentaire.
3. Rejeter les suggestions a score eleve mais non plausibles.
4. Noter la decision finale et la raison du choix.
5. Communiquer uniquement une `proposition` au chargeur.

## SOP-05 : Traitement d'une preuve de livraison

### Objectif

Transformer un document brut en information exploitable.

### Etapes

1. Collecter le fichier ou le texte OCR.
2. Extraire les champs essentiels.
3. Corriger manuellement si besoin.
4. Marquer le statut : conforme, incomplet, litige.
5. Conserver une copie dans la duree de retention definie.

## SOP-06 : Gestion de litige

### Objectif

Encadrer les cas de document incomplet ou de livraison contestee.

### Etapes

1. Ouvrir un dossier avec reference de demande.
2. Identifier les pieces manquantes.
3. Geler toute automatisation aval.
4. Escalader au responsable operations.
5. Cloturer avec une trace ecrite.

## SOP-07 : Exercice des droits et incident donnees

### Objectif

Assurer un minimum de gouvernance CNDP.

### Etapes

1. Enregistrer toute demande d'acces, rectification ou opposition.
2. Verifier l'identite du demandeur.
3. Traiter la demande dans le cadre defini par la politique interne.
4. Journaliser les decisions.
5. En cas d'incident, appliquer la procedure d'isolement et d'analyse.
