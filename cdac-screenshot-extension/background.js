// Background service worker - handles downloads without prompts

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'downloadImage') {
    // Convert data URL to blob for cleaner download
    fetch(request.dataUrl)
      .then(res => res.blob())
      .then(blob => {
        const url = URL.createObjectURL(blob);
        chrome.downloads.download({
          url: url,
          filename: request.filename,
          saveAs: false  // Skip "save as" dialog - auto-save to Downloads
        }, (downloadId) => {
          URL.revokeObjectURL(url);
          sendResponse({ success: true, downloadId });
        });
      })
      .catch(err => {
        console.error('Download error:', err);
        sendResponse({ success: false, error: err.message });
      });
    return true; // Keep message channel open
  }
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('CDAC Screenshot Extension installed');
});
