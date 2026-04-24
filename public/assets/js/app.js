document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNavbar();
});

// Theme Management
function initTheme() {
  // Default to dark mode as requested
  const savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  // Expose toggle function globally
  window.toggleTheme = function() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon();
  };

  updateThemeIcon();
}

function updateThemeIcon() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  btn.innerHTML = isDark ? '☀️' : '🌙';
}

// Navbar Mobile Toggle
function initNavbar() {
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('nav-links');
  
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      navLinks.classList.toggle('show');
    });
  }

  // Active link highlighting
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const links = document.querySelectorAll('.nav-links a');
  links.forEach(link => {
    if (link.getAttribute('href') === currentPath) {
      link.classList.add('active');
    }
  });
}

// Shared Utility: Badge Class based on Availability
function getAvailabilityBadgeClass(status) {
  switch(status.toLowerCase()) {
    case 'available': return 'badge-available';
    case 'limited': return 'badge-limited';
    case 'sold out': return 'badge-sold-out';
    default: return 'badge-available';
  }
}

// ================================
// ⭐ STAR RENDERING
// ================================

/**
 * Render star icons based on average rating.
 * Returns HTML string with filled, half, and empty stars.
 */
function renderStars(average) {
  let html = '<span class="rating-stars">';
  const rounded = Math.round(average * 2) / 2; // round to nearest 0.5
  for (let i = 1; i <= 5; i++) {
    if (i <= Math.floor(rounded)) {
      html += '<span class="star-icon filled">★</span>';
    } else if (i === Math.ceil(rounded) && rounded % 1 !== 0) {
      html += '<span class="star-icon half">★</span>';
    } else {
      html += '<span class="star-icon empty">☆</span>';
    }
  }
  html += '</span>';
  return html;
}

// Shared Utility: Render a Mess Card (with rating)
function createMessCardHTML(mess) {
  const badgeClass = getAvailabilityBadgeClass(mess.availability);
  const avg = mess.ratingAvg !== undefined ? mess.ratingAvg : (mess.rating || 0);
  const count = mess.ratingCount !== undefined ? mess.ratingCount : 0;
  const escapedName = (mess.name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');

  return `
    <div class="card glass animate-fade-in" data-mess-name="${mess.name}">
      <img src="${mess.image}" alt="${mess.name}" style="width:100%; height:200px; object-fit:cover;">
      <div style="padding: 1.5rem; flex: 1; display:flex; flex-direction:column;">
        <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom: 0.5rem;">
          <h3 style="margin-bottom: 0;">${mess.name}</h3>
          <span class="badge ${badgeClass}">${mess.availability}</span>
        </div>
        <p style="color: var(--text-secondary); margin-bottom: 0.5rem; font-size:0.9rem;">
          📍 ${mess.location} • 🍽️ ${mess.type}
        </p>
        <div class="rating-display" style="margin-bottom: 0.75rem;" id="rating-${mess.id}">
          ${renderStars(avg)}
          <span class="rating-avg">${avg > 0 ? avg.toFixed(1) : '—'}/5</span>
          <span class="rating-count">(${count} ${count === 1 ? 'rating' : 'ratings'})</span>
          <button class="rate-btn" onclick="openRatingModal('${escapedName}')">⭐ Rate</button>
        </div>
        <p style="font-size: 0.9rem; margin-bottom: 0.5rem;"><strong>Lunch:</strong> ${mess.lunch.substring(0, 40)}...</p>
        <div style="margin-top:auto; padding-top: 1rem;">
          <a href="menu.html?id=${mess.id}" class="btn btn-primary" style="width:100%;">View Details</a>
        </div>
      </div>
    </div>
  `;
}

// ================================
// ⭐ RATING MODAL
// ================================

let _selectedRating = 0;
const _ratingLabels = ['', 'Poor 😞', 'Fair 😐', 'Good 🙂', 'Very Good 😄', 'Excellent 🤩'];

/**
 * Injects the rating modal + toast HTML into the page.
 * Call this once from each page's script.
 */
function injectRatingModal() {
  if (document.getElementById('ratingModalOverlay')) return; // already injected

  const modalHTML = `
    <div class="rating-modal-overlay" id="ratingModalOverlay">
      <div class="rating-modal glass">
        <button class="rating-modal-close" onclick="closeRatingModal()" aria-label="Close">&times;</button>
        <h3>Rate This Mess</h3>
        <span class="modal-mess-name" id="modalMessName"></span>
        <div class="rating-input-stars" id="ratingInputStars">
          ${[1,2,3,4,5].map(i => `<button class="star-btn" data-value="${i}" aria-label="${i} star">★</button>`).join('')}
        </div>
        <div class="rating-label" id="ratingLabel">Select a rating</div>
        <button class="rating-submit-btn" id="ratingSubmitBtn" disabled onclick="handleRatingSubmit()">Submit Rating</button>
      </div>
    </div>
    <div class="rating-toast" id="ratingToast"></div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  // Attach star interaction events
  const starsContainer = document.getElementById('ratingInputStars');
  const starBtns = starsContainer.querySelectorAll('.star-btn');

  starBtns.forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      const val = parseInt(btn.dataset.value);
      starBtns.forEach(s => {
        const sv = parseInt(s.dataset.value);
        s.classList.toggle('hover-preview', sv <= val && !s.classList.contains('active'));
      });
      document.getElementById('ratingLabel').textContent = _ratingLabels[val];
    });

    btn.addEventListener('mouseleave', () => {
      starBtns.forEach(s => s.classList.remove('hover-preview'));
      document.getElementById('ratingLabel').textContent =
        _selectedRating > 0 ? _ratingLabels[_selectedRating] : 'Select a rating';
    });

    btn.addEventListener('click', () => {
      _selectedRating = parseInt(btn.dataset.value);
      starBtns.forEach(s => {
        s.classList.toggle('active', parseInt(s.dataset.value) <= _selectedRating);
        s.classList.remove('hover-preview');
      });
      document.getElementById('ratingLabel').textContent = _ratingLabels[_selectedRating];
      document.getElementById('ratingSubmitBtn').disabled = false;
    });
  });

  // Close on overlay click
  document.getElementById('ratingModalOverlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeRatingModal();
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeRatingModal();
  });
}

/**
 * Open the rating modal for a specific mess.
 */
window.openRatingModal = function(messName) {
  injectRatingModal();
  _selectedRating = 0;

  document.getElementById('modalMessName').textContent = messName;
  document.getElementById('ratingModalOverlay').dataset.messName = messName;

  // Reset stars
  const starBtns = document.querySelectorAll('#ratingInputStars .star-btn');
  starBtns.forEach(s => {
    s.classList.remove('active', 'hover-preview');
  });
  document.getElementById('ratingLabel').textContent = 'Select a rating';
  document.getElementById('ratingSubmitBtn').disabled = true;

  document.getElementById('ratingModalOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
};

/**
 * Close the rating modal.
 */
window.closeRatingModal = function() {
  const overlay = document.getElementById('ratingModalOverlay');
  if (overlay) {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
  }
};

/**
 * Handle the submit button click inside the modal.
 * This dispatches a custom event so each page can handle the Firestore call.
 */
window.handleRatingSubmit = function() {
  const messName = document.getElementById('ratingModalOverlay').dataset.messName;
  if (!messName || _selectedRating < 1) return;

  // Dispatch custom event — each page's module script listens for this
  const event = new CustomEvent('messmate-rating-submit', {
    detail: { messName, rating: _selectedRating }
  });
  document.dispatchEvent(event);
};

/**
 * Show a toast notification.
 */
window.showRatingToast = function(message, isError = false) {
  injectRatingModal(); // ensures toast element exists
  const toast = document.getElementById('ratingToast');
  toast.textContent = message;
  toast.className = 'rating-toast ' + (isError ? 'error' : 'success');

  // Trigger reflow for animation
  void toast.offsetWidth;
  toast.classList.add('visible');

  setTimeout(() => {
    toast.classList.remove('visible');
  }, 3000);
};

/**
 * Update the star display for a specific mess card after rating submission.
 */
window.updateCardRating = function(messName, newAvg, newCount) {
  // Update cards on messes/index pages
  const cards = document.querySelectorAll(`[data-mess-name="${messName}"] .rating-display`);
  cards.forEach(container => {
    const escapedName = messName.replace(/'/g, "\\'").replace(/"/g, '&quot;');
    container.innerHTML = `
      ${renderStars(newAvg)}
      <span class="rating-avg">${newAvg.toFixed(1)}/5</span>
      <span class="rating-count">(${newCount} ${newCount === 1 ? 'rating' : 'ratings'})</span>
      <button class="rate-btn" onclick="openRatingModal('${escapedName}')">⭐ Rate</button>
    `;
  });

  // Update menu page rating rows
  const menuRows = document.querySelectorAll(`[data-mess-rating="${messName}"]`);
  menuRows.forEach(row => {
    const escapedName = messName.replace(/'/g, "\\'").replace(/"/g, '&quot;');
    row.innerHTML = `
      <div class="rating-display">
        ${renderStars(newAvg)}
        <span class="rating-avg">${newAvg.toFixed(1)}/5</span>
        <span class="rating-count">(${newCount} ${newCount === 1 ? 'rating' : 'ratings'})</span>
      </div>
      <button class="rate-btn" onclick="openRatingModal('${escapedName}')">⭐ Rate this mess</button>
    `;
  });
};

// Expose renderStars globally for use in menu.html inline script
window.renderStars = renderStars;
