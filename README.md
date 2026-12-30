# My Daily Routine (MDR)

**Plan tomorrow. Tick off today. Look back at every day.**

A private daily routine app for your phone. It installs to the home screen like a real app, works without internet, and keeps all your data on your own phone.

Built by **Poonam Mallik**.

<p>
  <img src="MDR/screenshots/03-today-planned.png" width="200" alt="Today screen with planned tasks" />
  <img src="MDR/screenshots/04-today-partial.png" width="200" alt="Today screen while ticking off tasks" />
  <img src="MDR/screenshots/05-tomorrow-planned.png" width="200" alt="Tomorrow planned in advance" />
  <img src="MDR/screenshots/06-lock.png" width="200" alt="PIN lock screen" />
</p>

## Why I built it

Most routine apps want an account, an internet connection and your data. I wanted something small and personal:

- It works on a normal phone browser.
- It installs on the home screen with its own **MDR** icon.
- It opens with a PIN, so other people cannot read your day.
- It keeps your history, so you can see what you finished last week or last month.
- It plans ahead, so you can set up tomorrow tonight.

## What it does

- **Register once:** your name, age and a 4-digit PIN.
- **Big calendar:** tap any date.
  - **Past dates** open your saved history. They are read-only, so your record stays honest.
  - **Today** shows today's tasks. Tap the checkbox after a task to mark it done.
  - **Tomorrow and later** is a blank planner. You add tasks ahead of time, and the checkboxes unlock on the day.
- **Progress:** a ring shows how much of today is done, and a streak counts the days in a row.
- **Tasks:** title, optional time, category colour and note, with quick suggestions to add a task fast.
- **Smart extras:** copy a previous day's routine to another day, undo a delete, edit your profile, change your PIN, lock the app at any time.
- **Backup:** export your data to a JSON file and import it on a new phone.
- **Works offline:** after the first open, the app loads with no internet.

## Privacy

All data lives in your phone's browser storage. There is no account, no server and no tracking.

- Keys: `mdr.profile.v1` (name, age, PIN salt and hash) and `mdr.days.v1` (tasks for each day).
- The PIN is never stored as plain text. The app saves a salted SHA-256 hash and checks it on unlock.

## Install on your phone

The app is a Progressive Web App (PWA), so it installs straight from the browser.

### iPhone (Safari)

1. Open the app link in **Safari**. Do not use the browser inside WhatsApp, Instagram or another app.
2. Tap the **Share** button (square with an up arrow).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**.
5. Open the **MDR** icon, register, and set your PIN.

### Android (Chrome)

1. Open the app link in **Chrome**.
2. Tap the **three-dot menu** and then **Install app** (or **Add to Home screen**).
3. Tap **Install**.
4. Open the **MDR** icon, register, and set your PIN.

After the first open, the app works without internet.

## Try it live

`https://<your-github-username>.github.io/<repo-name>/`

The link goes live after you turn on Pages (see the upload guide).

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev       # start the app at http://localhost:3000
npm run build     # type check + build for production into dist/
npm run preview   # serve the production build on port 3000
npm run icons     # regenerate the app icons from scripts/make-icons.mjs
```

## Tech

- **React 19** and **TypeScript** for the interface and logic
- **Vite 8** for the dev server and production build
- **Plain CSS** with a custom design: plum gradient, cream background, Fraunces and Plus Jakarta Sans fonts (bundled through Fontsource, so they also work offline)
- **Web App Manifest** + custom **service worker** for install and offline support
- **Web Crypto API** for salted SHA-256 PIN hashing
- **localStorage** for on-device data
- **GitHub Actions** to build and publish the app to GitHub Pages

## Project structure

```
mdr-app/
├── public/
│   ├── manifest.webmanifest   # app name, icons, full-screen display
│   ├── sw.js                  # offline cache service worker
│   ├── favicon.svg
│   └── icons/                 # app icons (192, 512, maskable, Apple touch)
├── scripts/make-icons.mjs     # generates the icons from SVG
├── src/
│   ├── App.tsx                # app state, calendar logic, tasks, toasts
│   ├── main.tsx               # entry point + service worker registration
│   ├── styles.css             # full theme
│   ├── components/
│   │   ├── AuthScreen.tsx     # register form + PIN lock screen
│   │   ├── Calendar.tsx       # big month calendar with status dots
│   │   ├── DayPanel.tsx       # selected day, progress ring, task rows
│   │   ├── TaskSheet.tsx      # add/edit task bottom sheet
│   │   ├── SettingsSheet.tsx  # profile, PIN, backup, reset
│   │   ├── Keypad.tsx         # PIN keypad
│   │   ├── ProgressRing.tsx   # circular progress
│   │   └── Icons.tsx          # icon set + MDR logo
│   └── lib/
│       ├── dates.ts           # date keys, formatting, month grid, streak
│       ├── storage.ts         # localStorage, PIN hashing, backup checks
│       ├── types.ts           # shared types and categories
│       └── install.ts         # install prompt helper
├── .github/workflows/deploy.yml  # auto-publish to GitHub Pages
├── index.html
└── package.json
```

## Screenshots

| Register | Today | Tomorrow planned | Done for the day | Settings |
| --- | --- | --- | --- | --- |
| ![Register](screenshots/01-register.png) | ![Today](screenshots/03-today-planned.png) | ![Tomorrow](screenshots/05-tomorrow-planned.png) | ![Done](screenshots/09-today-done.png) | ![Settings](screenshots/10-settings-top.png) |

## License

MIT. See [LICENSE](LICENSE).
