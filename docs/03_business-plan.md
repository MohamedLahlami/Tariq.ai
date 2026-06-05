# Business plan de Tariq.ai

> Version de travail pour la soutenance. Les chiffres sont des hypotheses de simulation a justifier et affiner avant depot final.

## 1. Executive summary

Tariq.ai est une startup SaaS B2B qui propose un copilote IA pour les operations de fret routier au Maroc. Le produit aide un chargeur ou un operateur logistique a transformer une demande brute en demande exploitable, a identifier des transporteurs compatibles, a estimer un prix indicatif, a reduire les retours a vide et a controler une preuve de livraison.

Le projet part d'un constat simple : une partie importante de la coordination transport repose encore sur appels, WhatsApp, emails, tableurs et documents papier. Cette fragmentation cree des delais, des erreurs, une faible tracabilite et une mauvaise exploitation des retours de camions.

Le POC actuel defend une proposition etroite et credible : un assistant d'exploitation IA `hybride` pour le corridor pilote `Casablanca <-> Agadir`. Le POC ne pretend pas remplacer un commissionnaire de transport ni automatiser juridiquement l'operation. Il assiste l'humain dans la qualification, la recommandation et le controle documentaire, avec LLM optionnel et fallback offline-first.

L'opportunite investisseur repose sur trois points :

- une douleur metier concrete et frequente,
- un produit IA demonstrable sans infrastructure lourde,
- un modele SaaS B2B qui peut commencer avec peu de clients pilotes.

## 2. Presentation de la societe

### Denomination

- Nom commercial : `Tariq.ai`
- Denomination juridique de simulation : `Tariq AI SARL AU`
- Forme retenue : SARL AU au demarrage, transformable en SARL si plusieurs associes entrent au capital.

### Capital et repartition de simulation

| Associe | Role | Part de capital simulee |
| --- | --- | --- |
| Mohamed Lahlami | Lead technique | 40 % |
| Salma Jermoun | Business et finance | 30 % |
| Abir Zennir | Conformite, operations et documentation | 30 % |

Capital social de simulation : `30 000 MAD`.

### Dirigeance

Gerant de simulation : Mohamed Lahlami, avec delegation operationnelle business/documentation aux deux autres membres de l'equipe.

## 3. Presentation du projet

### Origine

Le concept initial etait une marketplace de fret digital inspiree d'acteurs comme Trella et CloudFret. Apres analyse de faisabilite, le projet a ete recentre sur un POC plus defendable : un copilote IA pour l'exploitation logistique.

### Produit vendu

Tariq.ai vend un logiciel SaaS qui aide a :

- comprendre une demande de transport non structuree,
- poser les bonnes questions au client,
- proposer des transporteurs compatibles,
- expliquer la recommandation,
- estimer cout et impact carbone,
- verifier une preuve de livraison.

### Maturite actuelle

| Element | Existe dans le POC | Reste a developper |
| --- | --- | --- |
| Analyse d'une demande brute | Oui | enrichir les cas terrain |
| Questions client automatiques | Oui | integration messagerie |
| Matching transporteur | Oui | donnees transporteurs reelles |
| Prix indicatif | Oui | modele calibre sur historique |
| Gain carbone indicatif | Oui | methode certifiable |
| Preuve de livraison textuelle | Oui | OCR image robuste |
| Backend et comptes utilisateurs | Non | phase post-soutenance |
| Paiement, GPS, application chauffeur | Non | hors scope POC |

## 4. Equipe

L'equipe combine technique, business et documentation reglementaire.

| Membre | Apport au projet | Contribution au succes |
| --- | --- | --- |
| Mohamed Lahlami | developpement logiciel, architecture, tests | transformer l'idee en POC utilisable et mesurable |
| Salma Jermoun | marche, business model, finance | rendre le dossier investisseur coherent et chiffre |
| Abir Zennir | conformite, operations, support de presentation | securiser le cadre juridique, CNDP et soutenance |

Competences a completer apres soutenance :

- expert transport routier marocain,
- commercial B2B terrain,
- conseiller juridique local,
- expert data/IA pour industrialisation.

## 5. Environnement du projet

### Analyse PESTEL

| Dimension | Facteur cle | Impact | Lecture pour Tariq.ai |
| --- | --- | --- | --- |
| Politique | strategie nationale de competitivite logistique et role de l'AMDL | Opportunite | contexte public favorable a la structuration logistique |
| Economique | pression sur les couts de transport et carburant | Opportunite | les chargeurs cherchent des gains mesurables |
| Sociale | usages WhatsApp/telephone tres presents dans les operations | Opportunite/menace | facilite l'adoption si le produit accepte les messages bruts |
| Technologique | diffusion rapide des outils IA | Opportunite | le copilote IA devient comprehensible pour les decideurs |
| Ecologique | besoin de reduire trajets a vide et emissions | Opportunite | argument carbone utile, a garder non reglementaire dans le POC |
| Legal | transport routier et donnees personnelles encadres | Menace | rester SaaS/aide a la decision en phase 1 |

### Environnement legal

Le projet doit eviter toute confusion entre :

- logiciel SaaS d'aide a la decision,
- commissionnaire de transport,
- transporteur routier,
- intermediaire de paiement.

La phase 1 se limite a un logiciel d'assistance. Si Tariq.ai prend ensuite un role operationnel engageant, un sous-dossier reglementaire transport devra verifier les autorisations, assurances et obligations sectorielles.

## 6. Marche et demande

### Marche cible

Tariq.ai cible d'abord les chargeurs B2B marocains qui ont des flux recurrents :

- agroalimentaire,
- distribution,
- industrie legere,
- cooperatives,
- plateformes regionales.

Corridor pilote : `Casablanca <-> Agadir`.

Justification du corridor :

- Casablanca concentre de nombreux besoins industriels et distribution,
- Agadir/Souss-Massa apporte des flux agroalimentaires,
- le trajet illustre bien la problematique des retours a vide,
- le nombre limite de villes facilite un POC robuste.

### Segmentation

| Segment | Besoin | Priorite |
| --- | --- | --- |
| PME agroalimentaires | expedition rapide, vehicule adapte, preuve de livraison | cible prioritaire |
| Grossistes/distributeurs | disponibilite et cout | cible secondaire |
| Petites flottes | remplissage des retours | partenaire offre |
| Grandes entreprises | integration SI et reporting | phase 2 |

### Persona principal

**Nadia, responsable operations d'une PME agroalimentaire a Agadir**

- Objectif : trouver vite un camion frigorifique fiable pour Casablanca.
- Probleme : informations dispersees entre WhatsApp, appels et documents papier.
- Critere d'achat : gain de temps, fiabilite, preuve de livraison, prix defendable.
- Frein : ne veut pas remplacer toute son organisation.
- Reponse Tariq.ai : assistant qui structure, propose, explique et garde l'humain en validation.

## 7. Analyse de la concurrence

### Concurrence directe et indirecte

| Acteur | Type | Forces | Faiblesses pour notre angle |
| --- | --- | --- | --- |
| CloudFret | plateforme de fret et optimisation retours | ancrage marocain, logique retour a vide | orientation marketplace plus large |
| Trella | marketplace MENA | reference regionale, reseau transporteurs | pas focalise sur POC local Maroc/Francais |
| commissionnaires traditionnels | concurrence indirecte | reseau terrain, confiance | processus peu digitalise |
| WhatsApp + Excel | substitut actuel | gratuit, deja adopte | non structure, peu tracable, peu mesurable |
| TMS industriels | logiciels avances | profondeur fonctionnelle | cout et complexite eleves pour PME |

### Cartographie concurrentielle

| Position | Faible IA/document | Forte IA/document |
| --- | --- | --- |
| Faible complexite d'adoption | WhatsApp + Excel | Tariq.ai POC |
| Forte complexite d'adoption | commissionnaire + outils internes | TMS avance / marketplace integree |

### Barriere a l'entree visee

- donnees terrain accumulees sur demandes et preuves de livraison,
- lexique metier Maroc/Francais,
- scoring explicable,
- confiance operationnelle avec chargeurs pilotes,
- workflow documente compatible CNDP.

## 8. Avantages concurrentiels

Tariq.ai ne gagne pas en promettant une marketplace complete des le depart. Le projet se differencie par :

- qualification IA de demandes brutes,
- questions client automatiques,
- workflow humain dans la boucle,
- preuve de livraison et reconciliation documentaire,
- demo IA hybride fiable avec fallback offline-first,
- positionnement SaaS B2B plus simple juridiquement en phase 1.

## 9. Produit et technologie

### Fonctionnalites POC

- parseur de demande brute,
- formulaire structure avec confiance par champ,
- copilote IA local,
- matching transporteur explicable,
- prix indicatif,
- gain carbone indicatif,
- parsing de preuve de livraison textuelle,
- reconciliation et alertes,
- message client genere,
- tests locaux.

### Technologies

- HTML/CSS/JavaScript modules,
- modules JS separes : intake, matching, document, copilote, evaluation,
- stockage local navigateur,
- serveur statique Python pour la demo.

### Cout du prototype

| Poste | Hypothese |
| --- | --- |
| Developpement POC et documentation | travail equipe academique |
| Hebergement demo | 0 a 200 MAD/mois selon solution |
| Nom de domaine et identite simple | 150 a 500 MAD/an |
| Outils video/slides | 0 a 300 MAD |
| Conseil juridique reel | non inclus dans POC |

## 10. Business model

### Offres

| Offre | Prix HT simule | Cible | Contenu |
| --- | --- | --- | --- |
| Starter | 1 500 MAD/mois | PME avec flux simples | qualification, matching demo, reporting simple |
| Pro | 3 500 MAD/mois | chargeur plus recurrent | workflows avances, documents, exports |
| Onboarding | 2 000 MAD/client | nouveau client | parametrage corridor, flotte, formation |
| Reporting premium | 700 MAD/mois | direction/finance | tableaux exportables et indicateurs |

### Justification du pricing

Le prix vise un gain client observable : si l'assistant economise quelques heures operations par mois, reduit des erreurs documentaires et ameliore l'exploitation des retours, un abonnement entre 1 500 et 3 500 MAD/mois reste defendable pour une PME B2B. Ce pricing doit etre valide par entretiens clients avant lancement reel.

## 11. Politique commerciale et communication

### Acquisition client

| Canal | Action | Cout simule |
| --- | --- | --- |
| prospection directe | 40 PME ciblees sur Casablanca/Agadir | temps equipe |
| demonstrations terrain | 10 demos chargeurs | transport + supports |
| LinkedIn / reseau ecole | posts, video demo, landing page | faible |
| partenariats | incubateurs, associations, transporteurs | faible a moyen |

CAC de simulation : `1 200 MAD` par client pilote payant, incluant temps commercial, supports et demonstration.

### Distribution

Distribution directe SaaS au demarrage. Pas de revendeur avant validation du produit.

## 12. Strategie

### Priorites 0-12 mois

1. Finaliser POC et soutenance.
2. Tester avec 3 a 5 chargeurs fictifs ou contacts terrain.
3. Ajouter backend leger et comptes utilisateurs.
4. Collecter donnees de demandes et preuves anonymisees.
5. Transformer les regles en modele hybride IA + regles.

### Objectifs a 3 ans

| Horizon | Objectif produit | Objectif business |
| --- | --- | --- |
| 12 mois | POC robuste + pilotes | 6 clients actifs fin annee |
| 24 mois | SaaS beta avec historique | 18 clients moyens |
| 36 mois | produit multi-corridors | 40 clients moyens |

## 13. Risques

| Risque | Probabilite | Impact | Reponse |
| --- | --- | --- | --- |
| adoption lente des PME | moyenne | eleve | commencer par demo simple et accompagnement humain |
| donnees prix insuffisantes | elevee | moyen | afficher prix indicatif et explicable, pas prediction ferme |
| derive reglementaire | moyenne | eleve | rester SaaS d'aide a la decision en phase 1 |
| concurrence marketplace | moyenne | moyen | se differencier par document, IA explicable et PME |
| qualite OCR/document | moyenne | moyen | texte OCR brut + verification humaine dans le POC |
| confusion IA = decision automatique | moyenne | eleve | human-in-the-loop et journal de decision |

## 14. Ecologie et impact responsable

Tariq.ai peut contribuer a :

- mieux exploiter les retours compatibles,
- limiter certains trajets a vide,
- produire des indicateurs CO2 de demonstration,
- reduire les impressions et pertes documentaires.

Limite importante : le POC ne delivre pas de certification carbone. Les chiffres CO2 sont des estimations pedagogiques et doivent etre formalises si le produit devient commercial.

## 15. Hypotheses financieres

### Hypotheses de revenus

| Hypothese | Annee 1 | Annee 2 | Annee 3 |
| --- | ---: | ---: | ---: |
| Clients moyens Starter | 4 | 10 | 20 |
| Clients moyens Pro | 2 | 8 | 20 |
| Nouveaux clients onboardes | 6 | 12 | 22 |
| Clients reporting premium moyens | 2 | 6 | 12 |
| Prix Starter mensuel | 1 500 | 1 500 | 1 500 |
| Prix Pro mensuel | 3 500 | 3 500 | 3 500 |
| Onboarding par client | 2 000 | 2 000 | 2 000 |
| Reporting premium mensuel | 700 | 700 | 700 |

### Chiffre d'affaires previsionnel HT

| Ligne | Annee 1 | Annee 2 | Annee 3 |
| --- | ---: | ---: | ---: |
| Abonnements Starter | 72 000 | 180 000 | 360 000 |
| Abonnements Pro | 84 000 | 336 000 | 840 000 |
| Onboarding | 12 000 | 24 000 | 44 000 |
| Reporting premium | 16 800 | 50 400 | 100 800 |
| Total CA HT | 184 800 | 590 400 | 1 344 800 |

### Unit economics

Hypotheses de simulation pour un client moyen :

| Indicateur | Hypothese | Commentaire |
| --- | ---: | --- |
| ARPA mensuel moyen | 2 400 MAD | mix Starter, Pro et reporting |
| Marge brute SaaS | 78 % | couts variables faibles apres mise en place |
| Marge brute mensuelle par client | 1 872 MAD | `2 400 x 78 %` |
| CAC pilote | 1 200 MAD | prospection directe et demonstration |
| Churn mensuel cible | 2 % | hypothese prudente pour B2B niche |
| Duree de vie client estimee | 24 mois | hypothese inferieure au calcul pur `1 / churn` |
| LTV brute | 44 928 MAD | `1 872 x 24` |
| Ratio LTV/CAC | 37,4x | favorable mais a valider terrain |

Lecture critique : le ratio est eleve car le CAC simule reste faible en phase pilote. En situation commerciale reelle, le CAC augmentera probablement avec la prospection payante, les deplacements et le temps de vente. Le dossier final devra donc presenter ce tableau comme hypothese de travail, pas comme performance observee.

### Point mort simplifie

Charges fixes mensuelles cibles en phase beta : `45 000 MAD`.

Marge brute mensuelle par client moyen : `1 872 MAD`.

Nombre de clients moyens necessaires au point mort :

```text
45 000 / 1 872 = 24,0 clients moyens
```

Le point mort operationnel est donc estime autour de `24 clients actifs moyens`, hors investissement initial.

## 16. Compte de resultat previsionnel

Presentation simplifiee en MAD HT.

| Poste | Annee 1 | Annee 2 | Annee 3 |
| --- | ---: | ---: | ---: |
| Chiffre d'affaires | 184 800 | 590 400 | 1 344 800 |
| Hebergement et outils | 12 000 | 30 000 | 60 000 |
| Marketing et prospection | 30 000 | 80 000 | 150 000 |
| Frais juridiques/comptables | 18 000 | 28 000 | 45 000 |
| Salaires/indemnites equipe | 180 000 | 360 000 | 600 000 |
| Support et deplacements | 20 000 | 45 000 | 90 000 |
| Amortissements materiel | 8 000 | 15 000 | 25 000 |
| Total charges | 268 000 | 558 000 | 970 000 |
| Resultat avant impot | -83 200 | 32 400 | 374 800 |

Lecture : la premiere annee finance l'apprentissage et les pilotes. La rentabilite apparait seulement si le nombre de clients payants augmente en annee 2.

### Scenarios de sensibilite

| Scenario | Hypothese cle | Effet |
| --- | --- | --- |
| prudent | 12 clients moyens en annee 2, ARPA 2 000 MAD | rentabilite retardee, besoin de tresorerie plus eleve |
| central | 18 clients moyens en annee 2, ARPA 2 733 MAD | resultat legerement positif en annee 2 |
| ambitieux | 28 clients moyens en annee 2, ARPA 3 000 MAD | rentabilite plus rapide, support client plus lourd |

Variables les plus sensibles :

- vitesse d'acquisition des chargeurs,
- conversion des pilotes gratuits en clients payants,
- cout commercial reel,
- maintien du churn sous 2 a 3 % par mois,
- cout d'industrialisation IA/OCR.

## 17. Plan de financement initial

| Besoin initial | Montant MAD |
| --- | ---: |
| Constitution, domiciliation, premiers frais | 20 000 |
| Materiel et logiciels | 25 000 |
| Design, site, video, supports commerciaux | 15 000 |
| Prospection et deplacements pilotes | 30 000 |
| Tresorerie de securite 6 mois | 120 000 |
| Total besoins | 210 000 |

| Ressource | Montant MAD |
| --- | ---: |
| Apports associes | 30 000 |
| Aide/concours/incubateur vise | 60 000 |
| Investissement seed demande | 120 000 |
| Total ressources | 210 000 |

## 18. Budget de tresorerie previsionnel

Hypothese : encaissement client a 30 jours, depenses courantes payees le mois courant.

| Tresorerie | Trimestre 1 | Trimestre 2 | Trimestre 3 | Trimestre 4 |
| --- | ---: | ---: | ---: | ---: |
| Encaissements | 0 | 32 000 | 58 000 | 94 800 |
| Decaissements | 72 000 | 68 000 | 64 000 | 64 000 |
| Flux net | -72 000 | -36 000 | -6 000 | 30 800 |
| Tresorerie cumulee avec financement initial | 138 000 | 102 000 | 96 000 | 126 800 |

Le BFR reste a surveiller : un retard de paiement de plusieurs clients peut absorber rapidement la tresorerie de securite.

## 19. TVA et BFR

La simulation reste HT dans le compte de resultat. Pour le plan de tresorerie final, il faudra ajouter :

- TVA collectee sur abonnements,
- TVA deductible sur achats/outils,
- delai de paiement clients,
- delai de paiement fournisseurs,
- besoin en fonds de roulement mensuel.

## 20. Annexes a produire

- CV courts des membres de l'equipe,
- captures du POC,
- script de video,
- tableau financier detaille,
- cartographie concurrence,
- matrice risques,
- sources et justificatifs,
- eventuels retours utilisateurs.

## 21. Conclusion

Tariq.ai est credible si le projet reste focalise : un copilote IA de qualification et controle documentaire pour le fret routier, pas une marketplace totale des la premiere version. L'investissement demande sert a transformer un POC academique en beta testable avec des chargeurs pilotes, a collecter des donnees reelles et a industrialiser progressivement l'IA.

## 22. Sources

- Voir `docs/SOURCES.md`.
