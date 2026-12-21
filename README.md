# QR Chat

Direct, accessible face-to-face communication tool designed for deaf and hard-of-hearing individuals or people who do not share a common language. No account, registration, or app store download required.

<p align="center">
  <img src="docs/screenshot-home.png" alt="Home view" width="240" />
  &nbsp;&nbsp;
  <img src="docs/screenshot-qr.png" alt="Scan QR code" width="240" />
  &nbsp;&nbsp;
  <img src="docs/screenshot-face-to-face.png" alt="Pass the phone mode" width="240" />
</p>

## Features

- **Direct QR Chat (WebRTC):** Show a QR code on your screen. The other person scans it with their mobile camera to open a direct browser-to-browser chat encrypted in transit via WebRTC (DTLS).
- **Pass-the-Phone Mode:** Fully offline mode when no connection is available. Allows two people to communicate on a single device through turns or a 180° inverted split-screen.
- **Large Text Display:** Tap any message to view it in extra-large typography with high-contrast mode and text-to-speech.
- **On-Device Translation:** Integrates with Chrome's native Translator API (`chrome://flags/#translation-api`) for on-device translation without sending text to external servers.
- **Local Storage:** Conversation history is saved only in the device's local database (IndexedDB). No cloud database or user accounts.

> **Privacy & security notice:** P2P chat establishes a direct WebRTC connection between devices coordinated via third-party PeerJS Cloud signaling (`0.peerjs.com`). Traffic is encrypted in transit via WebRTC DTLS, without out-of-band fingerprint verification against the signaling server, and IP addresses are exchanged directly between the two endpoints. If you use optional voice dictation, audio is processed by your browser's speech recognition service.

---

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run test suite (Vitest)
npm test

# Build for production
npm run build
```

---

## Deployment

The project builds as a static SPA and should be deployed over **HTTPS** on any static host (Cloudflare Pages, Vercel, Netlify, GitHub Pages). Preconfigured security headers and CSP are included in `public/_headers` (Cloudflare Pages / Netlify) and `vercel.json` (Vercel):

- **Build command:** `npm run build`
- **Output directory:** `dist`

---

## License

[MIT](LICENSE)
