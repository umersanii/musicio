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

// Check if we should send this update (ignore pause events when tab is hidden)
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
  
  // Always send if it's a new track
  if (!lastSentTrack || trackData.title !== lastSentTrack.title || trackData.artist !== lastSentTrack.artist) {
    console.log('MusicIO: New track detected - will send');
    return true;
  }
  
  // Send playback state changes (play/pause) when tab is visible
  if (trackData.state !== lastSentTrack.state) {
    if (!isTabVisible && trackData.state === 'paused') {
      console.log('MusicIO: Ignoring pause event while tab is hidden');
      return false;
    }
    console.log(`MusicIO: Playback state changed from ${lastSentTrack.state} to ${trackData.state} - will send`);
    return true;
  }
  
  console.log('MusicIO: No changes detected - will not send');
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
    console.log('MusicIO: Track changed or state updated', {
      title: trackData.title,
      artist: trackData.artist,
      state: trackData.state,
      previousState: lastTrackData?.state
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
      checkInterval = setInterval(monitorTrack, 10000);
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
