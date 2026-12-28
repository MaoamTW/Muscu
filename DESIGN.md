# Forge — direction artistique

**Idée :** une salle de sport haut de gamme au crépuscule, face aux montagnes (maquette validée par Mao le 2026-12-28).

Chaque couleur a UN rôle, partout dans l'app. C'est ce qui évite de se perdre :
- **Noir et anthracite** (`--ink-*`, `--panel`) : le fond et les cartes, bord discret (`--edge`).
- **Beige doré** (`--wood`) : ce sur quoi on appuie, l'onglet actif, et le contour de ce qu'il y a à faire MAINTENANT.
- **Vert feuille** (`--leaf`) : ce qui est fait.
- **Rouge** (`--danger`) : raté ou destructif, rien d'autre.
Aucun néon, aucun style futuriste.

**Accueil :** la photo est un calque (`.scene`) qui continue derrière la carte du jour, puis se perd dans le noir :
voile de lecture, dégradé noir progressif, brume sombre. La hauteur de la carte (`--card-top`) règle aussi la taille de la photo,
pour que le banc arrive toujours juste au-dessus. La cloche n'affiche que de vrais rappels.

**Création du programme** (`js/pages/onboarding.js`, maquette de Mao du 2026-12-28) : photo à part (`images/objectif.webp`, rack, haltères,
banc, jamais la montagne ni la plante de l'accueil), prénom puis poids, cartes pictogramme + texte. Les zones du corps sont de vraies
anatomies (`images/zones/`), muscles travaillés en beige doré. Sous 360 px de large, le visuel passe au-dessus du texte.

**Code couleur des muscles** (`js/data/families.js`) : bleu = poitrine et épaules, turquoise = dos, jaune = bras,
rose = abdos, violet = jambes et fessiers, orange = cardio, mobilité et échauffement. Même couleur partout, toujours
avec le nom écrit. Un bloc (`.block`) regroupe ce qui va ensemble ; barre colorée en haut = une seule famille.

**Navigation :** 5 onglets. Aujourd'hui (démarrer), Programme (ce qui est prévu), Corps (choisir un muscle), Progrès (ce qui est fait), Profil (réglages, sauvegardes).
La séance est un plein écran sans onglets. Si on la quitte, une barre « Séance en cours » reste au-dessus des onglets.
Toute page secondaire a un bouton retour en haut à gauche avec le nom de la page parente.

**Règles de texte :** phrases courtes, tutoiement, minuscules normales. Pas d'emoji, pas de petites capitales, pas de point médian,
pas de surtitre au-dessus des titres, pas de carte dans une carte. Listes = lignes séparées par un filet.

**Images** (`images/`) : `salle.webp` (décor de toute l'app) et `disque.webp` (carte du jour), tirés de la maquette de Mao.
Montagne, fenêtre et plante viennent de la maquette et ne se modifient pas ; textes effacés et matériel refait par retouche IA.
`accueil`, `portrait`, `feuilles` : ancien décor Blender, plus utilisé, gardé en réserve.
`images/corps/` : homme et femme, face et dos (800 × 1400), rendus avec `outils/corps-blender.py` à partir des
« Human Base Meshes » de Blender (licence CC0, auteur Dan Ulrich). Zones à toucher : `js/data/bodyZones.js`.

**Corps :** le choix Homme/Femme précède toujours la carte. La carte tient dans la hauteur visible, se tourne par bouton ou glissement, puis les familles musculaires restent accessibles dessous. Après un muscle, deux cartes présentent le mode et le dessin du premier exercice.

**Dessins :** `js/data/drawings.js` décrit les planches locales. Le dialogue papier montre l'animation, trois étapes et une consigne. Les planches sont téléchargées en arrière-plan dans `forge-dessins-v1`, cache durable distinct de l'app.

**Logo :** le logo Forge original (`icons/`) est conservé tel quel, décision de Mao. Ne pas le remplacer.
