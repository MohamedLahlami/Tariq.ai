# 3.4 - Recherche semantique de demandes similaires

Objectif : retrouver des operations passees similaires a une nouvelle demande.

## Piste technique

- Encoder : `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`.
- Index : FAISS local.
- Resultat : top 5 des demandes similaires.

## Usage metier

Reutiliser des transporteurs deja valides sur des corridors proches ou identiques.

