# Dessins animés des exercices

Le personnage est un corps 3D (Human Base Meshes de Blender, CC0) posé par calcul puis dessiné au trait noir.
- `liste.py`, `liste2.py` : départ, arrivée et matériel de chaque exercice.
- `moteur.py` : squelette, matériel, trait. `rendu.py` : `apercu` (planche de contrôle) ou `tout` (toutes les images).
- `webp.mjs` : allège les images. `donnees.py` : écrit `js/data/drawings.js`.

À lancer dans un dossier de travail à part (les chemins vers le modèle 3D sont dans `moteur.py`) :
`Blender -b -P rendu.py -- tout 0 1 560`, puis `node webp.mjs`, puis `python3 donnees.py`.
Après un changement de dessin, passer `forge-dessins-v1` à `v2` dans `service-worker.js`, sinon les téléphones gardent l'ancien.
