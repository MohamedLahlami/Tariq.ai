# 3.1 - Fine-tuning NER pour logistique marocaine

Objectif : ameliorer l'extraction d'entites sur des messages en Darija, francais logistique marocain et arabe.

## Piste technique

- Modeles possibles : CamemBERT, AraBERT, DarijaBERT.
- Labels : `VILLE_DEPART`, `VILLE_ARRIVEE`, `DATE_CHARGEMENT`, `TONNAGE`, `TYPE_VEHICULE`, `URGENCE`, `CONTACT`.
- Donnees : 500 a 1000 exemples synthetiques.
- Entrainement : Hugging Face Trainer.
- Export possible : ONNX.

## Metrique cible

F1 superieur ou egal a 0.85 sur les champs critiques.

