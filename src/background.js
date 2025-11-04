// Background service worker
// Handles webhook requests and storage

console.log('MusicIO: Background script loaded');

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TRACK_UPDATE') {
    handleTrackUpdate(message.data);
    sendResponse({ success: true });
  } else if (message.type === 'TEST_WEBHOOK') {
    testWebhook(message.webhookUrl, sendResponse);
    return true; // Keep channel open for async response
  }
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'musicio') {
    console.log('MusicIO: Connected to content script');

    port.onMessage.addListener(async (message) => {
      if (message.type === 'TRACK_UPDATE') {
        await handleTrackUpdate(message.data);
      }
    });
  }
});


// Handle track update from content script
async function handleTrackUpdate(trackData) {
  console.log('MusicIO: Received track update:', trackData);
  
  try {
    // Get webhook URL from storage
    const result = await chrome.storage.sync.get(['webhookUrl']);
    const webhookUrl = result.webhookUrl;
    
    if (!webhookUrl) {
      console.log('MusicIO: No webhook URL configured');
      return;
    }
    
    // Send to webhook
    await sendToWebhook(webhookUrl, trackData);
    console.log('MusicIO: Successfully sent to webhook');
  } catch (error) {
    console.error('MusicIO: Error handling track update:', error);
  }
}

// // Send data to webhook
// async function sendToWebhook(url, data) {
//   try {
//     const response = await fetch(url, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//       },
//       body: JSON.stringify(data)
//     });
//     console.log("Data sent to webhook:", data);
    
    
//     if (!response.ok) {
//       throw new Error(`HTTP error! status: ${response.status}`);
//     }
    
//     console.log('MusicIO: Webhook response:', response.status);
//     return true;
//   } catch (error) {
//     console.error('MusicIO: Webhook request failed:', error);
//     throw error;
//   }
// }
// Send data to Discord webhook
async function sendToWebhook(url, data) {
  // Build Discord-friendly message
  const payload = {
    content: `🎵 **${data.title || "Unknown"}** by *${data.artist || "Unknown"}*\n🎧 Album: *${data.album || "Unknown"}*\n⏱️ ${data.duration || "?"}`
  };

  console.log("MusicIO: Sending payload to Discord:", payload);
  console.log("MusicIO: Webhook URL:", url);
  console.log("MusicIO: Track Data:", data);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    console.log("MusicIO: Webhook sent successfully!");
  } catch (error) {
    console.error("MusicIO: Webhook request failed:", error);
  }
}

// // Test webhook endpoint
// async function testWebhook(url, sendResponse) {
//   const testData = {
//     title: "Test Song",
//     artist: "Test Artist",
//     album: "Test Album",
//     thumbnail: "",
//     duration: "3:00",
//     state: "playing",
//     timestamp: new Date().toISOString(),
//     test: true
//   };
  
//   try {
//     await sendToWebhook(url, testData);
//     sendResponse({ success: true, message: 'Webhook test successful!' });
//   } catch (error) {
//     sendResponse({ success: false, message: error.message });
//   }
// }
async function testWebhook(url, data) {
  const payload = {
    content: `🎵 **lalala** by *artistso*\n🎧 Album: *albumso*\n⏱️ durationso`
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
}
