# alhelali.net

Saud Alhelali's personal website: one minimal page in English and Arabic, light and dark.

The name reacts to a moving light. It follows the cursor or a finger, and drifts by itself on touch screens. Clicking the name changes the site's colour.

## Structure

- `index.html`: all page text, in both languages (`.en` / `.ar`)
- `assets/site.css`: styles
- `src/`: strict TypeScript, compiled to `assets/js/`
- `src/name.widget.ts`: the animated name

## Development

```bash
npm install
npm start
```

This serves the site at http://localhost:4173. GitHub Pages serves the repository as it is, so run `npm run build` and commit `assets/js/` after changing anything in `src/`.
