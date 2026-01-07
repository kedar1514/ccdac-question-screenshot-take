document.addEventListener('DOMContentLoaded', function() {
  const startBtn = document.getElementById('startBtn');
  const status = document.getElementById('status');
  const progress = document.getElementById('progress');
  const progressBar = document.getElementById('progressBar');
  const count = document.getElementById('count');

  function showStatus(message, type) {
    status.textContent = message;
    status.className = `status ${type}`;
  }

  function updateProgress(current, total) {
    const percentage = total > 0 ? (current / total) * 100 : 0;
    progressBar.style.width = `${percentage}%`;
    count.textContent = `${current} / ${total}`;
  }

  startBtn.addEventListener('click', async function() {
    startBtn.disabled = true;
    showStatus('Starting...', 'info');
    progress.style.display = 'block';

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      // Send message to content script
      chrome.tabs.sendMessage(tab.id, { action: 'startCapture' }, async function(response) {
        if (chrome.runtime.lastError) {
          showStatus('Error: Please refresh the page and try again', 'error');
          startBtn.disabled = false;
          return;
        }

        if (response && response.success) {
          showStatus(`Completed! Captured ${response.count} screenshots`, 'success');
          updateProgress(response.count, response.count);
        } else {
          showStatus('No questions found or an error occurred', 'error');
        }

        startBtn.disabled = false;
      });

      // Listen for progress updates
      chrome.runtime.onMessage.addListener(function listener(request, sender, sendResponse) {
        if (request.action === 'updateProgress') {
          updateProgress(request.current, request.total);
          showStatus(`Capturing screenshot ${request.current} of ${request.total}...`, 'info');
        } else if (request.action === 'captureComplete') {
          showStatus(`Completed! Captured ${request.count} screenshots`, 'success');
          chrome.runtime.onMessage.removeListener(listener);
        } else if (request.action === 'captureError') {
          showStatus(`Error: ${request.error}`, 'error');
          chrome.runtime.onMessage.removeListener(listener);
        }
      });

    } catch (error) {
      showStatus(`Error: ${error.message}`, 'error');
      startBtn.disabled = false;
    }
  });
});
