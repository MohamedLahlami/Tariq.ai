# Pitch investisseur - Tariq.ai

Document de travail pour preparer la video de 12 minutes et la session de questions-reponses.

## 1. Phrase d'accroche

Tariq.ai est un copilote IA pour les operations de fret routier au Maroc : il transforme les messages clients et les preuves de livraison en decisions exploitables, avec validation humaine.

## 2. Probleme

Les PME qui expedient des marchandises gerent encore beaucoup d'operations via telephone, WhatsApp, emails, tableurs et documents papier.

Consequences :

- demandes incompletes,
- temps perdu a rappeler le client,
- choix transporteur peu explicable,
- preuves de livraison tardives ou incoherentes,
- retours a vide mal exploites,
- faible tracabilite pour la direction.

## 3. Solution

Tariq.ai propose un assistant web qui :

1. lit une demande brute,
2. extrait origine, destination, date, vehicule, tonnage et urgence,
3. pose les questions manquantes,
4. recommande un transporteur compatible,
5. explique le score,
6. estime prix et CO2,
7. controle une preuve de livraison,
8. genere un message client.

## 4. Pourquoi l'IA est centrale

L'IA n'est pas ajoutee comme decoration. Elle porte la valeur du produit :

- comprehension de texte libre,
- qualification automatique,
- detection de risques,
- aide a la decision,
- reconciliation documentaire,
- generation de communication client.

La version actuelle est `hybride` : un vrai LLM peut etre branche pour l'intake et la generation du copilote, mais le fallback offline-first fiabilise la demo. L'OCR image local peut etre tente via Tesseract, sans devenir un prerequis.

## 5. Demonstration POC

Scenario video recommande :

1. coller une demande WhatsApp complete,
2. montrer les champs detectes,
3. montrer le copilote IA,
4. valider la demande,
5. expliquer le transporteur recommande,
6. charger une preuve incoherente,
7. montrer les alertes,
8. lire le message client genere,
9. conclure sur l'impact business.

## 6. Valeur client

| Valeur | Mesure POC |
| --- | --- |
| gain de temps | qualification estimee de 18 min a 5-8 min |
| reduction des erreurs | champs manquants et ambiguites visibles |
| meilleure decision | score et blockers transporteurs |
| controle documentaire | statut conforme / a verifier / incoherent |
| pilotage | prix indicatif, CO2, journal de decision |

## 7. Marche cible

Beachhead :

- PME agroalimentaires,
- distribution,
- industrie legere,
- corridor Casablanca <-> Agadir.

Utilisateur acheteur :

- dirigeant PME,
- responsable operations,
- responsable logistique.

Utilisateur quotidien :

- operateur logistique ou assistant operations.

## 8. Concurrence et differenciation

| Alternative | Limite | Differenciation Tariq.ai |
| --- | --- | --- |
| WhatsApp + Excel | non structure, non tracable | extraction IA et journal de decision |
| commissionnaire traditionnel | depend du reseau humain | outil de qualification et controle |
| marketplace transport | scope large | POC focalise sur assistant operations |
| TMS avance | trop lourd pour PME | adoption plus simple |

## 9. Business model

Revenus :

- Starter : 1 500 MAD/mois,
- Pro : 3 500 MAD/mois,
- onboarding : 2 000 MAD/client,
- reporting premium : 700 MAD/mois.

Unit economics de simulation :

- ARPA moyen : 2 400 MAD/mois,
- marge brute : 78 %,
- CAC pilote : 1 200 MAD,
- LTV brute : 44 928 MAD,
- point mort : environ 24 clients moyens actifs.

## 10. Traction attendue

La traction reelle reste a construire. Le plan pilote propose :

- 3 a 5 chargeurs interroges,
- 20 a 40 transporteurs references en demo,
- 1 corridor,
- mesure du temps de qualification,
- validation du prix acceptable,
- collecte de documents anonymises.

## 11. Demande d'investissement

Montant seed simule : `120 000 MAD`.

Utilisation :

| Poste | Montant |
| --- | ---: |
| backend leger et base de donnees | 35 000 MAD |
| UX et industrialisation POC | 20 000 MAD |
| prospection pilotes | 30 000 MAD |
| juridique/compliance | 15 000 MAD |
| reserve tresorerie | 20 000 MAD |

## 12. Risques et reponses

| Risque | Reponse |
| --- | --- |
| adoption lente | commencer par un workflow simple et accompagne |
| manque de donnees prix | prix indicatif, non prediction ferme |
| confusion juridique | rester SaaS d'aide a la decision |
| OCR fragile | texte OCR brut + validation humaine |
| concurrence | specialisation PME Maroc + document + IA explicable |

## 13. Message final

Nous ne demandons pas d'investir dans une marketplace logistique complete. Nous demandons d'investir dans une premiere brique IA concretement utile : qualifier plus vite, mieux choisir, mieux controler. Cette brique peut ensuite devenir le noyau d'une plateforme plus large.
