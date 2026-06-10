# 3.3 - OCR structure pour preuve de livraison

Objectif : aller au-dela d'un OCR texte simple pour comprendre la structure des documents POD.

## Piste technique

- Modele : LayoutLMv3.
- Zones visees : signature, date, destinataire, quantite recue.
- Sortie : dictionnaire `{ champ, valeur_extraite, confiance }`.

## Interet

Cette piste montre une approche document understanding pour les bons de livraison, lettres de voiture ou CMR.

