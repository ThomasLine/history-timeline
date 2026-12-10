# 0011: Hosting on GitHub Pages

Date: 2026-12-10 · Status: accepted · Milestone: M10

## Decision

- The app is published at https://thomasline.github.io/history-timeline/ from the public
  repository `ThomasLine/history-timeline`. No licence: others can read the code but
  not reuse it.
- A GitHub Actions workflow (`.github/workflows/deploy.yml`) runs on every push to `main`:
  `npm ci`, tests, lint, Prettier check, build, then deploy. If any check fails, nothing
  is published. It can also be started by hand from the Actions tab.
- Vite builds with `base: './'`, so asset paths are relative and work in the
  `/history-timeline/` sub-folder whatever the repository is called.
- Commits use GitHub's private noreply address
  (`…+ThomasLine@users.noreply.github.com`), set per repository. The history was
  rewritten to it before the first push, and "Block command line pushes that expose my
  email" is on in the GitHub account.

## Why

- The app is static files (decision 0010 keeps all state in the URL hash), so it needs
  no server. Pages is free for public repositories and deploys from the same place the
  code lives.
- Deploying from Actions rather than a `gh-pages` branch keeps built files out of git,
  and puts the tests in front of every release.
- Relative paths instead of `base: '/history-timeline/'`: one less thing to change if
  the repository is renamed, and `npm run preview` still works.

## Consequences

- Everything in the repository, including its history, is public.
- `npm run preview` serves at the root; `.claude/launch.json` has a `pages-preview` entry
  that serves the build under `/history-timeline/` the way Pages does.
- Lessons from the first push: Git Credential Manager's browser sign-in failed with a
  GitHub error page in one browser and worked in Chrome. If it fails again, try another
  browser before anything else.
- Pages lets browsers cache `index.html` for up to 10 minutes, so right after a deploy
  a visitor may still get the old version. The JavaScript and CSS file names change with
  every build, so a page is never a mix of old and new.
- Checking the live site on a phone-sized window found an old bug: resizing kept the
  zoom in pixels, so the view jumped to other years. Fixed by refitting the years on
  screen to the new width.
