import hashlib
import time
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request, send_from_directory

app = Flask(__name__, template_folder='templates', static_folder='static')

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# Simple in-memory cache
# TTL: 10 minutes (600 seconds)
CACHE_TTL = 600
cache = {
    "data": None,
    "last_fetched": 0
}

def parse_release_notes():
    headers = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    
    # Fetch using requests to avoid cert verify errors on standard macOS Python setup
    response = requests.get(FEED_URL, headers=headers, timeout=15)
    response.raise_for_status()
    
    # Parse XML feed content
    feed = feedparser.parse(response.text)
    
    updates = []
    for entry in feed.entries:
        date_str = entry.title  # Date of the release note, e.g. "June 17, 2026"
        
        # Get content
        content_html = ""
        if hasattr(entry, 'summary'):
            content_html = entry.summary
        elif hasattr(entry, 'content') and len(entry.content) > 0:
            content_html = entry.content[0].value
            
        if not content_html:
            continue
            
        # Parse the HTML content using BeautifulSoup
        soup = BeautifulSoup(content_html, 'html.parser')
        
        # Initialize parsing variables
        current_type = 'Update'
        current_elements = []
        
        def add_update(update_type, elements):
            if not elements:
                return
            
            # Reconstruct HTML block
            html_content = "".join(str(el) for el in elements).strip()
            if not html_content:
                return
                
            # Create text representation for Tweet draft
            temp_soup = BeautifulSoup(html_content, 'html.parser')
            raw_text = temp_soup.get_text()
            
            # Normalize whitespace
            clean_text = " ".join(raw_text.split())
            
            # Generate a stable unique ID based on date, type, and text content hash
            hasher = hashlib.md5()
            hasher.update(f"{date_str}_{update_type}_{clean_text[:100]}".encode('utf-8'))
            update_id = hasher.hexdigest()
            
            updates.append({
                "id": update_id,
                "date": date_str,
                "type": update_type.capitalize(),
                "html": html_content,
                "text": clean_text
            })

        # Sift through children elements to partition on h2/h3 headings
        for child in soup.contents:
            if child.name in ['h1', 'h2', 'h3', 'h4']:
                add_update(current_type, current_elements)
                current_type = child.get_text().strip()
                current_elements = []
            else:
                current_elements.append(child)
                
        # Append the final block
        add_update(current_type, current_elements)
        
    return updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    now = time.time()
    
    # Return cached data if valid and refresh is not forced
    if cache["data"] is not None and (now - cache["last_fetched"]) < CACHE_TTL and not force_refresh:
        return jsonify({
            "status": "success",
            "source": "cache",
            "last_fetched": cache["last_fetched"],
            "data": cache["data"]
        })
        
    try:
        data = parse_release_notes()
        cache["data"] = data
        cache["last_fetched"] = now
        return jsonify({
            "status": "success",
            "source": "network",
            "last_fetched": now,
            "data": data
        })
    except Exception as e:
        # If fetch fails and we have cached data, return it as fallback
        if cache["data"] is not None:
            return jsonify({
                "status": "partial_success",
                "source": "cache_fallback",
                "last_fetched": cache["last_fetched"],
                "error": str(e),
                "data": cache["data"]
            })
        return jsonify({
            "status": "error",
            "message": "Failed to retrieve release notes feed.",
            "details": str(e)
        }), 500

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
