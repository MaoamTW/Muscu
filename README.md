# Forge, suivi de musculation (PWA)

Aucun compte, aucun serveur : toutes les données vivent dans IndexedDB, sur
l'appareil. Direction artistique noir, anthracite et beige doré, photo de salle : voir `DESIGN.md`.

## Lancer le projet en local

Comme toute PWA, elle doit être servie en HTTP (pas en `file://`) pour que
les modules JS et le Service Worker fonctionnent. Depuis ce dossier :

```bash
python3 -m http.server 8080
```

Puis ouvrir `http://localhost:8080` sur ton téléphone (même réseau Wi-Fi)
ou dans Safari sur ton Mac. Sur iPhone : bouton **Partager → Sur l'écran
d'accueil** pour l'installer comme une vraie app.

Pour l'utiliser en dehors du réseau local (et donc sur ton iPhone comme sur
celui de ta copine, chacun avec sa propre installation), le plus simple est
de la déployer sur **GitHub Pages** (comme MT Lavage Auto) — aucun backend
n'est nécessaire, ce sont uniquement des fichiers statiques.

## Structure du projet

```
/Muscu
├── index.html              → coquille de l'app (SPA), un seul fichier HTML
├── manifest.json            → configuration PWA (icônes, nom, thème)
├── service-worker.js        → mise en cache pour le mode hors ligne
│
├── /css
│   ├── tokens.css            → palette, typographie, espacements (design system)
│   ├── base.css               → reset + structure générale
│   ├── icons.css               → icônes (SVG en mask CSS, sans dépendance externe)
│   ├── components.css           → en-tête, onglets, boutons, listes, formulaires
│   └── pages.css                 → styles propres à certaines pages
│
├── /js
│   ├── app.js                → point d'entrée : routes, header, tabbar, service worker
│   ├── router.js              → routeur SPA basé sur le hash (#/page)
│   ├── db.js                   → couche IndexedDB (CRUD générique + export/import)
│   ├── units.js                → conversions kg/lb, borne basse reps et échappement HTML
│   ├── state.js                 → cache mémoire du profil utilisateur
│   ├── seed.js                   → charge les exercices par défaut au 1er lancement
│   │
│   ├── /components
│   │   ├── ui.js               → sous-onglets de Progrès, états vides, pluriels
│   │   ├── drawing.js          → dessins d'exercices, étapes et lecture
│   │   ├── bodyFigure.js       → corps et zones musculaires interactives
│   │   ├── toast.js             → notifications discrètes
│   │   ├── sound.js               → bip sonore de fin de repos (Web Audio API)
│   │   ├── restTimer.js            → chrono de repos (basé sur l'heure de fin)
│   │   ├── wakeLock.js             → garde l'écran allumé pendant la séance
│   │   └── barChart.js           → mini graphique en barres SVG (statistiques)
│   │
│   ├── /data
│   │   ├── drawings.js         → métadonnées des planches d'exercices
│   │   ├── exerciseTips.js     → consignes des exercices sans conseil de zone
│   │   ├── objectives.js       → liste des 16 objectifs proposés à l'onboarding
│   │   ├── programTemplates.js → règles "objectif -> programme" (16 programmes complets)
│   │   ├── equipment.js         → équipement par exercice + alternatives (substitution)
│   │   ├── bodyZones.js         → contours des muscles sur les corps
│   │   ├── bodyExercises.js     → exercices par muscle, avec et sans matériel
│   │   └── exerciseWeightRatios.js → estimation de charge de départ (poids corporel × objectif)
│   │
│   ├── /engine
│   │   ├── activeSession.js    → brouillon de séance en localStorage
│   │   ├── programGenerator.js   → ✅ génère/sauvegarde le programme selon l'objectif
│   │   ├── progressionEngine.js  → ✅ analyse les séances et suggère la charge suivante
│   │   ├── statsEngine.js         → ✅ calcule toutes les statistiques à la volée
│   │   ├── substitutionEngine.js   → ✅ choisit un exercice de remplacement
│   │   ├── durationAdapter.js       → ✅ adapte une séance à la durée choisie
│   │   ├── nextDay.js              → choisit la prochaine séance de la rotation
│   │   └── warmupGenerator.js        → ✅ génère l'échauffement (~15 min) adapté
│   │
│   └── /pages                  → une page = une fonction render(container)
│       ├── home.js (Aujourd'hui), session.js + sessionActive.js (séance), warmup.js
│       ├── body.js (onglet Corps), program.js, exercises.js
│       ├── stats.js, history.js (calendrier + liste), historyDetail.js, records.js
│       └── profile.js, onboarding.js (création du programme : prénom, poids, objectif)
│
├── /data
│   ├── exercices-predefinis.json   → ~28 exercices de base, par groupe musculaire
│   └── regles-programmes.json       → obsolète, conservé pour mémoire (voir programTemplates.js)
│
├── /images                    → photo de la salle, disque et corps en WebP
│
└── /icons                     → icônes PWA / iOS (logo Forge original, ne pas remplacer)
```

## Organisation de l'app

- **Aujourd'hui** : la prochaine séance à lancer en un appui, la semaine, l'échauffement.
- **Programme** : ce qui est prévu, l'objectif, la bibliothèque d'exercices.
- **Corps** : choisir homme ou femme, tourner le personnage, toucher un muscle, choisir un mode puis lancer la séance. Les dessins sont gardés dans un cache hors ligne séparé.
- **Progrès** : résumé, séances (calendrier et liste), records.
- **Profil** : prénom, poids, unité, sauvegarde (export/import), effacement.
- **Séance** : plein écran, une série à la fois ; sauvegardée en continu, reprise possible.

## Mettre en ligne une nouvelle version

1. Incrémenter `CACHE_NAME` dans `service-worker.js` (sinon les téléphones
   gardent l'ancienne version) et y ajouter tout nouveau fichier.
2. Publier à la **même adresse** : les données sont liées à l'adresse du site.
3. Ne pas changer `DB_NAME` / `DB_VERSION` sans migration.
