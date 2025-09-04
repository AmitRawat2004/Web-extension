# Quick Summarizer Chrome Extension

Quick Summarizer is a Chrome extension that summarizes the main content of any web page using either a built-in algorithm or OpenAI's GPT API for high-quality AI-powered summaries. It features ad filtering, subject highlighting, and a beautiful, modern popup UI.

## Features
- Summarize the main content of any web page in one click
- AI-powered summaries using OpenAI (optional, requires API key)
- Highlights main subject/topic in the summary
- Filters out ad-like and unrelated sentences
- Customizable number of summary sentences
- Clean, modern popup and options UI
- Context menu and keyboard shortcut support

## Installation
1. Clone or download this repository.
2. Open Chrome and go to `chrome://extensions`.
3. Enable "Developer mode" (top right).
4. Click "Load unpacked" and select the `Web-extension` folder.

## Usage
- Click the extension icon to open the popup.
- (Optional) Enter a subject/topic to highlight in the summary.
- Click "Summarize Page" to generate a summary.
- To use AI-powered summaries, go to the extension's options page and enter your OpenAI API key.

## Options
- Set the maximum number of sentences for the summary.
- Enter your OpenAI API key for AI-powered summaries (your key is stored locally and never uploaded).

## Security
- **Never commit your API key to GitHub.**
- The extension stores your key only in Chrome's local storage.

## File Structure
- `manifest.json` — Chrome extension manifest
- `background.js` — Context menu and background logic
- `content.js` — Summarization logic (AI and local)
- `popup.html`, `popup.js`, `popup.css` — Popup UI
- `options.html`, `options.js` — Options/settings UI
- `icons/` — Extension icons

## License
MIT
