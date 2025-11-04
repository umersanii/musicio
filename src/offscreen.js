console.log("MusicIO: Offscreen context started");

// Listen for messages from background
chrome.runtime.onMessage.addListener(async (message) => {
  if (message.type === "SEND_TO_DISCORD") {
    const webhookUrl = message.webhookUrl;
    const payload = message.payload;

    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      console.log("MusicIO: Sent to Discord (offscreen):", res.status);
    } catch (e) {
      console.error("MusicIO: Failed to send to Discord:", e);
    }
  }
});
