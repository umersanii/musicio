// -------------------------------
// MusicIO Background Service Worker
// -------------------------------
console.log("MusicIO: Background script loaded");

let lastSentData = null; // Prevent duplicate sends

// Listen for persistent port connections from content script
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === "musicio") {
    console.log("MusicIO: Connected to content script");
    
    port.onMessage.addListener(async (message) => {
      if (message.type === "TRACK_UPDATE") {
        await handleTrackUpdate(message.data);
      }
    });
    
    port.onDisconnect.addListener(() => {
      console.log("MusicIO: Content script disconnected");
    });
  }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "TEST_WEBHOOK") {
    testWebhook(message.webhookUrl)
      .then(() => sendResponse({ success: true, message: 'Webhook test successful!' }))
      .catch((err) => sendResponse({ success: false, message: err.message }));
    return true; // async response
  }
});

// Handle track updates
async function handleTrackUpdate(trackData) {
  console.log("MusicIO: Received track update:", trackData);

  try {
    const { webhookUrl } = await chrome.storage.sync.get("webhookUrl");
    if (!webhookUrl) {
      console.log("MusicIO: No webhook URL configured");
      return;
    }

    // Check for duplicate data (including state changes)
    const dataSignature = `${trackData.title}-${trackData.artist}-${trackData.state}`;
    const lastSignature = lastSentData ? `${lastSentData.title}-${lastSentData.artist}-${lastSentData.state}` : null;
    
    if (dataSignature === lastSignature) {
      console.log("MusicIO: Skipping duplicate update (same track and state)");
      return;
    }

    // Send the update (includes both track changes and state changes)
    await sendToWebhook(webhookUrl, trackData);
    console.log("MusicIO: Successfully sent to webhook");
    lastSentData = trackData;
  } catch (error) {
    console.error("MusicIO: Error handling track update:", error);
  }
}

// Send formatted track info to Discord webhook
async function sendToWebhook(url, data) {
  // Format state emoji
  const stateEmoji = data.state === 'playing' ? '▶️' : '⏸️';
  const stateText = data.state === 'playing' ? 'Now Playing' : 'Paused';
  
  const payload = {
    content: `${stateEmoji} **${stateText}**\n🎵 **${data.title || "Unknown"}** by *${data.artist || "Unknown"}*\n🎧 Album: *${data.album || "Unknown"}*\n⏱️ ${data.duration || "?"}`
  };

  console.log("MusicIO: Sending payload to Discord:", payload);

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  console.log("MusicIO: Webhook sent successfully!");
}

// Test webhook manually
async function testWebhook(url) {
  const payload = {
    content: "✅ **MusicIO Test Message:** connection successful!"
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  console.log("MusicIO: Test webhook successful!");
}
