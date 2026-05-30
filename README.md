# Email & Phone Scraper Extension

A browser extension for Chrome/Firefox (Manifest V3) that scrapes a webpage for email addresses, phone numbers, links, and images. It includes built-in copy/export actions and optional page highlighting for matched results.

## Features

- **Page scraping**: Extract emails and phone numbers from visible text, `mailto:` links, `tel:` links, metadata, and JSON-LD.
- **Multi-tab scrape**: Scrape all open tabs in the current window and merge unique results.
- **Export**: Download extracted data as CSV or JSON.
- **Copy**: Copy emails, phones, or links to clipboard.
- **Highlight**: Highlight matched email and phone text directly on the active webpage.
- **Image discovery**: Find images on the page, preview thumbnails, open, and download single or bulk images.
- **Filtering**: Filter emails by domain and phone numbers by prefix before exporting or highlighting.

## Installation

### Chrome / Edge

1. Open `chrome://extensions/` or `edge://extensions/`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Choose the `email-phone-scraper-extension` folder.

### Firefox

1. Open `about:debugging`.
2. Select **This Firefox**.
3. Click **Load Temporary Add-on**.
4. Select the `manifest.json` file from this folder.

## Usage

1. Open a webpage you want to inspect.
2. Click the extension icon in the browser toolbar.
3. Use the **Contacts** tab to scrape emails, phones, and links.
4. Use the **Images** tab to locate and download page images.
5. Export results to CSV or JSON, or copy items to the clipboard.

## Permissions

This extension requires the following permissions in `manifest.json`:

- `activeTab` — interact with the currently active tab.
- `scripting` — inject scraping code into webpages.
- `tabs` — query open browser tabs for multi-tab scraping.
- `downloads` — save exported files and downloaded images.
- `host_permissions` for `<all_urls>` — access page content on allowed websites.

## Security & Privacy

- This project does not contain any hard-coded API keys, passwords, tokens, or other credentials.
- No scraped data is sent to any external server; exports and copies happen locally in your browser.
- The extension can only operate on pages where the browser allows content scripts, so it cannot scrape internal browser pages like `chrome://` or restricted extension pages.
- Because it requests `<all_urls>`, it has broad page access; only install it if you trust the extension and understand it may see page content while active.

## Notes

- Scraping results depend on page content and may miss obfuscated or dynamically loaded data.
- Use this extension only on pages you are permitted to scan. Respect website terms of service and privacy regulations.
- If you want to publish this on GitHub, include this README and keep the code open source for transparency.
