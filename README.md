# SkillSwap

A responsive peer skill-exchange app built with React and Vite. Browse skills, book learning sessions, offer to teach, manage demo credits, and message community members.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Build

```sh
npm run build
```

## Deploy

The repository deploys automatically to GitHub Pages whenever a change is pushed to `main`. GitHub Actions installs the locked dependencies, builds the app, and publishes the generated `dist` folder.

Live site: <https://abhi142906.github.io/SkillEx/>

Demo data and messages are stored in the browser. The app does not include hosted accounts or a realtime messaging backend.
