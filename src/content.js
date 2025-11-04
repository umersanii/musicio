// Content script for YouTube Music
// Extracts track information and sends it to background script

console.log('MusicIO: Content script loaded');

let lastTrackData = null;
let checkInterval = null;

// Function to extract track information from YouTube Music DOM
function extractTrackInfo() {
  try {
    // YouTube Music DOM selectors
    const title = document.querySelector('.title.style-scope.ytmusic-player-bar')?.textContent?.trim();
    const artist = document.querySelector('.byline.style-scope.ytmusic-player-bar')?.textContent?.trim();
    const thumbnail = document.querySelector('.image.style-scope.ytmusic-player-bar')?.src;
    
    // Get play state
    const playButton = document.querySelector('#play-pause-button');
    const isPlaying = playButton?.getAttribute('aria-label')?.includes('Pause');
    
    // Get duration if available
    const durationElement = document.querySelector('.time-info.style-scope.ytmusic-player-bar .time-info.style-scope.ytmusic-player-bar:last-child');
    const duration = durationElement?.textContent?.trim();

    if (!title || !artist) {
      return null;
    }

    return {
      title: title,
      artist: artist,
      album: '', // YouTube Music doesn't always show album in player bar
      thumbnail: thumbnail || '',
      duration: duration || '',
      state: isPlaying ? 'playing' : 'paused',
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('MusicIO: Error extracting track info:', error);
    return null;
  }
}

// Function to check if track data has changed
function hasTrackChanged(newData, oldData) {
  if (!oldData) return true;
  if (!newData) return false;
  
  return newData.title !== oldData.title ||
         newData.artist !== oldData.artist ||
         newData.state !== oldData.state;
}

// Function to send track data to background script
function sendTrackData(trackData) {
  if (!trackData) return;
  
  chrome.runtime.sendMessage({
    type: 'TRACK_UPDATE',
    data: trackData
  }, (response) => {
    if (chrome.runtime.lastError) {
      console.error('MusicIO: Error sending message:', chrome.runtime.lastError);
    } else {
      console.log('MusicIO: Track data sent:', trackData);
    }
  });
}

// Main monitoring function
function monitorTrack() {
  const trackData = extractTrackInfo();
  
  if (trackData && hasTrackChanged(trackData, lastTrackData)) {
    console.log('MusicIO: Track changed or state updated');
    sendTrackData(trackData);
    lastTrackData = trackData;
  }
}

// Start monitoring when page is ready
function startMonitoring() {
  console.log('MusicIO: Starting track monitoring');
  
  // Initial check
  setTimeout(monitorTrack, 2000);
  
  // Check every 3 seconds for updates
  checkInterval = setInterval(monitorTrack, 3000);
  
  // Also observe DOM changes for faster detection
  const observer = new MutationObserver((mutations) => {
    // Debounce the checks
    clearTimeout(observer.timeout);
    observer.timeout = setTimeout(monitorTrack, 500);
  });
  
  // Observe the player bar for changes
  const playerBar = document.querySelector('ytmusic-player-bar');
  if (playerBar) {
    observer.observe(playerBar, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }
}

// Wait for page to be ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startMonitoring);
} else {
  startMonitoring();
}

// Clean up on page unload
window.addEventListener('beforeunload', () => {
  if (checkInterval) {
    clearInterval(checkInterval);
  }
});
