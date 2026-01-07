// Content script - runs on the page to capture screenshots

let isProcessing = false;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'startCapture' && !isProcessing) {
    captureAllScreenshots().then(result => {
      sendResponse(result);
    }).catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }
});

// Helper to format timestamp
function getTimestamp() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${year}${month}${day}_${hours}${minutes}${seconds}`;
}

async function captureAllScreenshots() {
  isProcessing = true;

  try {
    console.log('[CDAC Screenshot] Starting capture...');

    // Find the questions container with question numbers
    const questionsContainer = document.querySelector('.questions-container');

    if (!questionsContainer) {
      isProcessing = false;
      return { success: false, error: 'No .questions-container found' };
    }

    // Get all question number buttons
    const questionButtons = Array.from(questionsContainer.querySelectorAll('.question')).filter(q => {
      const num = parseInt(q.textContent.trim());
      return !isNaN(num);
    });

    console.log(`[CDAC Screenshot] Found ${questionButtons.length} question buttons`);

    if (questionButtons.length === 0) {
      isProcessing = false;
      return { success: false, error: 'No question buttons found' };
    }

    // Send initial count
    chrome.runtime.sendMessage({
      action: 'updateProgress',
      current: 0,
      total: questionButtons.length
    });

    let capturedCount = 0;
    const timestamp = getTimestamp();

    for (let i = 0; i < questionButtons.length; i++) {
      const questionBtn = questionButtons[i];

      // Click the question number to load that question
      console.log(`[CDAC Screenshot] Clicking question ${i + 1}`);
      questionBtn.click();
      await sleep(2000); // Wait longer for content to load

      // Find and click "Show Explanation" - target the specific structure
      let clicked = false;

      // Wait and retry multiple times to find the button
      for (let attempt = 0; attempt < 5 && !clicked; attempt++) {
        await sleep(500);

        // Target: <a class="rbt-moderbt-btn"><span class="moderbt-btn-text">Show Explanation</span></a>
        const showExplanationLink = document.querySelector('a.rbt-moderbt-btn span.moderbt-btn-text');

        if (showExplanationLink) {
          const text = (showExplanationLink.textContent || '').trim();
          console.log(`[CDAC Screenshot] Found rbt-moderbt-btn with text: "${text}"`);

          if (text === 'Show Explanation' || text.includes('Show Explanation')) {
            // Get the parent <a> tag
            const linkElement = showExplanationLink.closest('a.rbt-moderbt-btn');
            if (linkElement) {
              console.log(`[CDAC Screenshot] Clicking rbt-moderbt-btn link (attempt ${attempt + 1})`);
              linkElement.click();
              clicked = true;
              break;
            }
          }
        }

        // Fallback: Look for any span with moderbt-btn-text
        const allModerbtSpans = document.querySelectorAll('span.moderbt-btn-text');
        console.log(`[CDAC Screenshot] Found ${allModerbtSpans.length} spans with moderbt-btn-text class`);

        for (const span of allModerbtSpans) {
          const text = (span.textContent || '').trim();
          console.log(`[CDAC Screenshot] moderbt-btn-text text: "${text}"`);

          if (text === 'Show Explanation' || text.includes('Show Explanation')) {
            // Get parent <a> tag
            const linkElement = span.closest('a');
            if (linkElement) {
              console.log(`[CDAC Screenshot] Clicking parent link element`);
              linkElement.click();
              clicked = true;
              break;
            }
          }
        }
      }

      if (clicked) {
        console.log(`[CDAC Screenshot] Show Explanation clicked for question ${i + 1}`);
        await sleep(1500); // Wait for explanation to appear
      }

      // CAPTURE: Use rbt-dashboard-content as specified by user
      let contentArea = document.querySelector('.rbt-dashboard-content');

      if (!contentArea) {
        // Fallback selectors
        contentArea = document.querySelector('.question-content, .question-detail, .quiz-question, [class*="question-content"]');
      }

      if (!contentArea) {
        // Last resort - find a large content area
        const allDivs = document.querySelectorAll('div, section, article, ion-content');
        for (const div of allDivs) {
          const rect = div.getBoundingClientRect();
          const classes = Array.from(div.classList || []).join(' ');
          if (!classes.includes('questions-container') &&
              rect.height > 300 && rect.width > 400) {
            contentArea = div;
            break;
          }
        }
      }

      console.log(`[CDAC Screenshot] Capturing:`, contentArea?.className || contentArea?.tagName);

      if (contentArea) {
        try {
          // Scroll the content into view first
          contentArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
          await sleep(500);

          const canvas = await html2canvas(contentArea, {
            scale: 1.5,
            useCORS: true,
            allowTaint: true,
            backgroundColor: '#ffffff',
            logging: true,
            windowWidth: contentArea.scrollWidth,
            windowHeight: contentArea.scrollHeight,
            x: 0,
            y: 0,
            width: contentArea.scrollWidth,
            height: contentArea.scrollHeight,
            onclone: (clonedDoc, clonedElement) => {
              console.log('[CDAC Screenshot] Clone created');
              // Make sure everything is visible
              const allElements = clonedDoc.querySelectorAll('*');
              allElements.forEach(el => {
                if (el.style.display === 'none') {
                  el.style.display = 'block';
                }
                if (el.style.visibility === 'hidden') {
                  el.style.visibility = 'visible';
                }
                if (el.style.opacity === '0') {
                  el.style.opacity = '1';
                }
              });
            }
          });

          console.log('[CDAC Screenshot] Canvas created, size:', canvas.width, 'x', canvas.height);

          // Try to get the blob first (more reliable)
          canvas.toBlob(async (blob) => {
            if (!blob) {
              console.error('[CDAC Screenshot] Failed to create blob');
              // Fallback to dataURL
              const dataUrl = canvas.toDataURL('image/png');
              downloadImage(dataUrl, `question_${i + 1}_${timestamp}.png`);
              return;
            }

            console.log('[CDAC Screenshot] Blob created, size:', blob.size, 'bytes');

            if (blob.size < 1000) {
              console.warn('[CDAC Screenshot] Blob too small, might be corrupted');
            }

            const url = URL.createObjectURL(blob);
            downloadImage(url, `question_${i + 1}_${timestamp}.png`);
            setTimeout(() => URL.revokeObjectURL(url), 1000);

            capturedCount++;
            chrome.runtime.sendMessage({
              action: 'updateProgress',
              current: capturedCount,
              total: questionButtons.length
            });
          }, 'image/png');

        } catch (captureError) {
          console.error('[CDAC Screenshot] Error capturing:', captureError);
        }
      } else {
        console.error('[CDAC Screenshot] No content area found to capture');
      }

      await sleep(1000); // Wait between captures
    }

    // Final message
    chrome.runtime.sendMessage({
      action: 'captureComplete',
      count: capturedCount
    });

    isProcessing = false;
    return { success: true, count: capturedCount };

  } catch (error) {
    console.error('[CDAC Screenshot] Error:', error);
    isProcessing = false;
    chrome.runtime.sendMessage({
      action: 'captureError',
      error: error.message
    });
    return { success: false, error: error.message };
  }
}

function downloadImage(url, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  console.log(`[CDAC Screenshot] Download triggered: ${filename}`);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
