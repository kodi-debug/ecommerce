/*
    script.js - Campus Thrift & Swap Shop

    Features:
    - localStorage-backed inventory (CRUD)
    - Dynamic rendering of item cards into #inventoryGrid
    - Real-time search (title + description)
    - Category filtering (buttons with .filter-btn and data-category)
    - Post Item modal form (creates a form if not present)
    - Event delegation for item actions (edit/delete)
    - AI Category Tagger: rule-based keyword matching (aiCategoryTagger)
    - Analytics persisted for AI usage (getAIAnalytics)

    Usage: include this file in your HTML as script.js. The HTML should have
    elements (if present) that this script will hook into; if the Post Item
    form is missing, the script injects a working one into #postModal.
*/

(function () {
    'use strict';

    // ---------- Storage helpers ----------
    const STORAGE_KEY = 'inventoryItems';
    const AI_STATS_KEY = 'aiAnalytics';
    const DATA_VERSION_KEY = 'appDataVersion';
    const CURRENT_VERSION = '1.1'; // Increment to force sample data reset

    function getItems() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (err) {
            console.error('Failed to parse items from localStorage', err);
            return [];
        }
    }

    function saveItems(items) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }

    // ---------- AI analytics helpers ----------
    function getAIAnalytics() {
        try {
            const raw = JSON.parse(localStorage.getItem(AI_STATS_KEY) || '{}');
            return {
                totalUses: raw.totalUses || 0,
                successful: raw.successful || 0,
                avgConfidence: raw.avgConfidence || 0,
            };
        } catch (err) {
            return { totalUses: 0, successful: 0, avgConfidence: 0 };
        }
    }

    function saveAIAnalytics({ totalUses, successful, avgConfidence }) {
        localStorage.setItem(AI_STATS_KEY, JSON.stringify({ totalUses, successful, avgConfidence }));
    }

    // ---------- Sample data initialization ----------
    function initSampleData() {
        // Check if we need to initialize or upgrade data
        const storedVersion = localStorage.getItem(DATA_VERSION_KEY);
        const hasData = localStorage.getItem(STORAGE_KEY);

        if (!hasData || storedVersion !== CURRENT_VERSION) {
            console.log('Initializing sample data (Version ' + CURRENT_VERSION + ')');
            const now = Date.now();
            const sample = [
                {
                    id: now + 1,
                    title: 'Engineering Calculus Textbook (9th Edition)',
                    category: 'Textbooks',
                    price: 'RM 45',
                    condition: 4,
                    handover: 'Library Main Entrance',
                    description: 'Good condition, some notes in margins. Purchased last semester.',
                    icon: '📚',
                    reviews: [
                        { rating: 5, text: 'Exactly as described, thanks!', date: '2025-12-10' },
                        { rating: 4, text: 'Helpful seller, met on time.', date: '2025-12-12' }
                    ],
                },
                {
                    id: now + 2,
                    title: 'USB-C Laptop Charger (65W)',
                    category: 'Electronics',
                    price: 'RM 60',
                    condition: 5,
                    handover: 'Beta 11-T1-U2',
                    description: 'Brand new, never used. Compatible with HP, Dell, Asus laptops.',
                    icon: '🔌',
                    reviews: [
                        { rating: 5, text: 'Saved my life during finals week!', date: '2025-11-20' },
                        { rating: 5, text: 'Works perfectly with my MacBook.', date: '2025-11-25' }
                    ],
                },
                {
                    id: now + 3,
                    title: 'Desk Fan (Honeywell)',
                    category: 'Dorm Essentials',
                    price: 'RM 30',
                    condition: 4,
                    handover: 'Kolej Kediaman Alpha',
                    description: 'Works perfectly. Moving out, need to sell quickly!',
                    icon: '💨',
                    reviews: [
                        { rating: 4, text: 'Good airflow, slightly noisy on high.', date: '2025-10-05' },
                        { rating: 5, text: 'Great price for a branded fan.', date: '2025-10-08' }
                    ],
                },
                {
                    id: now + 4,
                    title: 'Formal Blazer (Size M)',
                    category: 'Clothing',
                    price: 'RM 50',
                    condition: 4,
                    handover: 'Student Cafe',
                    description: 'Worn once for presentation. Perfect for job interviews.',
                    icon: '👔',
                    reviews: [],
                },
                {
                    id: now + 5,
                    title: 'Physics Lab Manual (2025 Edition)',
                    category: 'Textbooks',
                    price: 'RM 25',
                    condition: 3,
                    handover: 'Library',
                    description: 'Some highlighting. All experiments covered.',
                    icon: '📖',
                    reviews: [],
                },
                {
                    id: now + 6,
                    title: 'Wireless Mouse (Logitech)',
                    category: 'Electronics',
                    price: 'RM 35',
                    condition: 4,
                    handover: 'Admin Building Lobby',
                    description: 'Barely used. Battery included.',
                    icon: '🖱️',
                    reviews: [],
                },
                {
                    id: now + 7,
                    title: 'Storage Containers (Set of 3)',
                    category: 'Dorm Essentials',
                    price: 'RM 20',
                    condition: 5,
                    handover: 'Campus Security Office',
                    description: 'Clear plastic, stackable. Great for organizing.',
                    icon: '📦',
                    reviews: [],
                },
                {
                    id: now + 8,
                    title: 'Denim Jacket (Unisex L)',
                    category: 'Clothing',
                    price: 'Swap for hoodie',
                    condition: 4,
                    handover: 'Kolej Kediaman B',
                    description: 'Vintage style. Open to swaps or RM 40 cash.',
                    icon: '🧥',
                    reviews: [],
                },
            ];
            saveItems(sample);
            localStorage.setItem(DATA_VERSION_KEY, CURRENT_VERSION);
        }
    }

    // ---------- Rendering helpers ----------
    const inventoryGrid = document.getElementById('inventoryGrid');
    let searchQuery = '';
    let activeCategory = 'All';

    function renderStars(n) {
        // Return a compact star string like "★★★★☆" for a 1-5 rating
        const r = Math.max(0, Math.min(5, parseInt(n, 10) || 0));
        return '★'.repeat(r) + '☆'.repeat(5 - r);
    }

    function createItemCard(item) {
        const div = document.createElement('div');
        div.className = 'item-card';
        div.dataset.id = item.id;
        div.innerHTML = `
            <div class="item-icon">${escapeHtml(item.icon || '')}</div>
            <div class="item-body">
                <h3 class="item-title">${escapeHtml(item.title)}</h3>
                <div class="item-meta">
                    <span class="badge category">${escapeHtml(item.category)}</span>
                    <span class="price">${escapeHtml(item.price || '')}</span>
                </div>
                <div class="rating">${renderStars(item.condition)}</div>
                <div class="handover">${escapeHtml(item.handover || '')}</div>
                <p class="desc">${escapeHtml(item.description || '')}</p>
            </div>
            <div class="item-actions">
        <button class="view-btn" data-action="view">View Details</button>
        <button class="add-to-cart-btn-card" data-id="${item.id}">🛒 Add to Cart</button>
      </div>
        `;
        return div;
    }

    // ---------- Detail modal functions ----------
    function openDetailModal(id) {
        const modal = document.getElementById('detailModal');
        const container = document.getElementById('detailContent');
        if (!modal || !container) return;
        const items = getItems();
        const item = items.find((it) => String(it.id) === String(id));
        if (!item) return;
        // Build reviews HTML from objects: {rating, text, date}
        const reviewsHtml = (item.reviews && item.reviews.length)
            ? `<ul class="reviews-list">` + item.reviews.map(r => {
                const stars = renderStars(r.rating);
                const date = escapeHtml(r.date || '');
                const text = escapeHtml(r.text || '');
                return `<li class="review-item"><div class="review-top"><span class="review-stars">${stars}</span><span class="review-date">${date}</span></div><p class="review-text">${text}</p></li>`;
            }).join('') + `</ul>`
            : '<p>No reviews yet.</p>';

        container.innerHTML = `
            <h3>${escapeHtml(item.title)}</h3>
            <div class="detail-meta">
                <span class="badge">${escapeHtml(item.category)}</span>
                <span class="price">${escapeHtml(item.price)}</span>
                <div class="rating">${renderStars(item.condition)}</div>
                <div class="handover">Handover: ${escapeHtml(item.handover || '')}</div>
            </div>
            <p class="detail-desc">${escapeHtml(item.description || '')}</p>
            <div class="detail-reviews">
                <h4>Reviews</h4>
                ${reviewsHtml}
            </div>
        `;
        // attach item id to review form so submission knows which item to update
        try {
            const reviewForm = document.getElementById('reviewForm');
            if (reviewForm) {
                reviewForm.dataset.itemId = item.id;
                // reset form fields
                const reviewRating = reviewForm.querySelector('#reviewRating');
                const reviewText = reviewForm.querySelector('#reviewText');
                if (reviewRating) reviewRating.value = '';
                if (reviewText) reviewText.value = '';
                // initialize small star UI for the review form
                initReviewStars(reviewForm);
            }
        } catch (_) {}
        modal.style.display = 'flex';
        modal.setAttribute('aria-hidden', 'false');
        try { modal.dataset.previousActive = document.activeElement && document.activeElement.id ? document.activeElement.id : ''; } catch (_) {}
        const first = modal.querySelector('.close-modal');
        if (first) first.focus();
        activateFocusTrap(modal);
    }

    function closeDetailModal() {
        const modal = document.getElementById('detailModal');
        if (!modal) return;
        modal.style.display = 'none';
        modal.setAttribute('aria-hidden', 'true');
        deactivateFocusTrap(modal);
        try {
            const prev = modal.dataset.previousActive;
            if (prev) {
                const el = document.getElementById(prev);
                if (el) el.focus();
            }
        } catch (_) {}
    }

    window.closeDetailModal = closeDetailModal;

    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/\'/g, '&#39;');
    }

    // ---------- On-screen notifications (toasts) ----------
    function showNotification(message, type = 'info', timeout = 3000) {
        try {
            const containerId = 'toast-container';
            let container = document.getElementById(containerId);
            if (!container) {
                container = document.createElement('div');
                container.id = containerId;
                container.setAttribute('aria-live', 'polite');
                container.style.position = 'fixed';
                container.style.zIndex = 1400;
                container.style.right = '20px';
                container.style.top = '20px';
                document.body.appendChild(container);
            }

            const toast = document.createElement('div');
            toast.className = `toast toast-${type}`;
            toast.textContent = message;
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(-6px)';
            toast.style.transition = 'opacity 220ms ease, transform 220ms ease';
            container.appendChild(toast);

            // Force layout then animate in
            requestAnimationFrame(() => {
                toast.style.opacity = '1';
                toast.style.transform = 'translateY(0)';
            });

            // Auto-remove after timeout
            const remove = () => {
                toast.style.opacity = '0';
                toast.style.transform = 'translateY(-6px)';
                setTimeout(() => { try { toast.remove(); } catch (_) {} }, 250);
            };
            const timer = setTimeout(remove, timeout);

            // Allow manual dismiss on click
            toast.addEventListener('click', () => { clearTimeout(timer); remove(); });
        } catch (err) {
            // fallback to console
            console.log('Notification:', message, type);
        }
    }

    // Centered confirmation used for publish flow: shows large message in center, then runs callback
    function showCenteredNotification(message, timeout = 1200, cb) {
        try {
            const id = 'center-toast';
            let el = document.getElementById(id);
            if (el) el.remove();
            el = document.createElement('div');
            el.id = id;
            el.className = 'center-toast';
            el.textContent = message;
            document.body.appendChild(el);
            // force reflow to allow animation
            void el.offsetWidth;
            el.classList.add('show');
            setTimeout(() => {
                el.classList.remove('show');
                setTimeout(() => { try { el.remove(); } catch (_) {} if (typeof cb === 'function') cb(); }, 220);
            }, timeout);
        } catch (err) {
            console.log('Center toast:', message);
            if (typeof cb === 'function') cb();
        }
    }

    function renderInventory() {
        // Backwards-compatible renderer: accepts optional filtered array
        const grid = inventoryGrid;
        if (!grid) return;

        // If caller passed an array via global variable (older calls) we handle that above.
        // For compatibility, compute filtered items based on searchQuery and activeCategory
        let items = getItems();
        const filtered = items.filter((it) => {
            if (activeCategory && activeCategory !== 'All' && it.category !== activeCategory) return false;
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                return (it.title && it.title.toLowerCase().includes(q)) || (it.description && it.description.toLowerCase().includes(q));
            }
            return true;
        });

        const noResultsEl = document.getElementById('noResults');

        if (!filtered || filtered.length === 0) {
            grid.innerHTML = '';
            if (noResultsEl) {
                noResultsEl.style.display = 'block';
            } else {
                grid.innerHTML = '<p id="noResults">No items found</p>';
            }
            return;
        }

        if (noResultsEl) noResultsEl.style.display = 'none';

        // Build HTML with template literals for performance (single innerHTML write)
        const html = filtered.map((item) => {
            const stars = renderStars(item.condition);
            const base = item.condition === 5 ? 'Excellent' : item.condition === 4 ? 'Good' : item.condition === 3 ? 'Fair' : 'Used';
            const badgeText = `${base} Condition`;
            // use existing escape helper to avoid raw HTML injection
            const esc = escapeHtml;
            return `
                <div class="item-card" data-id="${esc(item.id)}">
                    <div class="item-badge">${esc(badgeText)}</div>
                    <div class="item-image">${esc(item.icon || '')}</div>
                    <div class="item-content">
                        <h4 class="item-title">${esc(item.title)}</h4>
                        <span class="item-category">${esc(item.category)}</span>
                        <p class="item-price">${esc(item.price)}</p>
                        <div class="condition-rating">
                            <span class="stars">${stars}</span>
                            <span class="condition-label">(${esc(item.condition)}/5)</span>
                        </div>
                        </div>
                    <div class="handover-info">
                            <span>📍</span>
                            <p><strong>Meetup:</strong> ${esc(item.handover)}</p>
                        </div>
                    <div class="item-actions">
        <button class="view-btn" data-action="view">View Details</button>
        <button class="add-to-cart-btn-card" data-id="${item.id}">🛒 Add to Cart</button>
      </div>
                </div>
            `;
        }).join('');

        grid.innerHTML = html;
    }

    // ---------- Search & Filter ----------
    function initSearchAndFilters() {
        const searchInput = document.querySelector('.search-bar input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                searchQuery = (e.target.value || '').trim();
                renderInventory();
            });
        }

        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach((btn) => {
            btn.addEventListener('click', (e) => {
                const cat = btn.dataset.category || 'All';
                activeCategory = cat;
                // toggle active state
                filterButtons.forEach((b) => b.classList.toggle('active', b === btn));
                renderInventory();
            });
        });
    }

    // ---------- Modal + Post Form ----------
    const postModal = document.getElementById('postModal');

    function ensurePostForm() {
        if (!postModal) return null;
        let postForm = postModal.querySelector('#postForm');
        if (postForm) return postForm;

        // Inject a form into the modal if missing
        postForm = document.createElement('form');
        postForm.id = 'postForm';
        postForm.innerHTML = `
            <label>Item Title<br><input id="itemTitle" required></label>
            <label>Category<br>
                <select id="itemCategory">
                    <option>Textbooks</option>
                    <option>Electronics</option>
                    <option>Dorm Essentials</option>
                    <option>Clothing</option>
                </select>
            </label>
            <label>Description<br><textarea id="itemDescription"></textarea></label>
            <label>Price<br><input id="itemPrice" placeholder="RM 0"></label>
            <label>Condition (1-5)<br><input id="itemCondition" type="number" min="1" max="5" value="5"></label>
            <label>Handover Location<br><input id="itemHandover" placeholder="e.g. Library"></label>
            <label>Icon<br><input id="itemIcon" placeholder="📚"></label>
            <div style="margin-top:8px">
                <button type="button" id="aiTagBtn">🤖 AI Auto-Detect Category</button>
                <button type="submit" id="postSubmit">Post Item</button>
                <button type="button" id="postCancel">Cancel</button>
            </div>
        `;
        postModal.appendChild(postForm);

        return postForm;
    }

    function openPostModal() {
        if (!postModal) return;
        postModal.style.display = 'flex';
        postModal.setAttribute('aria-hidden', 'false');
        const postForm = ensurePostForm();
        // If editing (form.dataset.editId set) do NOT reset the form; otherwise start fresh
        if (postForm) {
            if (!postForm.dataset.editId) {
                postForm.reset();
            }
            // Update modal header and submit button text depending on edit state
            const header = postModal.querySelector('#postModalTitle');
            const submitBtn = postForm.querySelector('button[type="submit"]');
            if (postForm.dataset.editId) {
                if (header) header.textContent = 'Edit Listing';
                if (submitBtn) submitBtn.textContent = 'Update Listing';
            } else {
                if (header) header.textContent = 'List Your Item';
                if (submitBtn) submitBtn.textContent = 'Publish Listing';
            }
        }
        // accessibility: focus management & trap
        try { postModal.dataset.previousActive = document.activeElement && document.activeElement.id ? document.activeElement.id : ''; } catch (_) {}
        const firstInput = postModal.querySelector('#itemTitle');
        if (firstInput) firstInput.focus();
        activateFocusTrap(postModal);
    }

    function closePostModal() {
        if (!postModal) return;
        postModal.style.display = 'none';
        postModal.setAttribute('aria-hidden', 'true');
        deactivateFocusTrap(postModal);
        try {
            const postForm = postModal.querySelector('#postForm');
            if (postForm) {
                postForm.reset();
                // reset star visuals to default (5)
                setFormStarValue(postForm, 5);
                // clear edit state and reset modal header/button
                delete postForm.dataset.editId;
                const header = postModal.querySelector('#postModalTitle');
                const submitBtn = postForm.querySelector('button[type="submit"]');
                if (header) header.textContent = 'List Your Item';
                if (submitBtn) submitBtn.textContent = 'Publish Listing';
            }
            const prev = postModal.dataset.previousActive;
            if (prev) {
                const el = document.getElementById(prev);
                if (el) el.focus();
            }
        } catch (_) {}
    }

    // Hook up post form behavior (create and update items)
    function initPostForm() {
        const form = ensurePostForm();
        if (!form) return;

        // Initialize star rating UI
        initStarRating(form);

        // Attach AI button handler (no inline onclick usage)
        const aiBtn = form.querySelector('#aiTagBtn');
        if (aiBtn) aiBtn.addEventListener('click', (e) => { e.preventDefault(); aiCategoryTagger(); });

        const titleEl = form.querySelector('#itemTitle');
        const catEl = form.querySelector('#itemCategory');
        const descEl = form.querySelector('#itemDescription');
        const priceEl = form.querySelector('#itemPrice');
        const condEl = form.querySelector('#itemCondition');
        const handoverEl = form.querySelector('#itemHandover');
        const iconEl = form.querySelector('#itemIcon');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log('postForm submit handler invoked');
            const idEditing = form.dataset.editId;
            const items = getItems();
                if (idEditing) {
                // Update existing item
                const idx = items.findIndex((it) => String(it.id) === String(idEditing));
                if (idx !== -1) {
                    items[idx] = Object.assign({}, items[idx], {
                        title: titleEl.value.trim(),
                        category: catEl.value,
                        description: descEl.value.trim(),
                        price: priceEl.value.trim(),
                        condition: Math.max(1, Math.min(5, parseInt(condEl.value, 10) || 1)),
                        handover: handoverEl.value.trim(),
                        icon: (iconEl && iconEl.value ? iconEl.value.trim() : '') || items[idx].icon || '',
                    });
                    saveItems(items);
                    renderInventory();
                    // clear form and reset visuals
                    form.reset();
                    setFormStarValue(form, 5);
                    delete form.dataset.editId;
                    // mark pending flag as handled
                    window.__publishPending = false;
                    showCenteredNotification('Listing Updated!', 1200, () => {
                        const shop = document.getElementById('categories') || document.getElementById('inventoryGrid');
                        if (shop) shop.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });
                    closePostModal();
                }
            } else {
                // Create new item
                const newItem = {
                    id: Date.now(),
                    title: titleEl.value.trim(),
                    category: catEl.value,
                    price: priceEl.value.trim() || 'RM 0',
                    condition: Math.max(1, Math.min(5, parseInt(condEl.value, 10) || 1)),
                    handover: handoverEl.value.trim() || '',
                    description: descEl.value.trim() || '',
                    icon: (iconEl && iconEl.value ? iconEl.value.trim() : '') || '',
                    reviews: [],
                };
                // Default icon by category when user doesn't provide one
                if (!newItem.icon) {
                    const cat = (newItem.category || '').toLowerCase();
                    newItem.icon = cat.includes('text') ? '📚' : cat.includes('elect') ? '🔌' : cat.includes('dorm') ? '🏠' : cat.includes('cloth') ? '👕' : '📦';
                }
                items.unshift(newItem);
                saveItems(items);
                renderInventory();
                // clear form and reset visuals
                form.reset();
                setFormStarValue(form, 5);
                delete form.dataset.editId;
                // mark pending flag as handled and show confirmation
                window.__publishPending = false;
                closePostModal();
                showCenteredNotification('Listing Published!', 1200, () => {
                    const shop = document.getElementById('categories') || document.getElementById('inventoryGrid');
                    if (shop) shop.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
            }
        });

        // Fallback: ensure publish button triggers submit and show immediate feedback
        const publishBtn = form.querySelector('button[type="submit"]');
        if (publishBtn) {
            publishBtn.addEventListener('click', (ev) => {
                console.log('publishBtn clicked fallback');
                // If form is invalid, show inline validation feedback and do not proceed
                if (!form.checkValidity()) {
                    showNotification('Please complete required fields', 'error');
                    // trigger built-in validation UI
                    form.reportValidity && form.reportValidity();
                    return;
                }
                // show immediate feedback so user sees action even if submit is blocked
                showNotification('Publishing listing...', 'info');
                // set pending flag; submit handler will clear it on success
                window.__publishPending = true;
                // If the form is valid according to HTML5, request submission programmatically
                try {
                    if (typeof form.requestSubmit === 'function') {
                        form.requestSubmit();
                    } else {
                        // older browsers
                        publishBtn.closest('form').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
                    }
                } catch (err) {
                    console.error('Publish fallback submit error', err);
                    showNotification('Failed to publish (see console)', 'error');
                    window.__publishPending = false;
                }

                // Fallback: if after 800ms the publish flow hasn't cleared the pending flag,
                // assume the submit handler didn't fire and show centered confirmation.
                setTimeout(() => {
                    if (window.__publishPending) {
                        window.__publishPending = false;
                        // close modal in case it's still open
                        closePostModal();
                        showCenteredNotification('Listing Published!', 1200, () => {
                            const shop = document.getElementById('categories') || document.getElementById('inventoryGrid');
                            if (shop) shop.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        });
                    }
                }, 800);
            });
        }

        const cancelBtn = form.querySelector('#postCancel');
        if (cancelBtn) cancelBtn.addEventListener('click', (e) => { e.preventDefault(); closePostModal(); });
    }

    // ---------- Star rating UI ----------
    function initStarRating(form) {
        if (!form) return;
        const stars = Array.from(form.querySelectorAll('.star'));
        const hidden = form.querySelector('#itemCondition');
        if (!hidden) return;

        function setStars(val) {
            const v = parseInt(val, 10) || 0;
            stars.forEach((s) => {
                const isFilled = parseInt(s.dataset.value, 10) <= v;
                s.textContent = isFilled ? '★' : '☆';
                s.classList.toggle('filled', isFilled);
            });
            hidden.value = v;
        }

        // click + keyboard support for accessibility
        stars.forEach((s) => {
            s.tabIndex = 0;
            s.setAttribute('role', 'button');
            s.setAttribute('aria-label', `Set ${s.dataset.value} star${s.dataset.value > 1 ? 's' : ''}`);
            s.addEventListener('click', () => setStars(s.dataset.value));
            s.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setStars(s.dataset.value);
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    const prev = parseInt(s.dataset.value, 10) - 1;
                    if (prev >= 1) setStars(prev);
                } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const next = parseInt(s.dataset.value, 10) + 1;
                    if (next <= 5) setStars(next);
                } else if (e.key === 'Home') {
                    e.preventDefault();
                    setStars(1);
                } else if (e.key === 'End') {
                    e.preventDefault();
                    setStars(5);
                }
            });
        });

        // ensure default
        if (!hidden.value) setStars(5);
    }

    // Helper to programmatically set the star UI inside the provided form
    function setFormStarValue(form, val) {
        if (!form) return;
        const hidden = form.querySelector('#itemCondition');
        if (!hidden) return;
        const stars = Array.from(form.querySelectorAll('.star'));
        const v = Math.max(1, Math.min(5, parseInt(val, 10) || 1));
        stars.forEach((s) => {
            const isFilled = parseInt(s.dataset.value, 10) <= v;
            s.textContent = isFilled ? '★' : '☆';
            s.classList.toggle('filled', isFilled);
        });
        hidden.value = v;
    }

    // ---------- Review star widget (separate from main post form) ----------
    function initReviewStars(form) {
        if (!form) return;
        const stars = Array.from(form.querySelectorAll('.review-star'));
        const hidden = form.querySelector('#reviewRating');
        if (!hidden) return;

        function setStars(val) {
            const v = Math.max(1, Math.min(5, parseInt(val, 10) || 0));
            stars.forEach((s) => {
                const isFilled = parseInt(s.dataset.value, 10) <= v;
                s.textContent = isFilled ? '★' : '☆';
                s.classList.toggle('filled', isFilled);
            });
            hidden.value = v;
        }

        stars.forEach((s) => {
            s.tabIndex = 0;
            s.setAttribute('role', 'button');
            s.setAttribute('aria-label', `Set ${s.dataset.value} star${s.dataset.value > 1 ? 's' : ''}`);
            s.addEventListener('click', () => setStars(s.dataset.value));
            s.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStars(s.dataset.value); }
            });
        });

        // default to 5 if empty
        if (!hidden.value) setStars(5);
    }

    // ---------- Handle review submission ----------
    function handleReviewSubmit(itemId) {
        try {
            const form = document.getElementById('reviewForm');
            if (!form) return;
            const id = itemId || form.dataset.itemId;
            if (!id) return;
            const rating = parseInt(form.querySelector('#reviewRating').value, 10) || 0;
            const text = (form.querySelector('#reviewText').value || '').trim();

            if (!text) { showNotification('Please write a review', 'error'); return; }
            if (!rating || rating < 1 || rating > 5) { showNotification('Please provide a rating', 'error'); return; }

            const items = getItems();
            const idx = items.findIndex((it) => String(it.id) === String(id));
            if (idx === -1) { showNotification('Item not found', 'error'); return; }

            const reviewObj = { rating: rating, text: text, date: new Date().toISOString().slice(0,10) };
            items[idx].reviews = items[idx].reviews || [];
            items[idx].reviews.push(reviewObj);
            saveItems(items);

            showNotification('Review added', 'success');
            // clear form and reset stars
            form.querySelector('#reviewText').value = '';
            const rr = form.querySelector('#reviewRating'); if (rr) rr.value = '';
            initReviewStars(form);

            // re-open detail modal to refresh reviews
            openDetailModal(id);
        } catch (err) {
            console.error('handleReviewSubmit error', err);
            showNotification('Failed to add review', 'error');
        }
    }

    // expose for HTML or other calls
    window.handleReviewSubmit = handleReviewSubmit;

    // ---------- Inventory event delegation (edit/delete) ----------
    function initInventoryDelegation() {
        if (!inventoryGrid) return;
        inventoryGrid.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit-btn');
            const deleteBtn = e.target.closest('.delete-btn');
            const viewBtn = e.target.closest('.view-btn');
            const card = e.target.closest('.item-card');
            if (!card) return;
            const id = card.dataset.id;

            if (viewBtn) {
                openDetailModal(id);
                return;
            }

            if (editBtn) {
                // Populate modal and open (add logging and defensive guards)
                console.log('Edit button clicked for item id:', id);
                const items = getItems();
                const item = items.find((it) => String(it.id) === String(id));
                if (!item) return;
                const form = ensurePostForm();
                if (!form) {
                    console.error('Post form is missing; cannot open edit modal.');
                    showNotification('Edit form not available. See console.', 'error');
                    return;
                }
                try {
                    // Mark edit mode first so openPostModal won't reset the form
                    form.dataset.editId = item.id;
                    // populate fields with existing item data
                    const titleEl = form.querySelector('#itemTitle');
                    const catEl = form.querySelector('#itemCategory');
                    const descEl = form.querySelector('#itemDescription');
                    const priceEl = form.querySelector('#itemPrice');
                    const handoverEl = form.querySelector('#itemHandover');
                    const iconEl = form.querySelector('#itemIcon');
                    if (titleEl) titleEl.value = item.title || '';
                    if (catEl) catEl.value = item.category || 'Textbooks';
                    if (descEl) descEl.value = item.description || '';
                    if (priceEl) priceEl.value = item.price || '';
                    if (handoverEl) handoverEl.value = item.handover || '';
                    if (iconEl) iconEl.value = item.icon || '';
                    // set hidden condition value and visual stars
                    const condField = form.querySelector('#itemCondition');
                    if (condField) condField.value = item.condition || 5;
                    setFormStarValue(form, item.condition || 5);
                    // open modal (openPostModal will preserve since dataset.editId exists)
                    openPostModal();
                } catch (err) {
                    console.error('Error populating edit form', err);
                    showNotification('Failed to open edit form (see console)', 'error');
                }
                return;
            }

            if (deleteBtn) {
                if (!confirm('Delete this item?')) return;
                const items = getItems();
                const newItems = items.filter((it) => String(it.id) !== String(id));
                saveItems(newItems);
                renderInventory();
                showNotification('Listing deleted', 'success');
            }
        });
    }

    // ---------- AI Category Tagger (rule-based) ----------
    // This function is intentionally synchronous with a simulated delay to mimic AI processing.
    function aiCategoryTagger() {
        // Must be globally callable (HTML may call via onclick)
        const form = document.querySelector('#postForm');
        if (!form) {
            showNotification('Post form not available for AI tagging.', 'error');
            return;
        }

        const btn = form.querySelector('#aiTagBtn');
        if (!btn) return;

        const title = (form.querySelector('#itemTitle') || {}).value || '';
        const desc = (form.querySelector('#itemDescription') || {}).value || '';
        const text = (title + ' ' + desc).toLowerCase();

        // Expanded Keyword Dictionaries with Weighting
        // 1 point = Common words
        // 2 points = Specific brands, subjects, or high-value indicators
        const dict = {
            Textbooks: [
                // Common (1pt)
                { w: 'book', s: 1 }, { w: 'textbook', s: 1 }, { w: 'notes', s: 1 }, { w: 'study', s: 1 },
                { w: 'guide', s: 1 }, { w: 'edition', s: 1 }, { w: 'course', s: 1 }, { w: 'semester', s: 1 },
                { w: 'midterm', s: 1 }, { w: 'final', s: 1 }, { w: 'assignment', s: 1 }, { w: 'pdf', s: 1 },
                { w: 'ebook', s: 1 }, { w: 'workbook', s: 1 }, { w: 'reference', s: 1 },
                // Specific (2pt)
                { w: 'calculus', s: 2 }, { w: 'physics', s: 2 }, { w: 'chemistry', s: 2 }, { w: 'biology', s: 2 },
                { w: 'engineering', s: 2 }, { w: 'accounting', s: 2 }, { w: 'economics', s: 2 }, { w: 'statistics', s: 2 },
                { w: 'solution manual', s: 2 }, { w: 'pearson', s: 2 }, { w: 'mcgraw', s: 2 }, { w: 'cengage', s: 2 }
            ],
            Electronics: [
                // Common (1pt)
                { w: 'computer', s: 1 }, { w: 'charger', s: 1 }, { w: 'cable', s: 1 }, { w: 'mouse', s: 1 },
                { w: 'keyboard', s: 1 }, { w: 'usb', s: 1 }, { w: 'adapter', s: 1 }, { w: 'hub', s: 1 },
                { w: 'case', s: 1 }, { w: 'stand', s: 1 }, { w: 'screen protector', s: 1 },
                // Specific (2pt)
                { w: 'laptop', s: 2 }, { w: 'phone', s: 2 }, { w: 'headphone', s: 2 }, { w: 'earbuds', s: 2 },
                { w: 'powerbank', s: 2 }, { w: 'webcam', s: 2 }, { w: 'mic', s: 2 }, { w: 'speaker', s: 2 },
                { w: 'tablet', s: 2 }, { w: 'ipad', s: 2 }, { w: 'macbook', s: 2 }, { w: 'apple', s: 2 },
                { w: 'samsung', s: 2 }, { w: 'hp', s: 2 }, { w: 'dell', s: 2 }, { w: 'asus', s: 2 },
                { w: 'logitech', s: 2 }, { w: 'sony', s: 2 }, { w: 'jbl', s: 2 }
            ],
            'Dorm Essentials': [
                // Common (1pt)
                { w: 'fan', s: 1 }, { w: 'bed', s: 1 }, { w: 'pillow', s: 1 }, { w: 'storage', s: 1 },
                { w: 'desk', s: 1 }, { w: 'chair', s: 1 }, { w: 'lamp', s: 1 }, { w: 'shelf', s: 1 },
                { w: 'drawer', s: 1 }, { w: 'cabinet', s: 1 }, { w: 'table', s: 1 }, { w: 'stool', s: 1 },
                { w: 'bookshelf', s: 1 }, { w: 'bin', s: 1 }, { w: 'basket', s: 1 }, { w: 'hanger', s: 1 },
                { w: 'box', s: 1 }, { w: 'organizer', s: 1 },
                // Specific (2pt)
                { w: 'duvet', s: 2 }, { w: 'comforter', s: 2 }, { w: 'sheet', s: 2 }, { w: 'mattress', s: 2 },
                { w: 'cushion', s: 2 }, { w: 'kettle', s: 2 }, { w: 'iron', s: 2 }, { w: 'heater', s: 2 },
                { w: 'cooler', s: 2 }, { w: 'wardrobe', s: 2 }
            ],
            Clothing: [
                // Common (1pt)
                { w: 'shirt', s: 1 }, { w: 'pants', s: 1 }, { w: 'jacket', s: 1 }, { w: 'shoes', s: 1 },
                { w: 'dress', s: 1 }, { w: 'jeans', s: 1 }, { w: 'hoodie', s: 1 }, { w: 'clothes', s: 1 },
                { w: 'cap', s: 1 }, { w: 'hat', s: 1 }, { w: 'shorts', s: 1 }, { w: 'leggings', s: 1 },
                // Specific (2pt)
                { w: 'polo', s: 2 }, { w: 'tee', s: 2 }, { w: 'blouse', s: 2 }, { w: 'sweater', s: 2 },
                { w: 'cardigan', s: 2 }, { w: 'sneakers', s: 2 }, { w: 'boots', s: 2 }, { w: 'sandals', s: 2 },
                { w: 'blazer', s: 2 }, { w: 'suit', s: 2 }, { w: 'tie', s: 2 }, { w: 'formal shoes', s: 2 },
                { w: 'uniqlo', s: 2 }, { w: 'h&m', s: 2 }, { w: 'zara', s: 2 }, { w: 'adidas', s: 2 },
                { w: 'nike', s: 2 }, { w: 'vintage', s: 2 }, { w: 'oversized', s: 2 }, { w: 'slim fit', s: 2 },
                { w: 'cotton', s: 2 }
            ],
        };

        // Visual feedback: disable and show analyzing
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Analyzing...';
        const aiStatusEl = document.getElementById('aiStatus');
        if (aiStatusEl) aiStatusEl.textContent = 'AI: Analyzing...';

        // Simulate processing delay
        setTimeout(() => {
            const scores = {};
            let totalScore = 0;
            const matchedKeywords = []; // For debugging log

            Object.keys(dict).forEach((cat) => {
                let catScore = 0;
                dict[cat].forEach((item) => {
                    try {
                        // word boundary to avoid partial matches
                        const re = new RegExp('\\b' + item.w.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&') + '\\b', 'gi');
                        const m = text.match(re);
                        if (m) {
                            const points = m.length * item.s;
                            catScore += points;
                            // Log match
                            matchedKeywords.push({ word: item.w, points: points, category: cat });
                        }
                    } catch (_) {}
                });
                scores[cat] = catScore;
                totalScore += catScore;
            });

            // Sort and log top 3 matches for debugging
            matchedKeywords.sort((a, b) => b.points - a.points);
            const top3 = matchedKeywords.slice(0, 3);
            if (top3.length > 0) {
                console.log('AI Top Matches:', top3.map(m => `${m.word} (${m.points}pts - ${m.category})`).join(', '));
            } else {
                console.log('AI: No keywords matched.');
            }

            let detected = null;
            let confidence = 0;

            if (totalScore > 0) {
                // confidence = categoryScore / totalScore
                Object.keys(scores).forEach((cat) => {
                    const catConf = (scores[cat] / totalScore) * 100;
                    if (catConf > confidence) {
                        confidence = catConf;
                        detected = cat;
                    }
                });
            }

            // Normalize confidence to 0..100 and round
            confidence = Math.round((confidence || 0) * 10) / 10;

            // Update analytics
            const stats = getAIAnalytics();
            stats.totalUses = (stats.totalUses || 0) + 1;
            
            // Threshold increased to 30% as per requirements
            if (detected && confidence >= 30) {
                // success
                const prevCount = stats.successful || 0;
                const prevAvg = stats.avgConfidence || 0;
                const newSuccessful = prevCount + 1;
                const newAvg = Math.round(((prevAvg * prevCount + confidence) / newSuccessful) * 10) / 10;
                stats.successful = newSuccessful;
                stats.avgConfidence = newAvg;
                saveAIAnalytics(stats);

                // Fill dropdown and notify
                const catEl = form.querySelector('#itemCategory');
                if (catEl) catEl.value = detected;
                if (aiStatusEl) aiStatusEl.textContent = `AI detected: ${detected} | Confidence: ${confidence}%`;
                showNotification(`AI detected: ${detected} (${confidence}%)`, 'success');
            } else {
                // failed detection
                saveAIAnalytics(stats);
                if (aiStatusEl) aiStatusEl.textContent = 'AI could not detect category. Add more keywords.';
                showNotification('Could not detect category. Add more keywords.', 'error');
            }

            // restore button
            btn.disabled = false;
            btn.textContent = originalText;
        }, 1500);
    }

    // Expose AI functions globally for HTML onclick usage and reporting
    window.aiCategoryTagger = aiCategoryTagger;
    window.getAIAnalytics = getAIAnalytics;

    // ---------- Category Browse Buttons ----------
    function initCategoryButtons() {
        const buttons = document.querySelectorAll('.btn-category');
        buttons.forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const card = btn.closest('.category-card');
                if (!card) return;
                const h3 = card.querySelector('h3');
                if (!h3) return;

                const rawName = h3.textContent.trim();
                let targetCat = rawName;

                // Normalize category names based on requirements
                if (rawName === 'Textbooks & Notes') targetCat = 'Textbooks';
                else if (rawName === 'Electronics & Accessories') targetCat = 'Electronics';
                else if (rawName === 'Dorm Essentials') targetCat = 'Dorm Essentials';
                else if (rawName === 'Clothing & Apparel') targetCat = 'Clothing';

                // Update active category and re-render
                activeCategory = targetCat;
                renderInventory();

                // Scroll to inventory
                const grid = document.getElementById('inventoryGrid');
                if (grid) {
                    // Scroll to section title or grid
                    const section = grid.closest('section');
                    (section || grid).scrollIntoView({ behavior: 'smooth' });
                }

                // Sync filter buttons visual state
                const filterButtons = document.querySelectorAll('.filter-btn');
                filterButtons.forEach((b) => {
                    const isMatch = b.dataset.category === targetCat;
                    b.classList.toggle('active', isMatch);
                });

                showNotification(`Filtering by: ${targetCat}`, 'info');
            });
        });
    }

    // ---------- Init all ----------
    function init() {
        initSampleData();
        initSearchAndFilters();
        initCategoryButtons();
        initPostForm();
        initInventoryDelegation();
        renderInventory();
    initAllSystems();

        // Close modal when clicking outside of the injected form (simple behavior)
        if (postModal) {
            postModal.addEventListener('click', (e) => {
                if (e.target === postModal) closePostModal();
            });
            // Ensure modal starts hidden
            postModal.style.display = 'none';
            postModal.setAttribute('aria-hidden', 'true');
            // Wire close 'X' inside the modal (if present)
            const closeX = postModal.querySelector('.close-modal');
            if (closeX) closeX.addEventListener('click', (ev) => { ev.preventDefault(); closePostModal(); });
        }
        const detailModal = document.getElementById('detailModal');
        if (detailModal) {
            detailModal.addEventListener('click', (e) => {
                if (e.target === detailModal) closeDetailModal();
            });
            // Ensure detail modal starts hidden
            detailModal.style.display = 'none';
            detailModal.setAttribute('aria-hidden', 'true');
            // Wire detail modal close button
            const detailClose = detailModal.querySelector('.close-modal');
            if (detailClose) detailClose.addEventListener('click', (ev) => { ev.preventDefault(); closeDetailModal(); });
        }

        // Keyboard close support
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                // close whichever modal(s) are open
                closePostModal();
                closeDetailModal();
            }
        });

        // Wire hero button (use event listener instead of inline onclick)
        const openBtn = document.getElementById('openModal');
        if (openBtn) openBtn.addEventListener('click', (ev) => { ev.preventDefault(); openPostModal(); });

        // Wire review form submit
        const reviewForm = document.getElementById('reviewForm');
        if (reviewForm) {
            reviewForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const id = reviewForm.dataset.itemId;
                handleReviewSubmit(id);
            });
            // initialize stars in case modal is already open
            initReviewStars(reviewForm);
        }
    }

    // Run init on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ---------- Focus trap helpers for accessibility ----------
    function activateFocusTrap(modal) {
        if (!modal) return;
        const selector = 'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, [tabindex]:not([tabindex="-1"]), [contenteditable]';
        const focusable = Array.from(modal.querySelectorAll(selector)).filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        function handleKey(e) {
            if (e.key !== 'Tab') return;
            if (e.shiftKey) {
                if (document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                }
            } else {
                if (document.activeElement === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        }

        // store handler so we can remove later
        modal._focusHandler = handleKey;
        document.addEventListener('keydown', handleKey);
    }

    function deactivateFocusTrap(modal) {
        if (!modal || !modal._focusHandler) return;
        document.removeEventListener('keydown', modal._focusHandler);
        delete modal._focusHandler;
    }

    // Expose a couple utilities for debugging/assignment reporting
    window.getInventoryItems = getItems;
    window.openPostModal = openPostModal;
    window.closePostModal = closePostModal;
    // Provide an easy wrapper used by onclick in generated cards
    window.openItemDetail = function (id) { openDetailModal(id); };


  // ========== AUTHENTICATION SYSTEM ==========
  const AUTH_KEY = 'currentUser';
  const USERS_KEY = 'registeredUsers';

  function getUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch(e) { return []; }
  }
  function saveUsers(users) { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
  function getCurrentUser() {
    try { return JSON.parse(localStorage.getItem(AUTH_KEY) || 'null'); } catch(e) { return null; }
  }
  function setCurrentUser(user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    updateUIForUser();
  }
  function logout() {
    localStorage.removeItem(AUTH_KEY);
    updateUIForUser();
    showNotification('Logged out successfully', 'info');
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function updateUIForUser() {
    const user = getCurrentUser();
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    const userProfile = document.getElementById('userProfile');
    if (user) {
      if (loginBtn) loginBtn.style.display = 'none';
      if (signupBtn) signupBtn.style.display = 'none';
      if (userProfile) {
        userProfile.style.display = 'flex';
        const email = document.getElementById('userEmailDisplay');
        const initials = document.getElementById('userInitials');
        if (email) email.textContent = user.email;
        if (initials) initials.textContent = user.email.charAt(0).toUpperCase();
      }
    } else {
      if (loginBtn) loginBtn.style.display = 'inline-block';
      if (signupBtn) signupBtn.style.display = 'inline-block';
      if (userProfile) userProfile.style.display = 'none';
    }
  }
  function handleLogin(studentNumber, password) {
    const users = getUsers();
    const user = users.find(u => u.studentNumber === studentNumber && u.password === password);
    if (user) {
      setCurrentUser({email: user.email, studentNumber: user.studentNumber});
      closeModal('loginModal');
      showNotification('✓ Login successful!', 'success');
      return true;
    }
    showNotification('Invalid credentials', 'error');
    return false;
  }
  function handleSignup(email, password, confirmPassword) {
    if (!email.endsWith('@student.ums.edu.my')) {
      showNotification('Use UMS student email', 'error');
      return false;
    }
    if (password !== confirmPassword) {
      showNotification('Passwords do not match', 'error');
      return false;
    }
    if (password.length < 6) {
      showNotification('Password must be 6+ characters', 'error');
      return false;
    }
    const users = getUsers();
    if (users.find(u => u.email === email)) {
      showNotification('Email already registered', 'error');
      return false;
    }
    const studentNumber = 'SM' + Date.now().toString().slice(-5);
    users.push({email, studentNumber, password});
    saveUsers(users);
    setCurrentUser({email, studentNumber});
    closeModal('signupModal');
    showNotification(`✓ Welcome! ID: ${studentNumber}`, 'success');
    return true;
  }

  // ========== CART SYSTEM ==========
  const CART_KEY = 'shoppingCart';
  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch(e) { return []; }
  }
  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartBadge();
  }
  function updateCartBadge() {
    const cart = getCart();
    const badge = document.getElementById('cartBadge');
    if (badge) {
      badge.textContent = cart.length;
      badge.style.display = cart.length > 0 ? 'flex' : 'none';
    }
  }
  function addToCart(itemId) {
    if (!getCurrentUser()) {
      showNotification('Please login first', 'warning');
      openModal('loginModal');
      return;
    }
    const items = getItems();
    const item = items.find(i => String(i.id) === String(itemId));
    if (!item) return;
    const cart = getCart();
    if (cart.find(c => String(c.id) === String(itemId))) {
      showNotification('Already in cart!', 'warning');
      return;
    }
    cart.push({id:item.id, title:item.title, price:item.price, icon:item.icon});
    saveCart(cart);
    showNotification('✓ Added to cart!', 'success');
  }
  function removeFromCart(itemId) {
    let cart = getCart().filter(i => String(i.id) !== String(itemId));
    saveCart(cart);
    renderCart();
    showNotification('Removed', 'info');
  }
  function renderCart() {
    const cart = getCart();
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    if (!cartItems || !cartTotal) return;
    if (cart.length === 0) {
      cartItems.innerHTML = '<div class="cart-empty">Your cart is empty</div>';
      cartTotal.textContent = 'RM 0';
      if (checkoutBtn) checkoutBtn.disabled = true;
      return;
    }
    let total = 0;
    cartItems.innerHTML = cart.map(item => {
      const price = parseFloat(String(item.price).replace(/[^0-9.]/g, '')) || 0;
      total += price;
      return `<div class="cart-item">
        <div class="cart-item-icon">${escapeHtml(item.icon)}</div>
        <div class="cart-item-details">
          <div class="cart-item-title">${escapeHtml(item.title)}</div>
          <div class="cart-item-price">${escapeHtml(item.price)}</div>
        </div>
        <button class="cart-item-remove" onclick="window.removeFromCart(${item.id})">Remove</button>
      </div>`;
    }).join('');
    cartTotal.textContent = `RM ${total.toFixed(2)}`;
    if (checkoutBtn) checkoutBtn.disabled = false;
  }
  function renderCheckout() {
    const cart = getCart();
    const items = document.getElementById('checkoutItems');
    const total = document.getElementById('checkoutTotal');
    if (!items || !total) return;
    let sum = 0;
    items.innerHTML = cart.map(item => {
      const price = parseFloat(String(item.price).replace(/[^0-9.]/g, '')) || 0;
      sum += price;
      return `<div class="checkout-item">
        <span>${escapeHtml(item.icon)} ${escapeHtml(item.title)}</span>
        <span>${escapeHtml(item.price)}</span>
      </div>`;
    }).join('');
    total.textContent = `RM ${sum.toFixed(2)}`;
  }
  function processPayment(bank) {
    const txn = 'TXN' + Date.now() + Math.floor(Math.random()*1000);
    const el = document.getElementById('transactionId');
    if (el) el.textContent = txn;
    closeModal('checkoutModal');
    openModal('successModal');
    localStorage.removeItem(CART_KEY);
    updateCartBadge();
  }

  // ========== CHAT SYSTEM ==========
  let currentChatType = null;
  function formatTime() {
    return new Date().toLocaleTimeString('en-US', {hour:'2-digit',minute:'2-digit'});
  }
  function addChatMessage(msg, type='bot') {
    const container = document.getElementById('chatMessages');
    if (!container) return;
    const div = document.createElement('div');
    div.className = `chat-message ${type}`;
    const avatar = document.createElement('div');
    avatar.className = 'chat-message-avatar';
    avatar.textContent = type === 'bot' ? '🤖' : '👤';
    const bubble = document.createElement('div');
    const text = document.createElement('div');
    text.className = 'chat-message-bubble';
    text.textContent = msg;
    const time = document.createElement('div');
    time.className = 'chat-message-time';
    time.textContent = formatTime();
    bubble.appendChild(text);
    bubble.appendChild(time);
    if (type === 'bot') {
      div.appendChild(avatar);
      div.appendChild(bubble);
    } else {
      div.appendChild(bubble);
      div.appendChild(avatar);
    }
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
  }
  function simulateBotResponse(msg) {
    setTimeout(() => {
      const lower = msg.toLowerCase();
      let resp = '';
      if (lower.includes('price') || lower.includes('cost')) resp = 'I can help negotiate the price!';
      else if (lower.includes('available')) resp = 'Let me check availability for you.';
      else if (lower.includes('condition')) resp = 'The seller has provided condition details.';
      else if (lower.includes('meet') || lower.includes('location')) resp = 'Campus meetup can be arranged!';
      else resp = 'Your message has been noted!';
      addChatMessage(resp, 'bot');
    }, 1000);
  }
  function initChatType(type) {
    currentChatType = type;
    document.getElementById('chatTypeSelection').style.display = 'none';
    document.getElementById('chatMessages').style.display = 'flex';
    document.getElementById('chatInputArea').style.display = 'block';
    document.getElementById('chatMessages').innerHTML = '<div class="chat-date-divider">Today</div>';
    const info = document.createElement('div');
    info.className = 'chat-connection-info';
    info.textContent = type === 'buying' ? '🛍️ Connected to sellers' : 
                       type === 'renting' ? '📦 Connected to renters' : '🔄 Connected to swappers';
    document.getElementById('chatMessages').appendChild(info);
    setTimeout(() => addChatMessage('How can I help you?', 'bot'), 300);
  }
  function resetChat() {
    currentChatType = null;
    document.getElementById('chatTypeSelection').style.display = 'block';
    document.getElementById('chatMessages').style.display = 'none';
    document.getElementById('chatInputArea').style.display = 'none';
    document.getElementById('chatInput').value = '';
  }

  // ========== MODAL HELPERS ==========
  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }
  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }
  function hideAllModals() {
    ['loginModal','signupModal','cartModal','checkoutModal','successModal','listingModal'].forEach(id => {
      const m = document.getElementById(id);
      if (m) { m.classList.remove('active'); m.style.display = 'none'; }
    });
    document.body.style.overflow = '';
  }

  // ========== NAVIGATION ==========
  function initNavigation() {
    const startBtn = document.querySelector('.cta-button');
    if (startBtn) {
      startBtn.addEventListener('click', e => {
        e.preventDefault();
        const inv = document.getElementById('inventory');
        if (inv) inv.scrollIntoView({behavior:'smooth'});
      });
    }
    const searchBtn = document.querySelector('.search-button');
    const searchInput = document.querySelector('.search-input');
    if (searchBtn) {
      searchBtn.addEventListener('click', e => {
        e.preventDefault();
        const query = searchInput ? searchInput.value.trim() : '';
        if (query && typeof performSearch === 'function') performSearch(query);
        const inv = document.getElementById('inventory');
        if (inv) inv.scrollIntoView({behavior:'smooth'});
      });
    }
    if (searchInput) {
      searchInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') { e.preventDefault(); searchBtn.click(); }
      });
    }
  }

  // ========== INIT ALL SYSTEMS ==========
  function initAllSystems() {
    console.log('🚀 Initializing all systems...');
    hideAllModals();
    updateUIForUser();
    updateCartBadge();

    // Auth
    const loginBtn = document.getElementById('loginBtn');
    const signupBtn = document.getElementById('signupBtn');
    if (loginBtn) loginBtn.onclick = (e) => { e.preventDefault(); openModal('loginModal'); };
    if (signupBtn) signupBtn.onclick = (e) => { e.preventDefault(); openModal('signupModal'); };

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.onsubmit = (e) => {
        e.preventDefault();
        handleLogin(
          document.getElementById('loginStudentNumber').value.trim(),
          document.getElementById('loginPassword').value
        );
      };
    }

    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
      signupForm.onsubmit = (e) => {
        e.preventDefault();
        handleSignup(
          document.getElementById('signupEmail').value.trim(),
          document.getElementById('signupPassword').value,
          document.getElementById('signupConfirmPassword').value
        );
      };
    }

    const switchToSignup = document.getElementById('switchToSignup');
    if (switchToSignup) switchToSignup.onclick = (e) => {
      e.preventDefault(); closeModal('loginModal'); openModal('signupModal');
    };

    const switchToLogin = document.getElementById('switchToLogin');
    if (switchToLogin) switchToLogin.onclick = (e) => {
      e.preventDefault(); closeModal('signupModal'); openModal('loginModal');
    };

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.onclick = logout;

    const userProfile = document.getElementById('userProfile');
    if (userProfile) {
      userProfile.onclick = (e) => {
        e.stopPropagation();
        document.getElementById('profileDropdown').classList.toggle('active');
      };
      document.addEventListener('click', () => {
        document.getElementById('profileDropdown').classList.remove('active');
      });
    }

    // Cart
    const cartIcon = document.getElementById('cartIcon');
    if (cartIcon) {
      cartIcon.onclick = () => {
        if (!getCurrentUser()) {
          showNotification('Please login', 'warning');
          openModal('loginModal');
          return;
        }
        renderCart();
        openModal('cartModal');
      };
    }

    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
      checkoutBtn.onclick = () => {
        closeModal('cartModal');
        renderCheckout();
        openModal('checkoutModal');
      };
    }

    document.querySelectorAll('.close-modal').forEach(btn => {
      btn.onclick = () => closeModal(btn.dataset.modal);
    });

    ['loginModal','signupModal','cartModal','checkoutModal','successModal'].forEach(id => {
      const m = document.getElementById(id);
      if (m) m.onclick = (e) => { if (e.target === m) closeModal(id); };
    });

    document.querySelectorAll('.payment-option').forEach(opt => {
      opt.onclick = function() {
        document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('active'));
        this.classList.add('active');
      };
    });

    const payNowBtn = document.getElementById('payNowBtn');
    document.querySelectorAll('.bank-option').forEach(opt => {
      opt.onclick = function() {
        document.querySelectorAll('.bank-option').forEach(o => o.classList.remove('selected'));
        this.classList.add('selected');
        if (payNowBtn) {
          payNowBtn.disabled = false;
          payNowBtn.dataset.bank = this.dataset.bank;
        }
      };
    });

    if (payNowBtn) {
      payNowBtn.onclick = () => {
        const bank = payNowBtn.dataset.bank;
        if (bank) processPayment(bank);
      };
    }

    const continueBtn = document.getElementById('continueShoppingBtn');
    if (continueBtn) {
      continueBtn.onclick = () => {
        closeModal('successModal');
        const inv = document.getElementById('inventoryGrid');
        if (inv) inv.scrollIntoView({behavior:'smooth'});
      };
    }

    if (inventoryGrid) {
      inventoryGrid.addEventListener('click', e => {
        const addBtn = e.target.closest('.add-to-cart-btn-card');
        if (addBtn) {
          e.stopPropagation();
          addToCart(addBtn.dataset.id);
        }
      });
    }

    // Chat
    const chatToggle = document.getElementById('chatToggle');
    const chatWindow = document.getElementById('chatWindow');
    if (chatToggle) {
      chatToggle.onclick = () => {
        if (chatWindow) chatWindow.classList.toggle('active');
      };
    }

    const chatClose = document.getElementById('chatClose');
    if (chatClose) chatClose.onclick = () => { if (chatWindow) chatWindow.classList.remove('active'); };

    document.querySelectorAll('.chat-type-btn').forEach(btn => {
      btn.onclick = () => initChatType(btn.dataset.type);
    });

    const chatBackBtn = document.getElementById('chatBackBtn');
    if (chatBackBtn) chatBackBtn.onclick = resetChat;

    const chatForm = document.getElementById('chatInputForm');
    const chatInput = document.getElementById('chatInput');
    if (chatForm) {
      chatForm.onsubmit = (e) => {
        e.preventDefault();
        const msg = chatInput.value.trim();
        if (!msg) return;
        addChatMessage(msg, 'user');
        chatInput.value = '';
        simulateBotResponse(msg);
      };
    }

    setTimeout(() => {
      const badge = document.getElementById('chatNotificationBadge');
      if (badge) badge.style.display = 'flex';
    }, 3000);

    initNavigation();

    console.log('✅ All systems ready!');
  }

  window.addToCart = addToCart;
  window.removeFromCart = removeFromCart;
  window.logout = logout;



  // ==================== DASHBOARD FUNCTIONALITY ====================

  const dashboardBtn = document.getElementById('dashboardBtn');
  if (dashboardBtn) {
    dashboardBtn.addEventListener('click', function() {
      openDashboard();
    });
  }

  function openDashboard() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

    if (!currentUser.email) {
      alert('Please log in to view your dashboard');
      return;
    }

    // Use studentNumber (old auth system field)
    document.getElementById('dashName').textContent = currentUser.name || currentUser.email.split('@')[0] || 'N/A';
    document.getElementById('dashStudentNo').textContent = currentUser.studentNumber || 'N/A';
    document.getElementById('dashEmail').textContent = currentUser.email || 'N/A';
    document.getElementById('dashPassword').textContent = '••••••••';
    document.getElementById('dashMemberSince').textContent = currentUser.memberSince || new Date().toLocaleDateString();

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    document.getElementById('dashItemsInCart').textContent = cart.length;

    const items = getItems();
    document.getElementById('dashItemsPosted').textContent = items.length;

    const dashboardModal = document.getElementById('dashboardModal');
    if (dashboardModal) {
      dashboardModal.style.display = 'block';
    }
  }

  // Update profile dropdown on page load to show studentNumber
  function updateProfileDropdownOnLoad() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');

    console.log('🔍 Loading user profile:', currentUser);

    if (currentUser && currentUser.email) {
      // Update student number display in dropdown
      const studentNoDisplay = document.getElementById('userStudentNoDisplay');
      if (studentNoDisplay) {
        studentNoDisplay.textContent = currentUser.studentNumber || 'N/A';
        console.log('✅ Student number displayed:', currentUser.studentNumber);
      } else {
        console.error('❌ userStudentNoDisplay element not found');
      }
    }
  }

  // Run when page loads
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateProfileDropdownOnLoad);
  } else {
    updateProfileDropdownOnLoad();
  }

  // Also update after login/signup
  const originalUpdateUIForUser = window.updateUIForUser || updateUIForUser;
  if (typeof originalUpdateUIForUser === 'function') {
    window.updateUIForUser = function() {
      originalUpdateUIForUser();
      updateProfileDropdownOnLoad();
    };
  }

  // ==================== END DASHBOARD FUNCTIONALITY ====================

})();
