# Quick Start Guide

## Installation Steps

1. **Open Edge Extensions Page**
   - Open Microsoft Edge
   - Go to `edge://extensions/`
   - Enable "Developer mode" (toggle in the bottom-left)

2. **Load the Extension**
   - Click "Load unpacked"
   - Navigate to and select the `musicio` folder
   - The extension should now appear in your extensions list

3. **Configure Webhook**
   - Click the MusicIO icon in your toolbar (puzzle piece icon → MusicIO)
   - Enter your webhook URL
   - Click "Save"

4. **Test It**
   - Click "Test" button to verify webhook connectivity
   - Or open [YouTube Music](https://music.youtube.com)
   - Play any song
   - Check your webhook for incoming data

## Quick Webhook Testing

### Option 1: webhook.site (Easiest)
1. Go to https://webhook.site
2. Copy the unique URL
3. Paste it in the extension popup
4. Play music and check webhook.site for requests

### Option 2: Local Python Server
```bash
# Create a simple webhook receiver
cat > webhook_server.py << 'EOF'
from flask import Flask, request
import json

app = Flask(__name__)

@app.route('/webhook', methods=['POST'])
def webhook():
    data = request.json
    print('\n' + '='*50)
    print('Received track data:')
    print(json.dumps(data, indent=2))
    print('='*50 + '\n')
    return {'status': 'success'}, 200

if __name__ == '__main__':
    print('Webhook server running on http://localhost:5000/webhook')
    app.run(port=5000, debug=True)
EOF

# Install Flask if needed
pip install flask

# Run the server
python webhook_server.py
```

Use webhook URL: `http://localhost:5000/webhook`

### Option 3: Node.js Express Server
```bash
# Create webhook server
cat > webhook_server.js << 'EOF'
const express = require('express');
const app = express();

app.use(express.json());

app.post('/webhook', (req, res) => {
    console.log('\n' + '='.repeat(50));
    console.log('Received track data:');
    console.log(JSON.stringify(req.body, null, 2));
    console.log('='.repeat(50) + '\n');
    res.json({ status: 'success' });
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Webhook server running on http://localhost:${PORT}/webhook`);
});
EOF

# Install express if needed
npm install express

# Run the server
node webhook_server.js
```

Use webhook URL: `http://localhost:5000/webhook`

## Expected Webhook Payload

```json
{
  "title": "Song Title",
  "artist": "Artist Name",
  "album": "",
  "thumbnail": "https://lh3.googleusercontent.com/...",
  "duration": "3:45",
  "state": "playing",
  "timestamp": "2025-11-04T12:00:00.000Z"
}
```

## Troubleshooting

### Extension not loading?
- Make sure all files are in the correct locations
- Check that manifest.json is valid JSON
- Look for errors in `edge://extensions/` under the extension details

### Not detecting music?
- Ensure you're on `music.youtube.com` (not regular youtube.com)
- Check browser console (F12) for errors
- Make sure content script is injected (check DevTools)

### Webhook not receiving data?
- Verify webhook URL is correct
- Use the "Test" button first
- Check if webhook server is running
- Look at background script console for errors:
  - Go to `edge://extensions/`
  - Click "Details" on MusicIO
  - Click "Inspect views: background page"

### How to view logs?
- **Content Script logs**: F12 on YouTube Music page → Console tab
- **Background Script logs**: edge://extensions/ → MusicIO Details → "Inspect views: background page"
- **Popup logs**: Right-click popup → Inspect

## Project Structure

```
musicio/
├── manifest.json          # Extension configuration
├── src/
│   ├── content.js        # Runs on YouTube Music, extracts data
│   ├── background.js     # Sends webhook requests
│   └── popup/
│       ├── popup.html    # Settings UI
│       ├── popup.js      # Settings logic
│       └── popup.css     # Styling
├── icons/                # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── ARCHITECTURE.md       # Technical documentation
├── README.md            # Main documentation
└── QUICKSTART.md        # This file
```

## Next Steps

1. Test the basic functionality
2. Customize the webhook payload if needed
3. Add error handling for your webhook
4. Consider adding features like:
   - History tracking
   - Multiple webhook support
   - Custom update intervals
   - Authentication headers

Enjoy! 🎵
