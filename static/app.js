// State Management
let allReleases = [];
let filteredReleases = [];
let activeType = 'all';
let searchQuery = '';
let selectedNoteId = null;

// DOM Elements
const refreshBtn = document.getElementById('refreshBtn');
const retryBtn = document.getElementById('retryBtn');
const searchInput = document.getElementById('searchInput');
const typeFilters = document.getElementById('typeFilters');
const showingCount = document.getElementById('showingCount');
const cacheStatus = document.getElementById('cacheStatus');

const loadingState = document.getElementById('loadingState');
const notesContainer = document.getElementById('notesContainer');
const emptyState = document.getElementById('emptyState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');

// Dialog Elements
const tweetDialog = document.getElementById('tweetDialog');
const closeDialogBtn = document.getElementById('closeDialogBtn');
const cancelTweetBtn = document.getElementById('cancelTweetBtn');
const shareTweetBtn = document.getElementById('shareTweetBtn');
const tweetTextArea = document.getElementById('tweetTextArea');
const charCounter = document.getElementById('charCounter');
const charWarning = document.getElementById('charWarning');
const previewBadge = document.getElementById('previewBadge');
const previewDate = document.getElementById('previewDate');
const previewOriginalText = document.getElementById('previewOriginalText');

// Init
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  fetchReleases(false);
  setupDialogPolyfill();
});

// Setup Events
function setupEventListeners() {
  refreshBtn.addEventListener('click', () => fetchReleases(true));
  retryBtn.addEventListener('click', () => fetchReleases(true));
  
  // Debounced Search
  let searchTimeout;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      searchQuery = e.target.value.toLowerCase().trim();
      applyFilters();
    }, 200);
  });

  // Filter Buttons
  typeFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('.badge-filter');
    if (!btn) return;
    
    // Toggle active classes
    document.querySelectorAll('.badge-filter').forEach(el => el.classList.remove('active'));
    btn.classList.add('active');
    
    activeType = btn.dataset.type;
    applyFilters();
  });

  // Dialog Action Events
  closeDialogBtn.addEventListener('click', () => tweetDialog.close());
  cancelTweetBtn.addEventListener('click', () => tweetDialog.close());
  
  tweetTextArea.addEventListener('input', handleTextAreaInput);
  
  shareTweetBtn.addEventListener('click', (e) => {
    const text = tweetTextArea.value;
    shareTweetBtn.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    tweetDialog.close();
  });
}

// Fetch from Endpoint
async function fetchReleases(forceRefresh = false) {
  setLoading(true);
  try {
    const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
    const response = await fetch(url);
    const result = await response.json();
    
    if (result.status === 'success' || result.status === 'partial_success') {
      allReleases = result.data;
      updateCacheStatus(result.source, result.last_fetched);
      applyFilters();
    } else {
      showError(result.message || 'An error occurred while fetching release notes.');
    }
  } catch (err) {
    showError('Could not reach the server. Please check that the Flask backend is running.');
  } finally {
    setLoading(false);
  }
}

// UI State Toggles
function setLoading(isLoading) {
  if (isLoading) {
    refreshBtn.classList.add('loading');
    refreshBtn.disabled = true;
    loadingState.classList.remove('hidden');
    notesContainer.classList.add('hidden');
    emptyState.classList.add('hidden');
    errorState.classList.add('hidden');
  } else {
    refreshBtn.classList.remove('loading');
    refreshBtn.disabled = false;
    loadingState.classList.add('hidden');
  }
}

function showError(msg) {
  errorMessage.textContent = msg;
  errorState.classList.remove('hidden');
  notesContainer.classList.add('hidden');
  emptyState.classList.add('hidden');
  showingCount.textContent = 'Showing 0 updates';
}

function updateCacheStatus(source, timestamp) {
  const formattedTime = new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  
  if (source === 'network') {
    cacheStatus.className = 'status-badge status-live';
    cacheStatus.textContent = `Live Feed (Updated ${formattedTime})`;
  } else {
    cacheStatus.className = 'status-badge status-syncing';
    cacheStatus.textContent = `Cached (Saved ${formattedTime})`;
  }
}

// Apply Search & Type Filters
function applyFilters() {
  filteredReleases = allReleases.filter(note => {
    const matchesType = activeType === 'all' || note.type.toLowerCase() === activeType;
    const matchesSearch = searchQuery === '' || 
      note.text.toLowerCase().includes(searchQuery) || 
      note.type.toLowerCase().includes(searchQuery) ||
      note.date.toLowerCase().includes(searchQuery);
    
    return matchesType && matchesSearch;
  });
  
  renderCards();
}

// Render release card list
function renderCards() {
  notesContainer.innerHTML = '';
  
  if (filteredReleases.length === 0) {
    notesContainer.classList.add('hidden');
    emptyState.classList.remove('hidden');
    showingCount.textContent = 'Showing 0 updates';
    return;
  }
  
  emptyState.classList.add('hidden');
  notesContainer.classList.remove('hidden');
  showingCount.textContent = `Showing ${filteredReleases.length} update${filteredReleases.length !== 1 ? 's' : ''}`;
  
  filteredReleases.forEach(note => {
    const card = document.createElement('article');
    const typeLower = note.type.toLowerCase();
    
    card.className = `release-card type-${typeLower}`;
    if (note.id === selectedNoteId) {
      card.classList.add('selected');
    }
    card.dataset.id = note.id;
    card.setAttribute('aria-label', `${note.type} update on ${note.date}`);
    
    // Header
    const cardHeader = document.createElement('header');
    cardHeader.className = 'card-header';
    
    const cardMeta = document.createElement('div');
    cardMeta.className = 'card-meta';
    
    const typeBadge = document.createElement('span');
    typeBadge.className = `badge badge-${typeLower}`;
    typeBadge.textContent = note.type;
    
    const dateSpan = document.createElement('span');
    dateSpan.className = 'card-date';
    dateSpan.textContent = note.date;
    
    cardMeta.appendChild(typeBadge);
    cardMeta.appendChild(dateSpan);
    
    const tweetIndicator = document.createElement('div');
    tweetIndicator.className = 'card-tweet-indicator';
    tweetIndicator.innerHTML = `
      <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    `;
    
    cardHeader.appendChild(cardMeta);
    cardHeader.appendChild(tweetIndicator);
    
    // Body
    const cardBody = document.createElement('div');
    cardBody.className = 'card-body';
    cardBody.innerHTML = note.html;
    
    // Footer
    const cardFooter = document.createElement('footer');
    cardFooter.className = 'card-footer';
    
    const selectBtn = document.createElement('button');
    selectBtn.className = 'btn btn-secondary';
    selectBtn.innerHTML = `
      <svg class="icon" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
      <span>Tweet Update</span>
    `;
    
    selectBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Avoid triggering card selection
      openComposer(note);
    });
    
    cardFooter.appendChild(selectBtn);
    
    card.appendChild(cardHeader);
    card.appendChild(cardBody);
    card.appendChild(cardFooter);
    
    // Card Click Selection
    card.addEventListener('click', () => {
      selectCard(note.id);
    });
    
    notesContainer.appendChild(card);
  });
}

// Highlight card selection
function selectCard(noteId) {
  const cards = document.querySelectorAll('.release-card');
  cards.forEach(card => {
    if (card.dataset.id === noteId) {
      if (card.classList.contains('selected')) {
        card.classList.remove('selected');
        selectedNoteId = null;
      } else {
        card.classList.add('selected');
        selectedNoteId = noteId;
      }
    } else {
      card.classList.remove('selected');
    }
  });
}

// Format the date for the Tweet preview ("June 17, 2026" -> "Jun 17")
function formatDateForTweet(dateStr) {
  const months = {
    "January": "Jan", "February": "Feb", "March": "Mar", "April": "Apr", "May": "May", "June": "Jun",
    "July": "Jul", "August": "Aug", "September": "Sep", "October": "Oct", "November": "Nov", "December": "Dec"
  };
  const parts = dateStr.split(' ');
  if (parts.length >= 2) {
    const month = months[parts[0]] || parts[0].substring(0, 3);
    const day = parts[1].replace(',', '');
    return `${month} ${day}`;
  }
  return dateStr;
}

// Generate the initial draft text of the tweet
function draftTweet(note) {
  const typeLabel = note.type || "Update";
  const prefix = `[BigQuery ${typeLabel}] ${formatDateForTweet(note.date)}: `;
  
  // Custom URL structure pointing to official docs, and hashtags
  const suffix = `\n\nRelease notes details: https://cloud.google.com/bigquery/docs/release-notes #GoogleCloud #BigQuery`;
  
  // 280 characters limit
  const maxAvailable = 280 - prefix.length - suffix.length;
  
  let bodyText = note.text;
  if (bodyText.length > maxAvailable) {
    bodyText = bodyText.substring(0, maxAvailable - 3);
    // Truncate at word boundary if possible
    const lastSpace = bodyText.lastIndexOf(' ');
    if (lastSpace > maxAvailable * 0.7) {
      bodyText = bodyText.substring(0, lastSpace);
    }
    bodyText += '...';
  }
  
  return `${prefix}${bodyText}${suffix}`;
}

// Open Composer Dialog
function openComposer(note) {
  // Pre-fill dialog info
  const lowerType = note.type.toLowerCase();
  previewBadge.className = `badge badge-${lowerType}`;
  previewBadge.textContent = note.type;
  previewDate.textContent = note.date;
  previewOriginalText.textContent = note.text;
  
  // Pre-fill Composer text
  const initialTweet = draftTweet(note);
  tweetTextArea.value = initialTweet;
  
  // Select card visually in background
  selectCard(note.id);
  selectedNoteId = note.id;
  
  // Show dialog
  tweetDialog.showModal();
  handleTextAreaInput();
}

// Textarea character count management
function handleTextAreaInput() {
  const currentLength = tweetTextArea.value.length;
  charCounter.textContent = `${currentLength} / 280`;
  
  // Style warning triggers
  if (currentLength > 280) {
    charCounter.className = 'char-counter danger';
    charWarning.classList.remove('hidden');
    shareTweetBtn.classList.add('disabled');
    shareTweetBtn.style.pointerEvents = 'none';
  } else if (currentLength > 250) {
    charCounter.className = 'char-counter warning';
    charWarning.classList.add('hidden');
    shareTweetBtn.classList.remove('disabled');
    shareTweetBtn.style.pointerEvents = 'auto';
  } else {
    charCounter.className = 'char-counter';
    charWarning.classList.add('hidden');
    shareTweetBtn.classList.remove('disabled');
    shareTweetBtn.style.pointerEvents = 'auto';
  }
}

// Safe Backdrop Click light-dismiss support for safari/firefox fallback
function setupDialogPolyfill() {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    tweetDialog.addEventListener('click', (event) => {
      if (event.target !== tweetDialog) return;
      
      const rect = tweetDialog.getBoundingClientRect();
      const isDialogContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      
      if (isDialogContent) return;
      
      tweetDialog.close();
    });
  }
}
