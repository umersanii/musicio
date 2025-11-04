// Popup script for settings UI

document.addEventListener('DOMContentLoaded', () => {
  const webhookUrlInput = document.getElementById('webhookUrl');
  const saveBtn = document.getElementById('saveBtn');
  const testBtn = document.getElementById('testBtn');
  const statusDiv = document.getElementById('status');
  
  // Load saved webhook URL
  chrome.storage.sync.get(['webhookUrl'], (result) => {
    if (result.webhookUrl) {
      webhookUrlInput.value = result.webhookUrl;
    }
  });
  
  // Save webhook URL
  saveBtn.addEventListener('click', () => {
    const webhookUrl = webhookUrlInput.value.trim();
    
    if (!webhookUrl) {
      showStatus('Please enter a webhook URL', 'error');
      return;
    }
    
    if (!isValidUrl(webhookUrl)) {
      showStatus('Please enter a valid URL', 'error');
      return;
    }
    
    chrome.storage.sync.set({ webhookUrl }, () => {
      showStatus('Webhook URL saved successfully!', 'success');
    });
  });
  
  // Test webhook
  testBtn.addEventListener('click', () => {
    const webhookUrl = webhookUrlInput.value.trim();
    
    if (!webhookUrl) {
      showStatus('Please enter a webhook URL first', 'error');
      return;
    }
    
    if (!isValidUrl(webhookUrl)) {
      showStatus('Please enter a valid URL', 'error');
      return;
    }
    
    showStatus('Testing webhook...', 'info');
    
    chrome.runtime.sendMessage({
      type: 'TEST_WEBHOOK',
      webhookUrl: webhookUrl
    }, (response) => {
      if (response && response.success) {
        showStatus('Webhook test successful! ✓', 'success');
      } else {
        showStatus(`Webhook test failed: ${response?.message || 'Unknown error'}`, 'error');
      }
    });
  });
  
  // Helper function to show status messages
  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.style.display = 'block';
    
    if (type === 'success') {
      setTimeout(() => {
        statusDiv.style.display = 'none';
      }, 3000);
    }
  }
  
  // Helper function to validate URL
  function isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch (_) {
      return false;
    }
  }
});
