# 🐣 Commitchi

A Tamagotchi-style creature that lives in your GitHub profile README. It grows
and evolves as long as you keep a daily contribution streak going. Miss a few
days and it gets pensive, then sad. Disappear for a week and it falls asleep.
Stay away for two weeks and it runs away — a fresh commit calls it back.

## Install

1. **Create your profile repository**: make a public repo named exactly
   `<username>/<username>` and add a `README.md` to it (GitHub shows it on your
   profile). Make sure **"Private contributions"** is enabled in your profile
   settings so private work counts.
2. **Add the workflow**: create `.github/workflows/commitchi.yml` with:

   ```yaml
   name: Commitchi
   on:
     schedule:
       - cron: "23 6 * * *"
     workflow_dispatch:

   permissions:
     contents: write

   jobs:
     update:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: <owner>/commitchi@v1
           with:
             token: ${{ secrets.GITHUB_TOKEN }}
   ```

3. **Run it**: run the workflow once manually (Actions tab → Commitchi → Run
   workflow). The creature hatches in your README and updates itself every
   morning at 06:23 UTC.

## Notes

- **What counts**: a "green day" — any contribution (commit, PR, issue, review)
  — feeds the creature. Private-repo contributions only appear if you enabled
  "Private contributions" in your profile settings.
- **Diary commits**: the workflow commits to your profile repo almost daily
  (the status line changes with your streak). This is intentional: it keeps
  the repository active so GitHub never auto-disables the scheduled workflow.
- **If GitHub disables the workflow** (it can happen on repos with no activity
  for ~60 days), re-enable it from the Actions tab — the creature resumes.
- **Lost state**: `commitchi-state.json` holds your record and age. If you
  delete it, the creature is reborn from the egg: your streak is recalculated
  from the contribution graph, but past records are gone.
- **The fled reset**: when the creature runs away, its evolution restarts.
  Removing the markers `<!-- commitchi:start -->` / `<!-- commitchi:end -->`
  from your README lets you place the creature wherever you like.

## The gallery

All stages × moods, rendered by the same engine the Action uses:

| | Happy | Pensive | Sad | Sleeping |
|---|---|---|---|---|
| Egg | ![egg happy](docs/sprites/egg-happy.svg) | ![egg pensive](docs/sprites/egg-pensive.svg) | ![egg sad](docs/sprites/egg-sad.svg) | ![egg sleeping](docs/sprites/egg-sleeping.svg) |
| Baby | ![baby happy](docs/sprites/baby-happy.svg) | ![baby pensive](docs/sprites/baby-pensive.svg) | ![baby sad](docs/sprites/baby-sad.svg) | ![baby sleeping](docs/sprites/baby-sleeping.svg) |
| Young | ![young happy](docs/sprites/young-happy.svg) | ![young pensive](docs/sprites/young-pensive.svg) | ![young sad](docs/sprites/young-sad.svg) | ![young sleeping](docs/sprites/young-sleeping.svg) |
| Adult | ![adult happy](docs/sprites/adult-happy.svg) | ![adult pensive](docs/sprites/adult-pensive.svg) | ![adult sad](docs/sprites/adult-sad.svg) | ![adult sleeping](docs/sprites/adult-sleeping.svg) |
| Sage | ![sage happy](docs/sprites/sage-happy.svg) | ![sage pensive](docs/sprites/sage-pensive.svg) | ![sage sad](docs/sprites/sage-sad.svg) | ![sage sleeping](docs/sprites/sage-sleeping.svg) |

Fled: ![fled](docs/sprites/fled.svg)

## Configuration

Optional `commitchi.yml` in your profile repo (see
[commitchi.yml.example](commitchi.yml.example)): stage and mood thresholds,
enable/disable the runaway state, microstoria fields, sprite palette override,
status-line template and block position.

## Development

```bash
npm install
npm test        # vitest
npm run build   # esbuild → dist/index.js (committed, the Action runs it)
npm run gallery # regenerate docs/sprites/*.svg
```
