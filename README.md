# CHSH Quantum Advantage Dashboard

A small React dashboard for exploring where a Bell-pair CHSH experiment shows quantum violation.

The app lets you sweep Alice's measurement angle, inspect the CHSH score

`S = ⟨ZZ⟩ - ⟨ZX⟩ + ⟨XZ⟩ + ⟨XX⟩`

and see where the classical limit `|S| <= 2` is exceeded.

## What this shows

- The CHSH score as Alice's rotation angle changes from `0°` to `360°`
- The angle windows where quantum advantage appears
- The maximum violation, reaching `2√2 ≈ 2.828`
- A detail view for any selected angle with:
  - observable-by-observable arithmetic
  - a simple circuit diagram
  - Bloch-sphere style views for Alice and Bob
- A first-page chart filter for switching between:
  - the full CHSH score
  - all four correlators
  - `⟨ZZ⟩`, `⟨ZX⟩`, `⟨XZ⟩`, or `⟨XX⟩` individually

## Key result in this dataset

- Classical threshold: `|S| = 2`
- Peak violation: `|S| = 2.828427`
- Peak angles: `135°` and `315°`
- Advantage windows:
  - `90.5°` to `179.5°`
  - `270.5°` to `359.5°`

## Tech stack

- React 18
- Vite
- Static CHSH sample data bundled with the app

The frontend does not require Qiskit at runtime. The data used by the dashboard is already included in the repository.

## Run locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

Open the localhost URL printed by Vite in your terminal.

## Project structure

```text
chsh-dashboard/
├── public/
│   └── chsh-data.json
├── src/
│   ├── App.jsx
│   ├── chsh-data.json
│   ├── chshData.js
│   ├── main.jsx
│   └── styles.css
├── standalone.html
├── index.html
├── package.json
└── vite.config.js
```

## Notes

- `standalone.html` is a lightweight backup view that can be opened directly as a file.
- The main experience is the React app served through Vite.
- Clicking the main chart opens a dedicated detail page for the nearest sampled angle.
