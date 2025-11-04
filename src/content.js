// Content script for YouTube Music
// Extracts track information and sends it to background script

const port = chrome.runtime.connect({ name: 'musicio' });
console.log('MusicIO: Content script loaded');

let lastTrackData = null;
let checkInterval = null;
let isTabVisible = !document.hidden;
let lastSentTrack = null; // Track the last track we actually sent to webhook

// Function to extract track information from YouTube Music DOM
function extractTrackInfo() {
  try {
    const title = document.querySelector('.title.style-scope.ytmusic-player-bar')?.textContent?.trim();
    const artist = document.querySelector('.byline.style-scope.ytmusic-player-bar')?.textContent?.trim();
    const thumbnail = document.querySelector('.image.style-scope.ytmusic-player-bar')?.src;
    const playButton = document.querySelector('#play-pause-button');
    const isPlaying = playButton?.getAttribute('aria-label')?.includes('Pause');

    // YouTube Music doesn't always show album or duration
    const durationElement = document.querySelector('.time-info.style-scope.ytmusic-player-bar');
    const duration = durationElement?.textContent?.trim() || '';

    if (!title || !artist) return null;

    return {
      title,
      artist,
      album: '',
      thumbnail: thumbnail || '',
      duration,
      state: isPlaying ? 'playing' : 'paused',
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('MusicIO: Error extracting track info:', error);
    return null;
  }
}

// Check if track data changed
function hasTrackChanged(newData, oldData) {
  if (!oldData) return true;
  if (!newData) return false;

  return (
    newData.title !== oldData.title ||
    newData.artist !== oldData.artist ||
    newData.state !== oldData.state
  );
}

// Check if we should send this update (ignore pause events when tab is hidden)
function shouldSendUpdate(trackData) {
  if (!trackData) return false;
  
  // Always send if it's a new track
  if (!lastSentTrack || trackData.title !== lastSentTrack.title || trackData.artist !== lastSentTrack.artist) {
    return true;
  }
  
  // If track is the same, only send state changes when tab is visible
  // This prevents sending "paused" when user switches tabs
  if (trackData.state !== lastSentTrack.state) {
    if (!isTabVisible && trackData.state === 'paused') {
      console.log('MusicIO: Ignoring pause event while tab is hidden');
      return false;
    }
    return true;
  }
  
  return false;
}

// Send track data via persistent port
function sendTrackData(trackData) {
  if (!trackData) return;

  try {
    port.postMessage({ type: 'TRACK_UPDATE', data: trackData });
    console.log('MusicIO: Track data sent:', trackData);
    lastSentTrack = { ...trackData }; // Keep track of what we sent
  } catch (error) {
    console.error('MusicIO: Error sending via port:', error);
  }
}

// Main monitoring loop
function monitorTrack() {
  const trackData = extractTrackInfo();
  
  if (trackData && hasTrackChanged(trackData, lastTrackData)) {
    console.log('MusicIO: Track changed or state updated');
    
    // Only send if conditions are met (e.g., not pausing due to tab switch)
    if (shouldSendUpdate(trackData)) {
      sendTrackData(trackData);
    }
    
    lastTrackData = trackData;
  }
}

// Start monitoring when ready
function startMonitoring() {
  console.log('MusicIO: Starting track monitoring');
  setTimeout(monitorTrack, 2000);
  // Use simple polling every 5 seconds - less frequent to avoid interference
  checkInterval = setInterval(monitorTrack, 5000);
}

// Track visibility changes
document.addEventListener('visibilitychange', () => {
  isTabVisible = !document.hidden;
  console.log('MusicIO: Tab visibility changed:', isTabVisible ? 'visible' : 'hidden');
  
  // Stop monitoring when tab is hidden to avoid any interference
  if (!isTabVisible) {
    if (checkInterval) {
      clearInterval(checkInterval);
      checkInterval = null;
      console.log('MusicIO: Paused monitoring while tab is hidden');
    }
  } else {
    // Resume monitoring when tab becomes visible
    if (!checkInterval) {
      console.log('MusicIO: Resumed monitoring');
      checkInterval = setInterval(monitorTrack, 5000);
      setTimeout(monitorTrack, 500);
    }
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startMonitoring);
} else {
  startMonitoring();
}

window.addEventListener('beforeunload', () => {
  if (checkInterval) clearInterval(checkInterval);
});
