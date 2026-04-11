# Registre interne des traitements - Tariq.ai

> Modele de travail pour la simulation academique.

| ID | Traitement | Personnes concernees | Donnees traitees | Finalite | Acces interne | Retention | Observation |
| --- | --- | --- | --- | --- | --- | --- | --- |
| RT-01 | Gestion des comptes chargeurs | Contacts chargeurs | nom, email, telephone, societe, ville | ouvrir et administrer le compte | admin, ops | 12 mois apres inactivite | minimiser les champs |
| RT-02 | Gestion des fiches transporteurs | Contacts transporteurs | nom, telephone, type vehicule, capacite, zones, disponibilite | generer des suggestions de matching | admin, ops | 12 mois apres inactivite | ne pas stocker de piece d'identite dans le POC |
| RT-03 | Saisie des demandes de transport | Chargeurs | origine, destination, date, tonnage, description, contact | rechercher des options compatibles | ops, moteur de matching | 12 mois | anonymiser pour les demos |
| RT-04 | Journal de decision IA | Utilisateurs internes | score, raisons, date, utilisateur, transporteur suggere | auditabilite et amelioration produit | admin, ops | 12 mois | utile pour justification des choix |
| RT-05 | Preuves de livraison | Chargeurs, transporteurs, tiers mentionnes sur document | numero BL, nom expediteur, nom transporteur, date, statut, document image ou texte | verification documentaire | ops | 6 mois | suppression ou anonymisation apres usage |
| RT-06 | Journaux techniques | Utilisateurs plateforme | identifiant de session, horodatage, action, logs d'erreur | securite et maintenance | admin technique | 6 a 12 mois | ne pas y dupliquer les documents |

## Regles d'usage

- chaque nouveau traitement doit etre ajoute avant mise en production,
- tout sous-traitant externe doit etre rattache au traitement concerne,
- toute retention superieure doit etre justifiee,
- les jeux de demonstration integres au rapport doivent etre anonymises.
