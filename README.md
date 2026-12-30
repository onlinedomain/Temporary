# Temporary

Deux sites statiques dans un même dépôt, publiés ensemble :

- `muscles/` : **Les 208 muscles du corps**, des quiz d’anatomie en 3D.
- à la racine : **Coach d’échecs**, décrit plus bas.

## Les 208 muscles du corps

Un muscle s’allume en rouge sur un corps en 3D que l’on peut tourner, et il faut le nommer.

- Douze quiz par région : visage, yeux et gorge, cou, buste, dos, épaule et bras, avant-bras, main, hanche, cuisse, jambe, pied.
- Un quiz général : 20 ou 50 muscles au hasard, ou les 208. Il se reprend là où on l’a quitté.
- Deux façons de répondre : choisir parmi quatre noms ou écrire le nom (petites fautes, anciens noms et latin acceptés).
- Un tableau de bord : quiz à gauche, corps au centre, statistiques à droite (réussite, série, 7 derniers jours, régions). Tout reste dans le navigateur.
- Un mode « Apprendre » par région, avec le nom latin et le rôle de chaque muscle.

Le corps compte plus de 600 muscles. La liste en retient 208 : une paire gauche et droite compte pour un seul, et certains petits muscles répétés sont regroupés. Elle se modifie dans `src/muscles/data.ts`. `scripts/build-muscles-model.mjs` refabrique le modèle 3D et les angles de vue.

L’application s’installe sur téléphone (PWA) et marche hors ligne. À chaque ouverture, `muscles/sw.js` vérifie la version publiée avant d’afficher la page.

Le dossier `muscles/` contient la page déjà compilée, qui s’affiche telle quelle sur GitHub Pages. Le code est dans `src/muscles/` : `npm run dev:muscles` pour le modifier, puis `npm run build:muscles` et un commit pour mettre la page à jour.

## Coach d’échecs

Application web installable (PWA) pour apprendre les échecs avec un coach virtuel. Gratuite, sans compte, et utilisable hors ligne après la première visite.

- **Apprendre** : des leçons interactives sur les pièces, les règles, les mats, la tactique et l’ouverture.
- **Jouer** : cinq niveaux d’adversaire, un commentaire sur chaque coup, des indices en deux temps et la reprise de coup.

Stockfish tourne dans le navigateur et calcule. `src/coach.ts` transforme ses calculs en explications.

### Développement

```bash
npm install
npm run dev     # serveur local
npm test        # tests
npm run build   # version de production dans dist/
```

Chaque envoi sur `main` publie le site avec GitHub Pages (Settings → Pages → Source : GitHub Actions).

## Licences

Code : GPL-3.0, comme [Stockfish.js](https://github.com/nmrugg/stockfish.js).

Modèle 3D (`muscles/anatomy.glb`) : CC BY-SA 4.0, voir `muscles/LICENSE.md`.
