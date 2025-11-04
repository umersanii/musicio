# MusicIO — YouTube Music Webhook Extension

A lightweight Microsoft Edge extension that detects tracks on YouTube Music and sends play/pause updates to a configured webhook (e.g., Discord).

## Features
- Real-time play/pause detection via HTML5 video events
- **Background monitoring**: Detects track changes even when tab is not focused
- Sends formatted track updates to webhooks
- **Service worker optimized**: Uses one-time messages to wake service worker on updates
- Minimal, dependency-free (vanilla JS)
- Ignores auto-pauses on tab switches and prevents duplicates
- Simple popup UI for webhook config and testing

## Install (Developer)
1. Clone repo
2. Open edge://extensions/ → Enable Developer mode → Load unpacked → select `musicio` folder

## Usage
1. Create a webhook (Discord: Server → Integrations → Webhooks) and copy URL  
2. Open extension popup → paste webhook URL → Save → Test (optional)  
3. Play music on https://music.youtube.com — updates are sent automatically

## Discord Message (examples)
Playing:
```
▶️ Now Playing
🎵 Song Title — Artist Name
🎧 Album Name • 3:45
```
Paused shows an appropriate pause header.

## Quick Test
- webhook.site: paste URL and play a song  
- Local: run a simple Flask endpoint at `http://localhost:5000/webhook`

## Project Structure
musicio/
- manifest.json
- src/
  - content.js (detects tracks)
  - background.js (sends webhook requests)
  - popup/ (popup.html, popup.js, popup.css)
- icons/, ARCHITECTURE.md, QUICKSTART.md, README.md

## Troubleshooting
- Ensure you’re on music.youtube.com and extension permissions are enabled  
- Check DevTools for content/background logs  
- Verify webhook URL accepts POST

## Privacy & Permissions
- Runs only on YouTube Music  
- No data stored by the extension; sends data only to your webhook  
- Uses activeTab, storage, and host permissions for music.youtube.com

## Contributing & License
Contributions welcome via issues or PRs. MIT License.

Roadmap highlights: Spotify support, multiple webhooks, history, rich embeds, album artwork.
