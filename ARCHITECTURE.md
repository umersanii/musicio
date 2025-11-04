# Architecture - YouTube Music Webhook Extension

## Overview
This browser extension detects currently playing music on YouTube Music and sends the track information to a configured webhook endpoint.

## Components

### 1. Manifest (manifest.json)
- Defines extension metadata, permissions, and structure
- Declares content scripts for YouTube Music pages
- Specifies background service worker (Manifest V3)
- Required permissions: `activeTab`, `storage`, host permissions for YouTube Music

### 2. Content Script (content.js)
**Purpose**: Runs on YouTube Music pages to extract track information

**Responsibilities**:
- Monitor DOM for music player elements
- Extract track details (title, artist, album, thumbnail)
- Detect play/pause state changes
- Send data to background script via message passing

**Key Functionality**:
- Uses MutationObserver to watch for player state changes
- Queries YouTube Music's DOM structure for track metadata
- Debounces updates to avoid excessive webhook calls

### 3. Background Service Worker (background.js)
**Purpose**: Handles webhook communication and state management

**Responsibilities**:
- Receive messages from content script
- Store webhook URL in chrome.storage
- Send HTTP POST requests to webhook endpoint
- Handle errors and retries

**Data Flow**:
1. Receive track data from content script
2. Validate data completeness
3. Send POST request to webhook with JSON payload
4. Log success/failure

### 4. Popup UI (popup.html/popup.js)
**Purpose**: Configuration interface for users

**Responsibilities**:
- Allow users to set/update webhook URL
- Display current track information
- Show connection status
- Provide test webhook button

### 5. Options Page (optional for v1)
**Purpose**: Advanced configuration
- Webhook URL management
- Enable/disable extension
- Logging preferences

## Data Flow

```
YouTube Music Page (DOM)
        ↓
Content Script (extracts data)
        ↓
Message Passing (chrome.runtime)
        ↓
Background Worker (validates)
        ↓
Webhook Endpoint (HTTP POST)
```

## Data Structure

### Track Information Payload
```json
{
  "title": "Song Title",
  "artist": "Artist Name",
  "album": "Album Name",
  "thumbnail": "https://...",
  "duration": "3:45",
  "state": "playing|paused",
  "timestamp": "2025-11-04T12:00:00Z"
}
```

## Technology Stack
- **Manifest Version**: V3 (Edge/Chrome compatible)
- **Language**: Vanilla JavaScript
- **Storage**: chrome.storage.sync API
- **Communication**: chrome.runtime message passing
- **HTTP**: Fetch API

## Security Considerations
- Webhook URL stored securely in chrome.storage
- HTTPS-only webhook endpoints recommended
- No sensitive data logged
- Content Security Policy enforced

## Browser Compatibility
- Microsoft Edge (Chromium-based)
- Google Chrome (compatible)
- Requires Manifest V3 support

## File Structure
```
musicio/
├── manifest.json
├── src/
│   ├── content.js
│   ├── background.js
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.js
│   │   └── popup.css
│   └── utils/
│       └── constants.js
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── ARCHITECTURE.md
└── README.md
```

## Future Enhancements (Not in v1)
- Support for other music platforms (Spotify, SoundCloud)
- History tracking
- Multiple webhook support
- Authentication headers
- Retry logic with exponential backoff
- User preferences for update frequency
