// Customer Food Reviews modal & star rating for Views/Food/Index.cshtml
// Dependencies: Bootstrap 5 Modal

(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', function () {
        const modalEl = document.getElementById('foodReviewsModal');
        const form = document.getElementById('foodReviewForm');
        const starButtons = document.querySelectorAll('#reviewStarGroup .review-star-btn');
        const ratingInput = document.getElementById('reviewRatingValue');
        const ratingLabel = document.getElementById('reviewRatingLabel');
        const emailInput = document.getElementById('reviewCustomerEmail');
        const textInput = document.getElementById('reviewTextInput');
        const charCountEl = document.getElementById('reviewCharCount');
        const feedbackEl = document.getElementById('reviewFormFeedback');
        const submitBtn = document.getElementById('btnSubmitFoodReview');
        const listEl = document.getElementById('foodReviewsList');
        const summaryBadge = document.getElementById('reviewsSummaryBadge');
        const countBadges = document.querySelectorAll('.review-count-badge');

        if (!modalEl || !form || !listEl) return;

        // Mount directly under <body> so the modal is never trapped inside the 3D flip stacking context
        if (modalEl.parentElement !== document.body) {
            document.body.appendChild(modalEl);
        }

        const RATING_LABELS = {
            1: '1 / 5 - Poor',
            2: '2 / 5 - Fair',
            3: '3 / 5 - Good',
            4: '4 / 5 - Very Good',
            5: '5 / 5 - Excellent'
        };

        let selectedRating = 0;

        function paintStars(value) {
            starButtons.forEach(function (btn) {
                const starVal = parseInt(btn.getAttribute('data-rating'), 10);
                btn.classList.toggle('is-active', starVal <= value);
            });
            if (ratingLabel) {
                ratingLabel.textContent = value > 0 ? RATING_LABELS[value] : 'Select stars';
            }
        }

        starButtons.forEach(function (btn) {
            const val = parseInt(btn.getAttribute('data-rating'), 10);
            btn.addEventListener('mouseenter', function () {
                paintStars(val);
            });
            btn.addEventListener('click', function () {
                selectedRating = val;
                if (ratingInput) ratingInput.value = String(val);
                paintStars(selectedRating);
            });
        });

        const starGroup = document.getElementById('reviewStarGroup');
        if (starGroup) {
            starGroup.addEventListener('mouseleave', function () {
                paintStars(selectedRating);
            });
        }

        function updateCharCount() {
            if (!textInput || !charCountEl) return;
            const len = textInput.value.length;
            charCountEl.textContent = `${len} / 1000`;
        }

        if (textInput) {
            textInput.addEventListener('input', updateCharCount);
            updateCharCount();
        }

        function showFeedback(type, message) {
            if (!feedbackEl) return;
            feedbackEl.className = `alert alert-${type} py-2 px-3 small mb-3`;
            feedbackEl.textContent = message;
        }

        function clearFeedback() {
            if (!feedbackEl) return;
            feedbackEl.className = 'alert py-2 px-3 small d-none mb-3';
            feedbackEl.textContent = '';
        }

        function containsUnsafeMarkup(text) {
            if (!text) return false;
            if (text.indexOf('<') !== -1 || text.indexOf('>') !== -1) return true;
            return /(javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|on\w+\s*=)/i.test(text);
        }

        function getActiveAdminFoodOrderId() {
            const flipCard = document.getElementById('foodFlipCard');
            if (!flipCard || !flipCard.classList.contains('is-flipped')) return null;
            const root = document.querySelector('#foodDetailBody .food-order-details-root');
            if (!root) return null;
            const parsed = parseInt(root.getAttribute('data-order-id') || '', 10);
            return isNaN(parsed) ? null : parsed;
        }

        function renderStarIcons(rating) {
            const frag = document.createDocumentFragment();
            for (let i = 1; i <= 5; i++) {
                const icon = document.createElement('i');
                icon.className = i <= rating ? 'bi bi-star-fill text-warning me-1' : 'bi bi-star text-muted opacity-50 me-1';
                frag.appendChild(icon);
            }
            return frag;
        }

        function renderReviews(data) {
            const count = data && typeof data.count === 'number' ? data.count : 0;
            const avg = data && typeof data.averageRating === 'number' ? data.averageRating : 0;
            const reviews = (data && Array.isArray(data.reviews)) ? data.reviews : [];

            countBadges.forEach(function (badge) {
                badge.textContent = String(count);
                badge.classList.toggle('d-none', count === 0);
            });

            if (summaryBadge) {
                if (count > 0) {
                    summaryBadge.textContent = `${avg.toFixed(1)} / 5 (${count} ${count === 1 ? 'review' : 'reviews'})`;
                    summaryBadge.classList.remove('d-none');
                } else {
                    summaryBadge.classList.add('d-none');
                }
            }

            listEl.innerHTML = '';

            if (reviews.length === 0) {
                const empty = document.createElement('div');
                empty.className = 'text-center text-muted py-4 small';
                empty.textContent = 'No reviews yet. Be the first to share your feedback!';
                listEl.appendChild(empty);
                return;
            }

            reviews.forEach(function (rev) {
                const card = document.createElement('div');
                card.className = 'border rounded-3 p-3 mb-2 bg-white';

                const topRow = document.createElement('div');
                topRow.className = 'd-flex justify-content-between align-items-center flex-wrap gap-2 mb-1';

                const leftGroup = document.createElement('div');
                leftGroup.className = 'd-flex align-items-center gap-2 flex-wrap';

                const starsWrap = document.createElement('span');
                starsWrap.appendChild(renderStarIcons(rev.rating || 0));
                leftGroup.appendChild(starsWrap);

                const emailSpan = document.createElement('span');
                emailSpan.className = 'fw-semibold small text-dark';
                emailSpan.textContent = rev.maskedEmail || '***';
                leftGroup.appendChild(emailSpan);

                if (rev.menuDate) {
                    const menuBadge = document.createElement('span');
                    menuBadge.className = 'badge bg-light text-secondary border small';
                    menuBadge.textContent = 'Menu: ' + rev.menuDate;
                    leftGroup.appendChild(menuBadge);
                }

                const dateSpan = document.createElement('span');
                dateSpan.className = 'text-muted small';
                dateSpan.textContent = rev.createdAt || '';

                topRow.appendChild(leftGroup);
                topRow.appendChild(dateSpan);

                const bodyP = document.createElement('p');
                bodyP.className = 'mb-0 small text-dark';
                bodyP.style.whiteSpace = 'pre-wrap';
                bodyP.style.wordBreak = 'break-word';
                bodyP.textContent = rev.reviewText || '';

                card.appendChild(topRow);
                card.appendChild(bodyP);
                listEl.appendChild(card);
            });
        }

        function loadReviews() {
            return fetch('/Food/Reviews', { headers: { 'Accept': 'application/json' } })
                .then(function (res) {
                    if (!res.ok) throw new Error('HTTP ' + res.status);
                    return res.json();
                })
                .then(function (data) {
                    renderReviews(data);
                })
                .catch(function (err) {
                    console.error('Error loading reviews:', err);
                    listEl.innerHTML = '';
                    const errDiv = document.createElement('div');
                    errDiv.className = 'alert alert-danger small mb-0';
                    errDiv.textContent = 'Could not load reviews right now. Please try again.';
                    listEl.appendChild(errDiv);
                });
        }

        function openReviewsModal() {
            clearFeedback();
            if (emailInput && !emailInput.value && typeof localStorage !== 'undefined') {
                const savedEmail = localStorage.getItem('customer_email');
                if (savedEmail) emailInput.value = savedEmail;
            }

            if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                bootstrap.Modal.getOrCreateInstance(modalEl).show();
            }
            loadReviews();
        }

        document.querySelectorAll('.btn-open-food-reviews').forEach(function (btn) {
            btn.addEventListener('click', openReviewsModal);
        });

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            clearFeedback();

            const email = (emailInput ? emailInput.value : '').trim();
            const text = (textInput ? textInput.value : '').trim();
            const rating = selectedRating;

            if (rating < 1 || rating > 5) {
                showFeedback('warning', 'Please select a star rating (1 to 5 stars).');
                return;
            }
            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showFeedback('warning', 'Please enter a valid email address.');
                if (emailInput) emailInput.focus();
                return;
            }
            if (!text) {
                showFeedback('warning', 'Please write your review before submitting.');
                if (textInput) textInput.focus();
                return;
            }
            if (text.length > 1000) {
                showFeedback('warning', 'Review cannot exceed 1000 characters.');
                return;
            }
            if (containsUnsafeMarkup(text)) {
                showFeedback('danger', 'HTML tags, scripts, or code snippets are not allowed in reviews.');
                return;
            }

            const tokenInput = form.querySelector('input[name="__RequestVerificationToken"]');
            const token = tokenInput ? tokenInput.value : '';

            if (submitBtn) submitBtn.disabled = true;

            fetch('/Food/Reviews', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'RequestVerificationToken': token
                },
                body: JSON.stringify({
                    adminFoodOrderId: getActiveAdminFoodOrderId(),
                    customerEmail: email,
                    rating: rating,
                    reviewText: text
                })
            })
                .then(function (res) {
                    return res.json().then(function (body) {
                        return { ok: res.ok, body: body };
                    });
                })
                .then(function (result) {
                    if (!result.ok) {
                        showFeedback('danger', (result.body && result.body.error) || 'Could not submit review.');
                        return;
                    }

                    if (typeof localStorage !== 'undefined' && email) {
                        localStorage.setItem('customer_email', email);
                    }

                    selectedRating = 0;
                    if (ratingInput) ratingInput.value = '0';
                    paintStars(0);
                    if (textInput) textInput.value = '';
                    updateCharCount();

                    showFeedback('success', 'Thank you! Your review has been posted.');
                    loadReviews();
                })
                .catch(function (err) {
                    console.error('Error submitting review:', err);
                    showFeedback('danger', 'Could not submit review. Please try again.');
                })
                .finally(function () {
                    if (submitBtn) submitBtn.disabled = false;
                });
        });

        // Preload review count badge on initial page load
        loadReviews();
    });
})();
