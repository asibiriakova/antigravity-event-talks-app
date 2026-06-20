# BigQuery Release Notes Explorer & Social Share

A responsive, glassmorphic web application built with Python Flask and plain vanilla HTML, CSS, and JavaScript. It fetches, parses, caches, and presents Google Cloud BigQuery release notes in a clean update card interface, with built-in drafting tools to share specific release updates directly on X (Twitter).

---

## ✨ Features

- **Granular Parsing**: Decomposes daily feed logs into distinct update cards categorized as **Feature**, **Issue**, **Announcement**, **Deprecated**, or **Changed**.
- **Real-Time Filtering**: Search notes dynamically by keywords, date, or category filters.
- **Twitter/X Share Modal**: Draft custom posts for selected updates. Includes word-boundary truncation to fit the 280-character limit, an active character counter, and a link/hashtag template.
- **Intelligent Caching**: Local memory cache saves feed content for 10 minutes to minimize latency and prevent feed rate limits.
- **Manual Cache Bypass**: Refresh button with spinner animations forces a live fetch to update the local cache immediately.
- **Glassmorphism Theme**: Dark mode aesthetic with custom loading skeletons and starting-style popover animations.

---

## 🛠️ Tech Stack

- **Backend**: Python 3.7+, Flask, requests, feedparser, BeautifulSoup4
- **Frontend**: Vanilla HTML5, Vanilla CSS3 (Variables, Backdrop Filters, Flexbox/Grid, starting-styles), Vanilla JS (Debounced search, dialog polyfill, Web Intents)

---

## 🚀 Installation & Running Locally

Follow these steps to run the application on your computer:

### 1. Prerequisites
Ensure you have Python 3.7 or higher installed on your system.

### 2. Navigate to the Directory
```bash
cd bq-releases-notes
```

### 3. Create and Activate Virtual Environment
```bash
# Create environment
python3 -m venv venv

# Activate environment (macOS/Linux)
source venv/bin/activate

# Activate environment (Windows)
# venv\Scripts\activate
```

### 4. Install Dependencies
```bash
pip install -r requirements.txt
```

### 5. Start the Server
```bash
python app.py
```

The application will start running on **[http://127.0.0.1:5000](http://127.0.0.1:5000)**. Open this address in your web browser.

---

## 📂 Project Structure

- `app.py`: Main Flask application handling endpoint serving, XML feed fetching, and HTML parsing.
- `requirements.txt`: Project dependencies list.
- `templates/index.html`: Web layout template.
- `static/style.css`: Glassmorphic styling sheet.
- `static/app.js`: Front-end state, event listeners, and API integration.
- `.gitignore`: Configured to exclude bytecode, environments, and editor configurations.

---

## 🔗 Repository
This project is connected and tracked on GitHub at:
[https://github.com/asibiriakova/antigravity-event-talks-app](https://github.com/asibiriakova/antigravity-event-talks-app)
