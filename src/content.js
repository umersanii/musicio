// Content script for YouTube Music
// Extracts track information and sends it to background script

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
    
    // Check if video is actually playing by checking the video element
    let isPlaying = false;
    const videoElement = document.querySelector('video');
    
    if (videoElement) {
      // Most reliable: check if video is actually playing
      isPlaying = !videoElement.paused && !videoElement.ended && videoElement.readyState > 2;
      console.log('MusicIO: Video element state - paused:', videoElement.paused, 'ended:', videoElement.ended, 'readyState:', videoElement.readyState, 'isPlaying:', isPlaying);
    } else {
      console.log('MusicIO: Video element not found!');
    }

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

// Check if we should send this update (intelligent filtering for background updates)
function shouldSendUpdate(trackData) {
  if (!trackData) {
    console.log('MusicIO: shouldSendUpdate - no trackData');
    return false;
  }
  
  console.log('MusicIO: shouldSendUpdate check', {
    currentTrack: trackData.title,
    currentState: trackData.state,
    lastSentTrack: lastSentTrack?.title,
    lastSentState: lastSentTrack?.state,
    isTabVisible
  });
  
  // Always send if it's a new track (even when tab is hidden)
  if (!lastSentTrack || trackData.title !== lastSentTrack.title || trackData.artist !== lastSentTrack.artist) {
    console.log('MusicIO: New track detected - will send (tab visible:', isTabVisible, ')');
    return true;
  }
  
  // Send playback state changes (play/pause)
  if (trackData.state !== lastSentTrack.state) {
    // When tab is hidden, only send 'playing' state changes (user switched tracks in background)
    // Ignore 'paused' state when hidden (might be auto-pause from tab switch)
    if (!isTabVisible && trackData.state === 'paused') {
      console.log('MusicIO: Ignoring pause event while tab is hidden (likely auto-pause)');
      return false;
    }
    console.log(`MusicIO: Playback state changed from ${lastSentTrack.state} to ${trackData.state} - will send (tab visible: ${isTabVisible})`);
    return true;
  }
  
  console.log('MusicIO: No changes detected - will not send');
  return false;
}

// Send track data via one-time message (wakes up service worker if needed)
function sendTrackData(trackData) {
  if (!trackData) return;

  try {
    // Use sendMessage instead of port - this will wake up the service worker
    chrome.runtime.sendMessage(
      { type: 'TRACK_UPDATE', data: trackData },
      (response) => {
        if (chrome.runtime.lastError) {
          console.error('MusicIO: Error sending message:', chrome.runtime.lastError);
        } else {
          console.log('MusicIO: Track data sent successfully:', trackData);
        }
      }
    );
    lastSentTrack = { ...trackData }; // Keep track of what we sent
  } catch (error) {
    console.error('MusicIO: Error sending message:', error);
  }
}

// Main monitoring loop (continues even when tab is hidden)
function monitorTrack() {
  const trackData = extractTrackInfo();
  
  if (trackData && hasTrackChanged(trackData, lastTrackData)) {
    console.log('MusicIO: Track changed or state updated', {
      title: trackData.title,
      artist: trackData.artist,
      state: trackData.state,
      previousState: lastTrackData?.state,
      tabVisible: isTabVisible
    });
    
    // Only send if conditions are met (e.g., not pausing due to tab switch)
    if (shouldSendUpdate(trackData)) {
      console.log('MusicIO: Sending update to background script');
      sendTrackData(trackData);
    } else {
      console.log('MusicIO: Update blocked by shouldSendUpdate()');
    }
    
    lastTrackData = trackData;
  }
}

// Real-time play/pause detection using video element events
function setupPlayPauseObserver() {
  const videoElement = document.querySelector('video');
  if (!videoElement) {
    console.log('MusicIO: Video element not found yet');
    return false;
  }

  console.log('MusicIO: Setting up event listeners on video element');
  
  // Listen for play and pause events directly on the video
  videoElement.addEventListener('play', () => {
    if (isTabVisible) {
      console.log('MusicIO: Video play event detected!');
      setTimeout(monitorTrack, 50);
    }
  });
  
  videoElement.addEventListener('pause', () => {
    if (isTabVisible) {
      console.log('MusicIO: Video pause event detected!');
      setTimeout(monitorTrack, 50);
    }
  });

  console.log('MusicIO: Video event listeners attached');
  return true;
}

// Setup keyboard shortcut listener (spacebar for play/pause)
function setupKeyboardListener() {
  document.addEventListener('keydown', (event) => {
    // Spacebar or K key for play/pause (only when tab is visible)
    if ((event.code === 'Space' || event.key === 'k') && !event.target.matches('input, textarea')) {
      if (isTabVisible) {
        console.log('MusicIO: Keyboard play/pause detected');
        setTimeout(monitorTrack, 100);
      }
    }
  });
  console.log('MusicIO: Keyboard listener attached');
}

// Start monitoring when ready
function startMonitoring() {
  console.log('MusicIO: Starting track monitoring');
  
  // Initial check
  setTimeout(monitorTrack, 2000);
  
  // Polling for track changes (less frequent now)
  checkInterval = setInterval(monitorTrack, 10000);
  
  // Setup real-time play/pause detection with retries
  function trySetupObserver(retries = 0) {
    const success = setupPlayPauseObserver();
    if (!success && retries < 5) {
      console.log(`MusicIO: Retrying observer setup (${retries + 1}/5)`);
      setTimeout(() => trySetupObserver(retries + 1), 1000);
    }
  }
  trySetupObserver();
  
  setupKeyboardListener();
}

// Track visibility changes (for logging and conditional logic only)
document.addEventListener('visibilitychange', () => {
  isTabVisible = !document.hidden;
  console.log('MusicIO: Tab visibility changed:', isTabVisible ? 'visible' : 'hidden');
  
  // Continue monitoring in background - do NOT stop the interval
  // This allows us to detect track changes even when tab is hidden
  if (isTabVisible) {
    // When tab becomes visible again, do an immediate check
    console.log('MusicIO: Tab became visible - performing immediate check');
    setTimeout(monitorTrack, 500);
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
