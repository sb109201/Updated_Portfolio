# Shreya Bhattacharya — Portfolio

Personal portfolio of a backend engineer: experience, engineering case studies, projects, notes, skills and contact.

Live: https://sb109201.github.io/Updated_Portfolio/

## Structure

- `index.html` — the whole site: semantic sections, SEO, Open Graph and JSON-LD metadata
- `styles.css` — design system (light theme by default, dark theme via `data-theme="dark"`)
- `script.js` — theme toggle, mobile menu, active nav link, reveal-on-scroll (progressive enhancement)
- `profile.jpg` — portrait (520×520)
- `robots.txt`, `sitemap.xml` — search engine hints

No build step and no dependencies are needed to run the site.

## Run locally

```sh
python3 -m http.server 8765
# open http://localhost:8765
```

## Deploy

GitHub Pages serves the repository root of `main`. Push to `main` and the site updates within a minute or two.
