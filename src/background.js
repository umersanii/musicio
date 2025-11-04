// -------------------------------
// MusicIO Background Service Worker
// -------------------------------
console.log("MusicIO: Background script loaded");

let lastSentData = null; // Prevent duplicate sends

// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("MusicIO: Received message:", message.type);
  
  if (message.type === "TRACK_UPDATE") {
    // Handle track updates from content script
    handleTrackUpdate(message.data)
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error("MusicIO: Error handling track update:", error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep channel open for async response
  }
  
  if (message.type === "TEST_WEBHOOK") {
    // Handle webhook tests from popup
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

// Send formatted track info to Discord webhook (using an embed)
async function sendToWebhook(url, data) {
    const stateEmoji = data.state === 'playing' ? '▶️' : '⏸️';
    const stateText = data.state === 'playing' ? 'Now Playing' : 'Paused';
    const color = data.state === 'playing' ? 0x1DB954 : 0xFFA500; // green / orange

    const embed = {
        title: data.title || "Unknown Title",
        url: data.trackUrl || undefined,
        description: data.artist ? `**${data.artist}**` : undefined,
        color,
        fields: [
            { name: "Album", value: data.album || "Unknown", inline: true },
            { name: "Duration", value: data.duration || "Unknown", inline: true },
            { name: "State", value: `${stateEmoji} ${stateText}`, inline: true }
        ],
        timestamp: new Date().toISOString(),
        footer: { text: "MusicIO" }
    };

    // Optional artwork handling (thumbnail preferred for small images)
    const artworkUrl = data.artwork || data.albumArt || data.artworkUrl || data.thumbnail;
    if (artworkUrl) {
        embed.thumbnail = { url: artworkUrl };
    }

    const payload = { embeds: [embed] };

    console.log("MusicIO: Sending embed payload to Discord:", payload);

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    console.log("MusicIO: Webhook embed sent successfully!");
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
