# ASI Marine — Website

Static multi-page website for ASI Marine (underwater inspections, surveys, diving, ROV and repairs).

## Pages
| File | Page |
|---|---|
| `index.html` | Home |
| `services.html` | Services |
| `industries.html` | Industries |
| `about.html` | About |
| `contact.html` | Contact |

## Structure
```
assets/
  css/site.css      shared styles (Montserrat, brand tokens)
  js/site.js        shared scripts (multibeam hero scan, reveals, rotator, counters)
  img/              photos and ASI Marine logo
  clients/          client logos
```

## Run locally
No build step. Serve the folder with any static server:

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765

## Deploy
Works as-is on GitHub Pages, Netlify or Vercel: point the host at the repository root.
For GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.

## Brand
- Royal navy `#263B80` · Slate navy `#394C84` · Teal `#00BBC7`
- Typeface: Montserrat (Google Fonts)
