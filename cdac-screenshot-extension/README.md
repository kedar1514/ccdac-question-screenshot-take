# CDAC Question Screenshot Extension

A Chrome extension that automatically captures screenshots of questions with their explanations from ccatpreparation.com

## Features

- Automatically finds all "Show Explanation" buttons on the page
- Clicks each button to reveal the explanation
- Captures a screenshot of each question with its explanation
- Saves screenshots as PNG files

## Installation

### Step 1: Create Icons

1. Open `create-icons.html` in your browser
2. Click "Create Icons" button
3. Save the downloaded icon files (icon16.png, icon48.png, icon128.png) to this extension folder

### Step 2: Install in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select this extension folder

## How to Use

1. Go to a CDAC practice test page on ccatpreparation.com
2. Click the extension icon in your browser toolbar
3. Click "Start Capturing"
4. Wait for the extension to process all questions
5. Screenshots will be automatically downloaded to your Downloads folder

## Files Structure

```
cdac-screenshot-extension/
├── manifest.json          # Extension configuration
├── popup.html             # Popup UI
├── popup.js               # Popup logic
├── content.js             # Main screenshot logic
├── background.js          # Service worker
├── create-icons.html      # Icon generator
├── icon16.png             # (generated) 16x16 icon
├── icon48.png             # (generated) 48x48 icon
└── icon128.png            # (generated) 128x128 icon
```

## Troubleshooting

**Extension not working?**
- Refresh the page after installing
- Make sure you're on ccatpreparation.com
- Check the browser console for errors

**Screenshots not downloading?**
- Check if Chrome allows downloads from this extension
- Check your Downloads folder

**Can't find "Show Explanation" buttons?**
- Make sure the page has fully loaded
- The extension looks for buttons with text containing "explanation"
