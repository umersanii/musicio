// Content script for YouTube Music
// Extracts track information and sends it to background script

const port = chrome.runtime.connect({ name: 'musicio' });
console.log('MusicIO: Content script loaded');

let lastTrackData = null;
let checkInterval = null;

// Function to extract track information from YouTube Music DOM
function extractTrackInfo() {
  try {
    const title = document.querySelector('.title.style-scope.ytmusic-player-bar')?.textContent?.trim();
    const artist = document.querySelector('.byline.style-scope.ytmusic-player-bar')?.textContent?.trim();
    const thumbnail = document.querySelector('.image.style-scope.ytmusic-player-bar')?.src;
    const playButton = document.querySelector('#play-pause-button');
    const isPlaying = playButton?.getAttribute('aria-label')?.includes('Pause');

    // YouTube Music doesn’t always show album or duration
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

// Send track data via persistent port
function sendTrackData(trackData) {
  if (!trackData) return;

  try {
    port.postMessage({ type: 'TRACK_UPDATE', data: trackData });
    console.log('MusicIO: Track data sent:', trackData);
  } catch (error) {
    console.error('MusicIO: Error sending via port:', error);
  }
}

// Main monitoring loop
function monitorTrack() {
  const trackData = extractTrackInfo();
  if (trackData && hasTrackChanged(trackData, lastTrackData)) {
    console.log('MusicIO: Track changed or state updated');
    sendTrackData(trackData);
    lastTrackData = trackData;
  }
}

// Start monitoring when ready
function startMonitoring() {
  console.log('MusicIO: Starting track monitoring');
  setTimeout(monitorTrack, 2000);
  checkInterval = setInterval(monitorTrack, 3000);

  const playerBar = document.querySelector('ytmusic-player-bar');
  if (playerBar) {
    const observer = new MutationObserver(() => {
      clearTimeout(observer.timeout);
      observer.timeout = setTimeout(monitorTrack, 500);
    });
    observer.observe(playerBar, { childList: true, subtree: true, characterData: true });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startMonitoring);
} else {
  startMonitoring();
}

window.addEventListener('beforeunload', () => {
  if (checkInterval) clearInterval(checkInterval);
});
