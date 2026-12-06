// Scripts for Views/Food/Index.cshtml
// Dependencies (loaded by the view before this file): jQuery, Bootstrap, SignalR, Leaflet, FullCalendar v7 + Bootstrap 5 theme, Google Maps Places (optional)

(function () {
    'use strict';

    // ---------------------------------------------------------------------
    // SignalR: live viewer count
    // ---------------------------------------------------------------------
    let latestViewerCount = null;

    function applyViewerCount() {
        if (latestViewerCount === null) return;
        const countElem = document.getElementById('viewer-count');
        const textElem = document.getElementById('viewer-text');
        if (countElem && textElem) {
            countElem.innerText = latestViewerCount;
            textElem.innerText = (latestViewerCount === 1) ? 'User watching' : 'Users watching';
        }
    }

    if (typeof signalR !== 'undefined') {
        const connection = new signalR.HubConnectionBuilder()
            .withUrl('/viewingHub')
            .withAutomaticReconnect()
            .build();

        connection.on('UpdateViewerCount', function (count) {
            latestViewerCount = count;
            applyViewerCount();
        });

        connection.start().then(function () {
            connection.invoke('GetCurrentCount');
        }).catch(function (err) {
            console.error(err.toString());
        });
    }

    // ---------------------------------------------------------------------
    // Calendar + 3D Flip + Order Details & Checkout
    // ---------------------------------------------------------------------
    document.addEventListener('DOMContentLoaded', function () {
        const calendarEl = document.getElementById('foodCalendar');
        const flipCard = document.getElementById('foodFlipCard');
        const frontFace = document.getElementById('foodFlipFront');
        const backFace = document.getElementById('foodFlipBack');
        const btnFlipBack = document.getElementById('btnFlipBackToCalendar');
        const btnCloseDetails = document.getElementById('btnCloseFoodDetails');
        const detailDateTitle = document.getElementById('foodDetailDateTitle');
        const detailStatusBadges = document.getElementById('foodDetailStatusBadges');
        const detailBody = document.getElementById('foodDetailBody');
        const mapModalEl = document.getElementById('deliveryLocationMapModal');

        if (!calendarEl || !flipCard || typeof FullCalendar === 'undefined') return;

        // Ensure map modal lives directly under <body> so it never sits behind backdrops
        if (mapModalEl && mapModalEl.parentElement !== document.body) {
            document.body.appendChild(mapModalEl);
        }

        const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
        const MONTH_SHORT_NAMES = [
            'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
        ];
        const initialDateAttr = (flipCard.getAttribute('data-initial-date') || '').trim();
        const initialDate = DATE_REGEX.test(initialDateAttr) ? initialDateAttr : null;

        // Map of "YYYY-MM-DD" -> orderId for currently loaded range
        const ordersByDate = new Map();
        let isFlipped = false;
        let lastTriggerEl = null;

        // Shared Leaflet modal state
        let modalMap = null;
        let modalMarker = null;

        if (mapModalEl) {
            mapModalEl.addEventListener('shown.bs.modal', function () {
                if (modalMap) {
                    modalMap.invalidateSize();
                }
            });
        }

        function isoToSlug(isoDate) {
            if (!isoDate || !DATE_REGEX.test(isoDate)) return '';
            const parts = isoDate.split('-');
            const year = parts[0];
            const monthIdx = parseInt(parts[1], 10) - 1;
            const day = parts[2];
            if (monthIdx < 0 || monthIdx > 11) return '';
            return `${day}-${MONTH_SHORT_NAMES[monthIdx]}-${year}`;
        }

        function slugToIso(slug) {
            if (!slug) return null;
            const match = slug.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
            if (!match) return null;
            const monthIdx = MONTH_SHORT_NAMES.findIndex(function (m) {
                return m.toLowerCase() === match[2].toLowerCase();
            });
            if (monthIdx < 0) return null;
            const month = String(monthIdx + 1).padStart(2, '0');
            const day = String(parseInt(match[1], 10)).padStart(2, '0');
            return `${match[3]}-${month}-${day}`;
        }

        function formatCurrency(amount) {
            const num = Number(amount);
            return isNaN(num) ? '$0.00' : '$' + num.toFixed(2);
        }

        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text == null ? '' : String(text);
            return div.innerHTML;
        }

        function updateUrlForDate(dateStr, push) {
            if (!window.history || typeof window.history.pushState !== 'function') return;
            const slug = dateStr ? isoToSlug(dateStr) : '';
            const targetPath = slug ? `/Food/${slug}` : '/Food';
            if (window.location.pathname === targetPath) return;
            const state = { date: dateStr || null };
            if (push) {
                window.history.pushState(state, '', targetPath);
            } else {
                window.history.replaceState(state, '', targetPath);
            }
        }

        function getDateFromLocation() {
            const match = window.location.pathname.match(/^\/Food\/(\d{1,2}-[A-Za-z]{3}-\d{4})\/?$/i);
            return match ? slugToIso(match[1]) : null;
        }

        function syncFlipHeight() {
            const activeFace = isFlipped ? backFace : frontFace;
            if (!activeFace) return;
            const height = activeFace.offsetHeight;
            if (height > 0) {
                flipCard.style.minHeight = height + 'px';
            }
        }

        function setFlipped(nextFlipped) {
            isFlipped = Boolean(nextFlipped);
            flipCard.classList.toggle('is-flipped', isFlipped);

            frontFace.inert = isFlipped;
            frontFace.setAttribute('aria-hidden', String(isFlipped));

            backFace.inert = !isFlipped;
            backFace.setAttribute('aria-hidden', String(!isFlipped));

            syncFlipHeight();

            if (isFlipped) {
                if (btnFlipBack) {
                    btnFlipBack.focus({ preventScroll: true });
                }
            } else if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
                lastTriggerEl.focus({ preventScroll: true });
                lastTriggerEl = null;
            }
        }

        function closeDetails(pushUrl) {
            setFlipped(false);
            if (pushUrl) {
                updateUrlForDate(null, true);
            }
        }

        // Keep container height in sync whenever either face resizes (view switches, checkout expand, images loading)
        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(function () {
                window.requestAnimationFrame(syncFlipHeight);
            });
            ro.observe(frontFace);
            ro.observe(backFace);
        }
        window.addEventListener('resize', syncFlipHeight);

        if (btnFlipBack) {
            btnFlipBack.addEventListener('click', function () {
                closeDetails(true);
            });
        }

        if (btnCloseDetails) {
            btnCloseDetails.addEventListener('click', function () {
                closeDetails(true);
            });
        }

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && isFlipped) {
                // Do not flip back if a modal is currently open
                const reviewsModalEl = document.getElementById('foodReviewsModal');
                if (mapModalEl && mapModalEl.classList.contains('show')) return;
                if (reviewsModalEl && reviewsModalEl.classList.contains('show')) return;
                closeDetails(true);
            }
        });

        // -----------------------------------------------------------------
        // Interactive Ordering & Checkout wiring for loaded partial view
        // -----------------------------------------------------------------
        function initOrderDetailsInteractions(container) {
            const root = container.querySelector('.food-order-details-root');
            if (!root) return;

            // Update card header title & status badges
            const dateFormatted = root.getAttribute('data-date-formatted');
            if (dateFormatted) {
                detailDateTitle.textContent = dateFormatted;
            }

            const badgesTpl = root.querySelector('.food-status-badges-template');
            if (badgesTpl) {
                detailStatusBadges.innerHTML = badgesTpl.innerHTML;
                applyViewerCount();
            }

            // Initialize Bootstrap carousel if present
            const carouselEl = container.querySelector('#foodCarousel');
            if (carouselEl && typeof bootstrap !== 'undefined' && bootstrap.Carousel) {
                new bootstrap.Carousel(carouselEl);
            }

            // Re-sync height when photos finish loading
            container.querySelectorAll('img').forEach(function (img) {
                img.addEventListener('load', syncFlipHeight, { once: true });
            });

            const basePriceDisplay = container.querySelector('#basePriceDisplay');
            if (!basePriceDisplay) {
                syncFlipHeight();
                return;
            }

            const basePrice = parseFloat(basePriceDisplay.getAttribute('data-base-price')) || 0;
            const deliveryDisplay = container.querySelector('#deliveryChargeDisplay');
            const deliveryCharge = deliveryDisplay ? (parseFloat(deliveryDisplay.getAttribute('data-delivery')) || 0) : 0;
            const taxDisplay = container.querySelector('#taxDisplay');
            const taxRate = taxDisplay ? (parseFloat(taxDisplay.getAttribute('data-tax-rate')) || 0) : 0;

            const mainQtyInput = container.querySelector('#quantity');
            const lunchQtyBadge = container.querySelector('#lunchQtyBadge');
            const lunchTotalDisplay = container.querySelector('#lunchTotalDisplay');
            const grandTotalDisplay = container.querySelector('#grandTotalDisplay');
            const alaCarteSummaryContainer = container.querySelector('#alaCarteSummaryContainer');
            const alaCarteSummaryList = container.querySelector('#alaCarteSummaryList');

            function recalculateTotals() {
                let mainQty = mainQtyInput ? parseInt(mainQtyInput.value, 10) : 1;
                if (isNaN(mainQty) || mainQty < 1) mainQty = 1;

                const mainTotal = basePrice * mainQty;
                if (lunchQtyBadge) lunchQtyBadge.innerText = mainQty + 'x';
                if (lunchTotalDisplay) lunchTotalDisplay.innerText = formatCurrency(mainTotal);

                let alaCarteTotal = 0;

                container.querySelectorAll('.ala-carte-item').forEach(function (itemRow) {
                    const qtyInput = itemRow.querySelector('.ala-carte-qty');
                    const qty = parseInt(qtyInput ? qtyInput.value : '0', 10) || 0;
                    const price = parseFloat(itemRow.getAttribute('data-price')) || 0;
                    const lineTotal = price * qty;
                    alaCarteTotal += lineTotal;

                    const lineTotalElem = itemRow.querySelector('.ala-carte-line-total');
                    if (lineTotalElem) {
                        lineTotalElem.innerText = formatCurrency(lineTotal);
                        lineTotalElem.classList.toggle('text-dark', qty > 0);
                        lineTotalElem.classList.toggle('text-muted', qty <= 0);
                    }
                });

                const subtotal = mainTotal + alaCarteTotal;
                let taxAmount = 0;
                if (taxRate > 0) {
                    taxAmount = (subtotal * taxRate) / 100;
                    if (taxDisplay) {
                        taxDisplay.innerText = formatCurrency(taxAmount);
                    }
                }

                const grandTotal = subtotal + deliveryCharge + taxAmount;
                if (grandTotalDisplay) {
                    grandTotalDisplay.innerText = formatCurrency(grandTotal);
                }
            }

            if (mainQtyInput) {
                mainQtyInput.addEventListener('input', recalculateTotals);
                mainQtyInput.addEventListener('change', recalculateTotals);
            }

            const btnMainQtyPlus = container.querySelector('#btnMainQtyPlus');
            if (btnMainQtyPlus && mainQtyInput) {
                btnMainQtyPlus.addEventListener('click', function () {
                    mainQtyInput.value = (parseInt(mainQtyInput.value, 10) || 0) + 1;
                    recalculateTotals();
                });
            }

            const btnMainQtyMinus = container.querySelector('#btnMainQtyMinus');
            if (btnMainQtyMinus && mainQtyInput) {
                btnMainQtyMinus.addEventListener('click', function () {
                    const currentVal = parseInt(mainQtyInput.value, 10) || 1;
                    if (currentVal > 1) {
                        mainQtyInput.value = currentVal - 1;
                        recalculateTotals();
                    }
                });
            }

            container.querySelectorAll('.btn-plus').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    const input = this.parentElement.querySelector('.ala-carte-qty');
                    if (input) {
                        input.value = (parseInt(input.value, 10) || 0) + 1;
                        recalculateTotals();
                    }
                });
            });

            container.querySelectorAll('.btn-minus').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    const input = this.parentElement.querySelector('.ala-carte-qty');
                    if (input) {
                        const val = parseInt(input.value, 10) || 0;
                        if (val > 0) {
                            input.value = val - 1;
                            recalculateTotals();
                        }
                    }
                });
            });

            // Checkout section wiring
            const btnOrderNow = container.querySelector('#btnOrderNow');
            const completeOrderSection = container.querySelector('#completeOrderSection');
            const btnCancelOrderSection = container.querySelector('#btnCancelOrderSection');

            function saveFoodCustomerDetails() {
                if (typeof localStorage === 'undefined') return;
                const email = container.querySelector('#FoodCustomerEmail')?.value?.trim();
                const phone = container.querySelector('#FoodPhoneNumber')?.value?.trim();
                const addrInput = container.querySelector('#FoodDeliveryAddress');
                const uptownSelect = container.querySelector('#uptownLocationSelect');
                const radioHome = container.querySelector('#deliveryTypeHome');
                const radioUptown = container.querySelector('#deliveryTypeUptown');

                if (email) localStorage.setItem('customer_email', email);
                if (phone) localStorage.setItem('customer_phone', phone);

                const isUptown = radioUptown && (
                    radioUptown.checked ||
                    (radioUptown.getAttribute('type') === 'hidden' && radioUptown.value === 'Uptown')
                );
                const isHome = radioHome && (
                    radioHome.checked ||
                    (radioHome.getAttribute('type') === 'hidden' && radioHome.value === 'Home')
                );

                if (radioHome && radioUptown && radioHome.type === 'radio' && radioUptown.type === 'radio') {
                    localStorage.setItem('customer_delivery_type', isUptown ? 'Uptown' : 'Home');
                }

                if (isHome && addrInput) {
                    const addrVal = addrInput.value.trim();
                    if (addrVal && !addrVal.startsWith('Uptown Pickup:')) {
                        localStorage.setItem('customer_home_address', addrVal);
                    }
                }

                if (uptownSelect && uptownSelect.value) {
                    localStorage.setItem('customer_uptown_location', uptownSelect.value);
                }
            }

            function populateSavedFoodCustomerDetails() {
                if (typeof localStorage === 'undefined') return;
                const savedEmail = localStorage.getItem('customer_email');
                const savedPhone = localStorage.getItem('customer_phone');
                const savedDeliveryType = localStorage.getItem('customer_delivery_type');
                const savedHomeAddr = localStorage.getItem('customer_home_address');
                const savedUptownLoc = localStorage.getItem('customer_uptown_location');

                const emailInput = container.querySelector('#FoodCustomerEmail');
                const phoneInput = container.querySelector('#FoodPhoneNumber');
                const addrInput = container.querySelector('#FoodDeliveryAddress');
                const uptownSelect = container.querySelector('#uptownLocationSelect');
                const selectedLocDisplay = container.querySelector('#selectedLocationNameDisplay');
                const radioHome = container.querySelector('#deliveryTypeHome');
                const radioUptown = container.querySelector('#deliveryTypeUptown');
                const homeAddrContainer = container.querySelector('#homeAddressContainer');
                const uptownLocContainer = container.querySelector('#uptownLocationContainer');

                if (savedEmail && emailInput && !emailInput.value) {
                    emailInput.value = savedEmail;
                }
                if (savedPhone && phoneInput && !phoneInput.value) {
                    phoneInput.value = savedPhone;
                }
                if (savedHomeAddr && addrInput && (!addrInput.value || addrInput.value.startsWith('Uptown Pickup:'))) {
                    addrInput.value = savedHomeAddr;
                }
                if (savedUptownLoc && uptownSelect) {
                    const hasOption = Array.from(uptownSelect.options).some(function (opt) {
                        return opt.value === savedUptownLoc;
                    });
                    if (hasOption) {
                        uptownSelect.value = savedUptownLoc;
                        if (selectedLocDisplay) {
                            selectedLocDisplay.textContent = savedUptownLoc;
                        }
                    }
                }

                // Restore saved delivery method (Home vs Uptown) when both options are available
                if (savedDeliveryType && radioHome && radioUptown && radioHome.type === 'radio' && radioUptown.type === 'radio') {
                    if (savedDeliveryType === 'Uptown') {
                        radioUptown.checked = true;
                        radioHome.checked = false;
                        if (homeAddrContainer) homeAddrContainer.style.display = 'none';
                        if (uptownLocContainer) uptownLocContainer.style.display = 'block';
                        if (addrInput) addrInput.required = false;
                    } else if (savedDeliveryType === 'Home') {
                        radioHome.checked = true;
                        radioUptown.checked = false;
                        if (homeAddrContainer) homeAddrContainer.style.display = 'block';
                        if (uptownLocContainer) uptownLocContainer.style.display = 'none';
                        if (addrInput) addrInput.required = true;
                    }
                }
            }

            populateSavedFoodCustomerDetails();

            const foodEmailInput = container.querySelector('#FoodCustomerEmail');
            if (foodEmailInput) {
                foodEmailInput.addEventListener('change', saveFoodCustomerDetails);
            }

            const foodPhoneInput = container.querySelector('#FoodPhoneNumber');
            if (foodPhoneInput) {
                foodPhoneInput.addEventListener('input', function (e) {
                    const x = e.target.value.replace(/\D/g, '').match(/(\d{0,3})(\d{0,3})(\d{0,4})/);
                    e.target.value = !x[2] ? x[1] : '(' + x[1] + ') ' + x[2] + (x[3] ? '-' + x[3] : '');
                });
                foodPhoneInput.addEventListener('change', saveFoodCustomerDetails);
            }

            const foodAddrInputEl = container.querySelector('#FoodDeliveryAddress');
            if (foodAddrInputEl) {
                foodAddrInputEl.addEventListener('change', saveFoodCustomerDetails);
            }

            const foodCheckoutForm = container.querySelector('#food-checkout-form');
            if (foodCheckoutForm) {
                foodCheckoutForm.addEventListener('submit', saveFoodCustomerDetails);
            }

            // Google Places Autocomplete for FoodDeliveryAddress
            if (typeof google !== 'undefined' && google.maps && google.maps.places) {
                if (foodAddrInputEl) {
                    const autocomplete = new google.maps.places.Autocomplete(foodAddrInputEl);
                    autocomplete.setFields(['address_components', 'formatted_address']);
                    autocomplete.addListener('place_changed', saveFoodCustomerDetails);
                }
            }

            // Delivery method radio toggle (Home vs Uptown)
            const $container = typeof $ !== 'undefined' ? $(container) : null;
            if ($container) {
                $container.find('.delivery-type-radio').on('change', function () {
                    const isHome = $container.find('#deliveryTypeHome').is(':checked');
                    if (isHome) {
                        $container.find('#homeAddressContainer').slideDown(200, syncFlipHeight);
                        $container.find('#FoodDeliveryAddress').prop('required', true);
                        if (foodAddrInputEl && foodAddrInputEl.value.startsWith('Uptown Pickup:')) {
                            foodAddrInputEl.value = (typeof localStorage !== 'undefined' && localStorage.getItem('customer_home_address')) || '';
                        }
                        $container.find('#uptownLocationContainer').slideUp(200, syncFlipHeight);
                    } else {
                        $container.find('#homeAddressContainer').slideUp(200, syncFlipHeight);
                        $container.find('#FoodDeliveryAddress').prop('required', false);
                        $container.find('#uptownLocationContainer').slideDown(200, syncFlipHeight);
                    }
                    saveFoodCustomerDetails();
                });

                $container.find('#uptownLocationSelect').on('change', function () {
                    const selName = $(this).val();
                    $container.find('#selectedLocationNameDisplay').text(selName);
                    saveFoodCustomerDetails();
                });

                $container.find('#btnOpenLocationMap').on('click', function (e) {
                    e.preventDefault();
                    if (!mapModalEl || typeof L === 'undefined') return;

                    const $selectedOpt = $container.find('#uptownLocationSelect option:selected');
                    const locName = $selectedOpt.data('name') || $selectedOpt.val();
                    const locDesc = $selectedOpt.data('desc') || '';
                    const lat = parseFloat($selectedOpt.data('lat')) || 35.2271;
                    const lng = parseFloat($selectedOpt.data('lng')) || -80.8431;

                    $('#mapModalLocationName').text(locName);
                    $('#mapModalDescription').text(locDesc ? locDesc : 'Charlotte Uptown delivery pickup location.');

                    const mapModal = bootstrap.Modal.getOrCreateInstance(mapModalEl);
                    mapModal.show();

                    setTimeout(function () {
                        if (!modalMap) {
                            modalMap = L.map('modalLeafletMap').setView([lat, lng], 16);
                            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                                attribution: '&copy; OpenStreetMap contributors'
                            }).addTo(modalMap);
                        } else {
                            modalMap.invalidateSize();
                            modalMap.setView([lat, lng], 16);
                        }

                        if (modalMarker) {
                            modalMap.removeLayer(modalMarker);
                        }

                        modalMarker = L.marker([lat, lng]).addTo(modalMap)
                            .bindPopup(`<strong>${escapeHtml(locName)}</strong><br/>${escapeHtml(locDesc)}`)
                            .openPopup();
                    }, 300);
                });
            }

            if (btnCancelOrderSection && completeOrderSection) {
                btnCancelOrderSection.addEventListener('click', function () {
                    if (typeof $ !== 'undefined') {
                        $(completeOrderSection).slideUp(300, function () {
                            syncFlipHeight();
                        });
                    } else {
                        completeOrderSection.style.display = 'none';
                        syncFlipHeight();
                    }
                    if (btnOrderNow) {
                        btnOrderNow.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                });
            }

            if (btnOrderNow && completeOrderSection) {
                btnOrderNow.addEventListener('click', function () {
                    const cartContainer = container.querySelector('#food-cart-data-container');
                    if (cartContainer) {
                        cartContainer.innerHTML = '';

                        const adminOrderId = btnOrderNow.getAttribute('data-admin-order-id');
                        const mainQty = parseInt(mainQtyInput ? mainQtyInput.value : '1', 10) || 1;

                        cartContainer.innerHTML += `<input type="hidden" name="AdminFoodOrderId" value="${escapeHtml(adminOrderId)}" />`;
                        cartContainer.innerHTML += `<input type="hidden" name="MainQuantity" value="${mainQty}" />`;

                        const deliveryUptown = container.querySelector('#deliveryTypeUptown');
                        const isUptownSelected = deliveryUptown && (
                            deliveryUptown.checked ||
                            (deliveryUptown.getAttribute('type') === 'hidden' && deliveryUptown.value === 'Uptown')
                        );
                        if (isUptownSelected) {
                            const locSelect = container.querySelector('#uptownLocationSelect');
                            const selectedLocName = (locSelect && locSelect.value) ? locSelect.value : 'Uptown Charlotte';
                            const addrEl = container.querySelector('#FoodDeliveryAddress');
                            if (addrEl) addrEl.value = 'Uptown Pickup: ' + selectedLocName;
                        }

                        container.querySelectorAll('.ala-carte-item').forEach(function (itemRow) {
                            const id = itemRow.getAttribute('data-id');
                            const qtyInput = itemRow.querySelector('.ala-carte-qty');
                            const qty = parseInt(qtyInput ? qtyInput.value : '0', 10) || 0;
                            if (qty > 0) {
                                cartContainer.innerHTML += `<input type="hidden" name="AlaCarteQuantities[${escapeHtml(id)}]" value="${qty}" />`;
                            }
                        });
                    }

                    const afterShow = function () {
                        syncFlipHeight();
                        populateSavedFoodCustomerDetails();

                        window.requestAnimationFrame(function () {
                            syncFlipHeight();
                            const nav = document.querySelector('nav.navbar') || document.querySelector('header');
                            const navHeight = nav ? nav.getBoundingClientRect().height : 64;
                            const navOffset = Math.max(76, navHeight + 16);
                            const targetY = completeOrderSection.getBoundingClientRect().top + window.scrollY - navOffset;
                            window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });

                            const emailEl = container.querySelector('#FoodCustomerEmail');
                            if (emailEl) {
                                if (!emailEl.value) {
                                    emailEl.focus({ preventScroll: true });
                                } else {
                                    const phoneEl = container.querySelector('#FoodPhoneNumber');
                                    if (phoneEl && !phoneEl.value) phoneEl.focus({ preventScroll: true });
                                }
                            }
                        });
                    };

                    if (typeof $ !== 'undefined') {
                        $(completeOrderSection).slideDown(350, afterShow);
                    } else {
                        completeOrderSection.style.display = 'block';
                        afterShow();
                    }
                });
            }

            recalculateTotals();
            syncFlipHeight();
        }

        function fetchAndShowOrder(url, dateStr, triggerEl, pushUrl) {
            lastTriggerEl = triggerEl || document.activeElement;

            detailDateTitle.textContent = 'Loading Menu...';
            detailStatusBadges.innerHTML = '';
            detailBody.innerHTML = `
                <div class="text-center py-5">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="text-muted mt-2 mb-0">Loading food menu details...</p>
                </div>`;

            if (pushUrl && dateStr) {
                updateUrlForDate(dateStr, true);
            }
            setFlipped(true);

            fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' } })
                .then(function (response) {
                    if (response.status === 404) {
                        const err = new Error('Not found');
                        err.isNotFound = true;
                        throw err;
                    }
                    if (!response.ok) {
                        throw new Error(`HTTP ${response.status}`);
                    }
                    return response.text();
                })
                .then(function (html) {
                    detailBody.innerHTML = html;
                    initOrderDetailsInteractions(detailBody);
                })
                .catch(function (err) {
                    console.error('Error loading order details:', err);
                    detailDateTitle.textContent = dateStr ? isoToSlug(dateStr) : 'Menu Details';
                    detailBody.innerHTML = err.isNotFound
                        ? `<div class="alert alert-warning mb-0">
                               <i class="bi bi-calendar-x me-2"></i>
                               No food menu was found for <strong>${escapeHtml(dateStr ? isoToSlug(dateStr) : 'this date')}</strong>. Click <strong>Back to Calendar</strong> to browse available dates.
                           </div>`
                        : `<div class="alert alert-danger mb-0">
                               <i class="bi bi-exclamation-triangle me-2"></i>
                               Could not load menu details for this date. Please try again.
                           </div>`;
                    syncFlipHeight();
                });
        }

        function openOrderDetails(orderId, dateStr, triggerEl, pushUrl) {
            if (!orderId) return;
            fetchAndShowOrder(`/Food/OrderDetails/${encodeURIComponent(orderId)}`, dateStr, triggerEl, pushUrl);
        }

        function openOrderByDate(dateStr, triggerEl, pushUrl) {
            if (!dateStr || !DATE_REGEX.test(dateStr)) return;
            fetchAndShowOrder(`/Food/OrderDetailsByDate/${encodeURIComponent(dateStr)}`, dateStr, triggerEl, pushUrl);
        }

        function highlightOrderDates(events) {
            ordersByDate.clear();
            events.forEach(function (ev) {
                const dateKey = ev.startStr ? ev.startStr.slice(0, 10) : '';
                const orderId = ev.extendedProps && ev.extendedProps.orderId ? ev.extendedProps.orderId : Number(ev.id);
                if (dateKey && orderId) {
                    ordersByDate.set(dateKey, orderId);
                }
            });

            calendarEl.querySelectorAll('[role="cell"][data-date]').forEach(function (cell) {
                const dateStr = cell.getAttribute('data-date');
                if (dateStr && ordersByDate.has(dateStr)) {
                    cell.classList.add('food-has-order');
                } else {
                    cell.classList.remove('food-has-order');
                }
            });
        }

        const calendarOptions = {
            initialView: 'dayGridMonth',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,dayGridWeek,listWeek'
            },
            height: 540,
            fixedWeekCount: false,

            // Automatically called on initial render and whenever the user clicks prev/next/today or changes views
            events: function (fetchInfo, successCallback, failureCallback) {
                const start = fetchInfo.startStr.slice(0, 10);
                const end = fetchInfo.endStr.slice(0, 10);
                const url = `/Food/CalendarOrders?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;

                fetch(url, { headers: { 'Accept': 'application/json' } })
                    .then(function (response) {
                        if (!response.ok) {
                            throw new Error(`Failed to load food orders (HTTP ${response.status})`);
                        }
                        return response.json();
                    })
                    .then(function (data) {
                        successCallback(data);
                    })
                    .catch(function (err) {
                        console.error('Error loading calendar food orders:', err);
                        failureCallback(err);
                    });
            },

            eventContent: function (arg) {
                const price = arg.event.extendedProps && typeof arg.event.extendedProps.price === 'number'
                    ? '$' + arg.event.extendedProps.price.toFixed(2)
                    : '';

                const wrapper = document.createElement('div');
                wrapper.className = 'food-calendar-badge';

                const icon = document.createElement('i');
                icon.className = 'bi bi-egg-fried';
                wrapper.appendChild(icon);

                const label = document.createElement('span');
                label.textContent = price ? `Menu · ${price}` : 'Food Menu';
                wrapper.appendChild(label);

                return { domNodes: [wrapper] };
            },

            eventClick: function (info) {
                info.jsEvent.preventDefault();
                const orderId = info.event.extendedProps && info.event.extendedProps.orderId
                    ? info.event.extendedProps.orderId
                    : Number(info.event.id);
                const dateStr = info.event.startStr ? info.event.startStr.slice(0, 10) : '';
                openOrderDetails(orderId, dateStr, info.el, true);
            },

            dateClick: function (info) {
                const orderId = ordersByDate.get(info.dateStr);
                if (orderId) {
                    openOrderDetails(orderId, info.dateStr, info.dayEl, true);
                }
            },

            eventsSet: function (events) {
                highlightOrderDates(events);
                syncFlipHeight();
            }
        };

        if (initialDate) {
            calendarOptions.initialDate = initialDate;
        }

        const calendar = new FullCalendar.Calendar(calendarEl, calendarOptions);
        calendar.render();
        syncFlipHeight();

        // Handle browser Back / Forward buttons
        window.addEventListener('popstate', function () {
            const urlDate = getDateFromLocation();
            if (urlDate) {
                calendar.gotoDate(urlDate);
                openOrderByDate(urlDate, null, false);
            } else if (isFlipped) {
                setFlipped(false);
            }
        });

        // If user landed directly on /Food/dd-MMM-yyyy, flip open that day's menu immediately
        if (initialDate) {
            openOrderByDate(initialDate, null, false);
        }
    });
})();
