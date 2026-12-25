# portfolio-website

Plain HTML, CSS and JavaScript, hosted on GitHub Pages. Open `index.html` to preview it.

## Links to send out

| Role | Link ending |
| --- | --- |
| Data Scientist | `?role=data-scientist` |
| Data Analyst | `?role=data-analyst` |
| BI / Tableau Analyst | `?role=bi-analyst` |
| Data Engineer | `?role=data-engineer` |

Any mix of skills works too, for example `?skills=python,sql`. Add `&view=gallery` to open the gallery.

Add `&for=company-name` to see in Analytics that a visit came from that link, for example
`?role=data-analyst&for=acme`. Use company names, never people's names or emails: Google Analytics forbids personal data.

## Where things are

- `data/projects.js`: project cards, skill chips and role presets. Edit this to add a project.
- `assets/images/posters/`: the poster on each card. They are drawn in `src/posters.html`.
- `assets/js/charts.js`: the small glowing charts in the hero.
- `assets/js/analytics.js`: visitor statistics.
- `src/hero.js`: the 3D hero. After changing it, rebuild `assets/js/hero.js`:

```
npm install --no-save three@0.188.0 esbuild
npx esbuild src/hero.js --bundle --minify --format=iife --target=es2022 --outfile=assets/js/hero.js
```

## Visitor statistics (Google Analytics)

Location, device, source and visit times are collected by Analytics itself. The site adds these events:

| Event | When | `content_id` says |
| --- | --- | --- |
| `project_open` | a project is opened | which project |
| `poster_view` | a poster is reached in the gallery | which project |
| `contact_click` | email, LinkedIn, GitHub or Tableau is clicked | which one |
| `filter_click` | a skill chip is clicked | which skill |
| `view_change` | cards or gallery is chosen | which view |
| `site_click` | any other link or button is clicked | its label |
| `hero_descent` | the 3D surface is clicked | |
| `role_link_open` | a role link is opened | which role |
| `scroll_depth` | 25, 50 and 75% of a page is reached (`percent`) | which page |
| `section_time` | time each section was on screen (`seconds`) | page and section |
| `page_time` | time the page was in front (`seconds`) | which page |

One-time setup, so the details show in reports: in Analytics open Admin > Data display > Custom definitions.
Create event-scoped custom dimensions for `content_id`, `sent_to` and `link_role`, and a custom metric for `seconds`.
