# MusicIO - YouTube Music Webhook Extension

A Microsoft Edge browser extension that detects music playing on YouTube Music and sends track information to a webhook endpoint in real-time.

## Features

- 🎵 **Real-time Detection**: Automatically detects currently playing tracks on YouTube Music
- ▶️ **Instant Playback State Updates**: Real-time play/pause detection using native video events
- 📡 **Discord Webhook Integration**: Sends formatted track data to Discord channels
- 🎨 **Simple UI**: Easy-to-use popup for webhook configuration and testing
- 🔄 **Live Updates**: Monitors play/pause state and track changes instantly
- 🎯 **Minimal & Lightweight**: Built with vanilla JavaScript, no dependencies
- 🚫 **Smart Tab Switching**: Ignores auto-pause when switching tabs

## Installation

### Developer Mode (For Testing)

1. Clone or download this repository
2. Open Microsoft Edge
3. Navigate to `edge://extensions/`
4. Enable "Developer mode" (toggle in bottom-left corner)
5. Click "Load unpacked"
6. Select the `musicio` folder
7. The extension icon should appear in your toolbar

## Usage

### 1. Configure Discord Webhook

1. Create a Discord webhook:
   - Go to your Discord server settings
   - Navigate to Integrations → Webhooks
   - Click "New Webhook"
   - Copy the webhook URL
2. Click the MusicIO extension icon in your toolbar
3. Paste your Discord webhook URL
4. Click "Save"
5. (Optional) Click "Test" to verify the webhook is working

### 2. Play Music

1. Open [YouTube Music](https://music.youtube.com)
2. Play any song
3. The extension will automatically detect the track and send data to your webhook

### 3. Discord Message Format

The extension sends formatted messages to your Discord channel:

**When playing:**
```
▶️ **Now Playing**
🎵 **Song Title** by *Artist Name*
🎧 Album: *Album Name*
⏱️ 3:45
```

**When paused:**
```
⏸️ **Paused**
🎵 **Song Title** by *Artist Name*
🎧 Album: *Album Name*
⏱️ 3:45
```

### 4. Real-time Features

- **Instant play/pause detection**: Uses native HTML5 video events for zero-latency updates
- **Smart filtering**: Ignores automatic pauses when switching browser tabs
- **Duplicate prevention**: Won't spam the same track/state multiple times
- **Persistent connection**: Maintains connection to background service for reliable updates

## Testing Your Webhook

### Using webhook.site (Quick Test)

1. Go to [webhook.site](https://webhook.site)
2. Copy the unique URL provided
3. Paste it into the extension's webhook URL field
4. Play a song on YouTube Music
5. Check webhook.site to see the incoming requests

### Local Testing with Python

```python
# simple_webhook.py
from flask import Flask, request
import json

app = Flask(__name__)

@app.route('/webhook', methods=['POST'])
def webhook():
    data = request.json
    print(json.dumps(data, indent=2))
    return {'status': 'success'}, 200

if __name__ == '__main__':
    app.run(port=5000)
```

Run: `python simple_webhook.py`  
Use webhook URL: `http://localhost:5000/webhook`

## Development

### Project Structure

```
musicio/
├── manifest.json          # Extension configuration
├── src/
│   ├── content.js        # Extracts data from YouTube Music (real-time detection)
│   ├── background.js     # Handles Discord webhook requests
│   └── popup/
│       ├── popup.html    # Popup UI
│       ├── popup.js      # Popup logic
│       └── popup.css     # Popup styling
├── icons/                # Extension icons
├── ARCHITECTURE.md       # Technical architecture
├── PROJECT_SUMMARY.md    # Project overview
├── QUICKSTART.md         # Quick start guide
└── README.md            # This file
```

### Key Files

- **manifest.json**: Extension manifest (Manifest V3)
- **content.js**: Runs on YouTube Music pages, uses video element events for real-time play/pause detection
- **background.js**: Service worker that sends Discord webhook requests with formatted messages
- **popup.html/js/css**: Extension popup for Discord webhook configuration and testing

### Building from Source

No build process required! The extension runs with vanilla JavaScript.

1. Make your changes
2. Reload the extension in `edge://extensions/`
3. Test on YouTube Music

## Troubleshooting

### Extension Not Detecting Music

- Make sure you're on `music.youtube.com` (not regular YouTube)
- Check that the extension has permission to access the site
- Open DevTools Console to check for errors

### Webhook Not Receiving Data

- Verify the webhook URL is correct and accessible
- Check that your webhook accepts POST requests
- Use the "Test" button in the popup to diagnose issues
- Check the extension's background script console for errors

### Checking Logs

1. Go to `edge://extensions/`
2. Find MusicIO extension
3. Click "Details"
4. Click "Inspect views: background page" for background script logs
5. Open YouTube Music and check the page console for content script logs

## Privacy

- This extension only runs on YouTube Music pages
- No data is collected or stored by the extension itself
- All data is sent directly to YOUR configured webhook
- Webhook URL is stored locally in your browser

## Permissions Explained

- **activeTab**: To detect when you're on YouTube Music
- **storage**: To save your webhook URL
- **host_permissions (music.youtube.com)**: To access YouTube Music's page content

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## License

MIT License - Feel free to use and modify as needed.

## Roadmap

- [x] Real-time play/pause detection
- [x] Discord webhook integration
- [x] Smart tab switching handling
- [ ] Support for Spotify Web Player
- [ ] Multiple webhook support
- [ ] Listening history tracking
- [ ] Rich embeds for Discord messages
- [ ] Album artwork in Discord messages
- [ ] Export functionality
- [ ] Dark mode UI

## Support

For issues, questions, or feature requests, please open an issue on GitHub.

---

**Note**: This extension is not affiliated with YouTube, Google, or Microsoft.
