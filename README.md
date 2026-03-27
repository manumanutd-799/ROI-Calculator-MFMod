# Mainframe Modernization ROI Calculator

**TEKsystems Global Services LLC** — Accelerated Intelligent Modernization

An interactive web app that helps IT leaders estimate mainframe modernization ROI. Built with React + Vite, deployed on Vercel.

## Local Development

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`

## Configuration

Edit the `CONFIG` object at the top of `src/App.jsx`:

```js
const CONFIG = {
  contactEmail: "your-email@teksystems.com",
  companyName: "TEKsystems Global Services LLC",
  tagline: "Accelerated Intelligent Modernization",
};
```

## Deploy Changes

Just push to `main` — Vercel auto-deploys:

```bash
git add .
git commit -m "your change description"
git push
```

Vercel will build and deploy within ~30 seconds.
