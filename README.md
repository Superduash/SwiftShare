<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&height=260&color=0:0f172a,45:1e1b4b,75:4c1d95,100:06b6d4&text=SwiftShare&fontSize=72&fontColor=ffffff&animation=fadeIn&fontAlignY=40&desc=Online%20clipboard%20and%20file%20transfer%20between%20any%20devices&descAlignY=62&descColor=e0e7ff&descSize=19" alt="SwiftShare" />
</p>

<p align="center">
  <a href="https://swiftsharegg.vercel.app"><img src="https://img.shields.io/badge/Open%20SwiftShare-swiftsharegg.vercel.app-7c3aed?style=for-the-badge&labelColor=0f172a" alt="Open SwiftShare" /></a>
  &nbsp;
  <a href="https://github.com/Superduash/SwiftShare-Backend"><img src="https://img.shields.io/badge/Backend-SwiftShare--Backend-06b6d4?style=for-the-badge&labelColor=0f172a" alt="Backend repo" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-0.8.6-7c3aed?style=flat-square" alt="Version 0.8.6" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white" alt="React 18" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind-3-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/PWA-installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA" />
  <img src="https://img.shields.io/badge/license-MIT-22c55e?style=flat-square" alt="MIT license" />
</p>

<p align="center">
  Paste text or drop files on one device. Open them on another with a 6-digit code or a QR scan.<br/>
  No account, no app to install, and everything deletes itself.
</p>

<p align="center">
  <img width="830" alt="SwiftShare sending a file from a laptop and opening it on a phone" src="https://github.com/user-attachments/assets/ad2afa21-51eb-4191-b4a8-d69c160a0f33" />
</p>

---

## Why it exists

Getting a link from a laptop to a phone usually means emailing yourself. Sending a PDF to someone at the next desk meant both of us logging in to something. SwiftShare is the shortcut: open the page, drop the file, read out six digits. The other person types them in and has the file. A few minutes later it's gone from the server.

## How it works

1. **Drop or paste.** Up to 10 files (100 MB in total) or up to 256 KB of text.
2. **Share the code.** Read out the 6-digit code, send the link, or let the other device scan the QR code.
3. **Open it, then it's gone.** The transfer is deleted after 10 minutes, 1 hour or 5 hours, or right after the first download with burn mode on.

## Features

| | |
|---|---|
| **Online clipboard** | Share notes, links, commands or code as text and copy them on the other device with one tap. |
| **Files** | Up to 10 files per transfer. Preview images, video, audio, PDFs and code before downloading, or grab everything as a ZIP. |
| **6-digit codes and QR** | Phones open the number keypad for the code. The Receive page has a built-in QR scanner, with a photo/screenshot fallback. |
| **Nearby** | Transfers sent from the same Wi-Fi or phone hotspot show up on the Receive page, no code needed. |
| **Burn after download** | Only the first person to open the transfer gets it. It is deleted once they finish. |
| **Password protection** | File names stay hidden until the password is entered. 5 wrong guesses lock the transfer for 15 minutes. |
| **Sender controls** | Watch downloads live, extend the timer, or delete the transfer from the same browser. No login. |
| **Installable** | Works as an app on Android, iPhone, Windows and macOS (PWA). |
| **12 themes** | Six dark themes, each with a light partner. |

## Privacy, honestly

- No accounts, no ads, no third-party trackers. Page visits are counted anonymously, and you can switch that off in Settings.
- Files travel over HTTPS and are stored in Cloudflare R2 until they expire, then deleted.
- Files are **not** end-to-end encrypted: the server could technically read them while they exist. For anything sensitive, add a password and burn mode, or encrypt the file first.
- Programs and scripts (`.exe`, `.msi`, `.bat`, `.ps1`, `.sh`, `.apk`, `.jar` and similar) are blocked.

The full details are on the [security](https://swiftsharegg.vercel.app/security) and [privacy](https://swiftsharegg.vercel.app/privacy) pages.

## Architecture

```mermaid
flowchart LR
    S["Sender<br/>browser"] -- "files or text" --> API["Express API<br/>(Render)"]
    API -- "stream" --> R2[("Cloudflare R2")]
    API -- "transfer record" --> DB[("MongoDB Atlas")]
    API <-- "live status<br/>Socket.IO" --> S
    R["Receiver<br/>browser"] -- "6-digit code / QR" --> API
    R -- "download" --> R2
```

- Files go straight from the browser to R2 with presigned URLs, falling back to streaming through the API.
- The frontend is a React app on Vercel. Public pages (home, FAQ, security, privacy) are prerendered to static HTML at build time so they load fast and search engines can read them.
- Socket.IO pushes download and expiry events to the sender's page as they happen.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 18, Vite 8, Tailwind CSS, Framer Motion, vite-plugin-pwa |
| Backend | Node.js 22, Express 5, Socket.IO ([SwiftShare-Backend](https://github.com/Superduash/SwiftShare-Backend)) |
| Storage | Cloudflare R2, MongoDB Atlas, Upstash Redis for rate limits |
| Hosting | Vercel (frontend), Render (backend) |

## Run it locally

You need Node.js 22 and the [backend](https://github.com/Superduash/SwiftShare-Backend) running on port 3001.

```bash
git clone https://github.com/Superduash/SwiftShare.git
cd SwiftShare
npm install
npm run dev        # http://localhost:5173
```

In development, Vite forwards `/api` and `/socket.io` to `http://localhost:3001`, so no `.env` is needed. For a production build, copy `.env.example` to `.env` and set:

```env
VITE_API_URL=https://your-backend.example.com
VITE_SITE_URL=https://your-site.example.com
```

Useful scripts:

| Command | What it does |
|---|---|
| `npm run build` | Builds the app, prerenders public pages, writes the sitemap and social images |
| `npm run test:seo` | Checks the built pages: titles, canonical links, structured data, Vercel routes |
| `npm run lint` | ESLint |

## Project layout

```
src/
  pages/          Home, Receive (Join), Sender, Download, content pages, admin
  components/     Upload widgets, modals, admin panels, shared UI
  content/        Site facts, page titles, FAQ and changelog (one source for all copy)
  context/        Socket, transfer and connection state
  services/       API clients
scripts/          Build-time prerendering and SEO checks
```

## Changelog

What changed in each release: [swiftsharegg.vercel.app/changelog](https://swiftsharegg.vercel.app/changelog)

## License

[MIT](LICENSE)
