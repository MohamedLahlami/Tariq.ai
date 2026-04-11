# Conformite CNDP et protection des donnees

## 1. Objectif

Tariq.ai traitera des `donnees a caractere personnel` des lors qu'il collecte :

- noms et prenoms de contacts,
- numeros de telephone,
- emails professionnels,
- immatriculations ou informations sur les chauffeurs,
- documents de livraison contenant des noms, signatures ou cachets,
- eventuellement des donnees de localisation ou de disponibilite.

Le projet doit donc integrer une logique `privacy by design` des la phase POC.

## 2. Principes retenus pour le POC

- ne collecter que les donnees strictement utiles a la demonstration,
- eviter de stocker des copies de CIN, permis ou cartes grises si elles ne sont pas indispensables au POC,
- ne pas afficher publiquement les informations personnelles des transporteurs,
- prevoir un mode `anonymise / demo` pour les captures ecran du rapport.

## 3. Cartographie minimale des traitements

| Traitement | Donnees | Finalite | Niveau de sensibilite |
| --- | --- | --- | --- |
| Creation de compte chargeur | nom, email, telephone, societe | acces plateforme | moyen |
| Creation de fiche transporteur | nom, telephone, vehicule, zones | matching | moyen |
| Saisie de demande | origine, destination, quantite, date, contact | execution d'une recherche | moyen |
| Preuve de livraison | document, cachet, signature, date | verification documentaire | moyen a eleve |
| Journal de decision | score, explications, utilisateur | auditabilite | faible a moyen |

## 4. Regles de conception

### Minimisation

- pas de copie de documents d'identite dans la v1,
- pas de suivi GPS continu dans le POC,
- pas de conservation illimitee des documents uploades.

### Transparence

- chaque formulaire doit mentionner pourquoi la donnee est demandee,
- les utilisateurs doivent etre informes de la finalite et du contact de reference,
- les documents juridiques doivent rester coherents avec la loi marocaine applicable.

### Securite

- limitation des acces,
- historique des actions sensibles,
- suppression ou anonymisation des jeux de demonstration.

## 5. Points d'attention CNDP

Avant une mise en production reelle, le projet doit verifier :

1. le ou les responsables de traitement,
2. les sous-traitants techniques,
3. la ou les bases juridiques / finalites declarees,
4. l'obligation de notification ou d'autorisation prealable,
5. les conditions d'un eventuel transfert de donnees vers l'etranger.

## 6. Scenario hebergement et IA

### Scenario A : hebergement au Maroc

- prefere pour la simplicite documentaire,
- limite l'exposition immediate a la question du transfert international.

### Scenario B : hebergement ou API hors Maroc

- possible en POC, mais doit etre analyse formellement,
- exige une revue des clauses contractuelles et des flux de donnees,
- doit apparaitre noir sur blanc dans le memoire de conformite.

## 7. Politique de retention proposee

| Donnee | Retention proposee |
| --- | --- |
| Comptes demo inactifs | 12 mois puis purge |
| Demandes de transport demo | 12 mois |
| Preuves de livraison POC | 6 mois, puis suppression ou anonymisation |
| Journaux techniques | 6 a 12 mois selon utilite |

## 8. Procedure d'incident

En cas d'incident de donnees, l'equipe doit :

1. qualifier l'incident,
2. isoler le compte ou le document concerne,
3. documenter la cause et l'etendue,
4. corriger la faille,
5. mettre a jour le registre d'incident,
6. verifier les obligations d'information et de declaration applicables.

## 9. Livrables associes

- `docs/modeles/politique-confidentialite-tariqai.md`
- notice d'information courte a integrer dans les formulaires,
- registre interne des traitements,
- matrice des sous-traitants,
- procedure incident et exercice des droits.

## 10. Sources

- Voir `docs/SOURCES.md`.
