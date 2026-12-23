# Coach d’échecs

Application web installable (PWA) pour apprendre les échecs avec un coach virtuel. Gratuite, sans compte, et utilisable hors ligne après la première visite.

- **Apprendre** : des leçons interactives sur les pièces, les règles, les mats, la tactique et l’ouverture.
- **Jouer** : cinq niveaux d’adversaire, un commentaire sur chaque coup, des indices en deux temps et la reprise de coup.

Stockfish tourne dans le navigateur et calcule. `src/coach.ts` transforme ses calculs en explications.

## Développement

```bash
npm install
npm run dev     # serveur local
npm test        # tests
npm run build   # version de production dans dist/
```

Chaque envoi sur `main` publie le site avec GitHub Pages (Settings → Pages → Source : GitHub Actions).

## Licence

GPL-3.0, comme [Stockfish.js](https://github.com/nmrugg/stockfish.js).
