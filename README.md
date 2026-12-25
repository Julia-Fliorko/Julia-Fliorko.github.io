# portfolio-website

Plain HTML, CSS and JavaScript, hosted on GitHub Pages. Open `index.html` to preview it.

## Links to send out

| Role | Link ending |
| --- | --- |
| Data Scientist | `?role=data-scientist` |
| Data Analyst | `?role=data-analyst` |
| BI / Tableau Analyst | `?role=bi-analyst` |
| Data Engineer | `?role=data-engineer` |

Any mix of skills works too, for example `?skills=python,sql`.

## Where things are

- `data/projects.js`: project cards, skill chips and role presets. Edit this to add a project.
- `assets/js/charts.js`: the small glowing chart for each project.
- `src/hero.js`: the 3D hero. After changing it, rebuild `assets/js/hero.js`:

```
npm install --no-save three@0.188.0 esbuild
npx esbuild src/hero.js --bundle --minify --format=iife --target=es2022 --outfile=assets/js/hero.js
```
