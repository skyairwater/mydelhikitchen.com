// Scripts for Views/Food/Index.cshtml
// Dependencies (loaded by the view before this file): jQuery, Bootstrap, SignalR, Leaflet, Google Maps Places (optional)

(function () {
    'use strict';

    // ---------------------------------------------------------------------
    // SignalR: live viewer count
    // ---------------------------------------------------------------------
    const connection = new signalR.HubConnectionBuilder()
        .withUrl("/viewingHub")
        .withAutomaticReconnect()
        .build();

    connection.on("UpdateViewerCount", (count) => {
        const countElem = document.getElementById('viewer-count');
        const textElem = document.getElementById('viewer-text');
        if (countElem && textElem) {
            countElem.innerText = count;
            textElem.innerText = (count === 1) ? "User watching" : "Users watching";
        }
    });

    connection.start().then(() => {
        console.log("SignalR Connected");
        connection.invoke("GetCurrentCount");
    }).catch(err => console.error(err.toString()));

    // ---------------------------------------------------------------------
    // Menu ordering (only when a menu is rendered on the page)
    // ---------------------------------------------------------------------
    document.addEventListener('DOMContentLoaded', function () {
        const basePriceDisplay = document.getElementById('basePriceDisplay');
        if (!basePriceDisplay) return; // no menu available

        const basePrice = parseFloat(basePriceDisplay.getAttribute('data-base-price')) || 0;
        const deliveryCharge = parseFloat(document.getElementById('deliveryChargeDisplay').getAttribute('data-delivery')) || 0;
        const taxDisplay = document.getElementById('taxDisplay');
        const taxRate = taxDisplay ? (parseFloat(taxDisplay.getAttribute('data-tax-rate')) || 0) : 0;
        const mainQtyInput = document.getElementById('quantity');
        const lunchQtyBadge = document.getElementById('lunchQtyBadge');
        const lunchTotalDisplay = document.getElementById('lunchTotalDisplay');
        const grandTotalDisplay = document.getElementById('grandTotalDisplay');
        const alaCarteSummaryContainer = document.getElementById('alaCarteSummaryContainer');
        const alaCarteSummaryList = document.getElementById('alaCarteSummaryList');

        function getCurrencyFormat(amount) {
            return '$' + amount.toFixed(2);
        }

        function recalculateTotals() {
            let mainQty = parseInt(mainQtyInput.value);
            if (isNaN(mainQty) || mainQty < 1) mainQty = 1;

            let mainTotal = basePrice * mainQty;
            if (lunchQtyBadge) {
                lunchQtyBadge.innerText = mainQty + 'x';
            }
            if (lunchTotalDisplay) {
                lunchTotalDisplay.innerText = getCurrencyFormat(mainTotal);
            }
            let alaCarteTotal = 0;
            let hasAlaCarte = false;

            alaCarteSummaryList.innerHTML = '';

            document.querySelectorAll('.ala-carte-item').forEach(function (itemRow) {
                const qtyInput = itemRow.querySelector('.ala-carte-qty');
                const qty = parseInt(qtyInput.value) || 0;

                if (qty > 0) {
                    hasAlaCarte = true;
                    const name = itemRow.getAttribute('data-name');
                    const price = parseFloat(itemRow.getAttribute('data-price')) || 0;
                    const lineTotal = price * qty;
                    alaCarteTotal += lineTotal;

                    // Add to summary list
                    const lineElem = document.createElement('div');
                    lineElem.className = 'd-flex justify-content-between text-muted mb-1';
                    lineElem.innerHTML = `<span>${qty}x ${name}</span><span>${getCurrencyFormat(lineTotal)}</span>`;
                    alaCarteSummaryList.appendChild(lineElem);
                }
            });

            if (hasAlaCarte) {
                alaCarteSummaryContainer.classList.remove('d-none');
            } else {
                alaCarteSummaryContainer.classList.add('d-none');
            }

            const subtotal = mainTotal + alaCarteTotal;
            let taxAmount = 0;
            if (taxRate > 0) {
                taxAmount = (subtotal * taxRate) / 100;
                if (taxDisplay) {
                    taxDisplay.innerText = getCurrencyFormat(taxAmount);
                }
            }

            const grandTotal = subtotal + deliveryCharge + taxAmount;
            grandTotalDisplay.innerText = getCurrencyFormat(grandTotal);
        }

        if (mainQtyInput) {
            mainQtyInput.addEventListener('input', recalculateTotals);
            mainQtyInput.addEventListener('change', recalculateTotals);
        }

        const btnMainQtyPlus = document.getElementById('btnMainQtyPlus');
        if (btnMainQtyPlus) {
            btnMainQtyPlus.addEventListener('click', function () {
                mainQtyInput.value = (parseInt(mainQtyInput.value) || 0) + 1;
                recalculateTotals();
            });
        }

        const btnMainQtyMinus = document.getElementById('btnMainQtyMinus');
        if (btnMainQtyMinus) {
            btnMainQtyMinus.addEventListener('click', function () {
                let currentVal = parseInt(mainQtyInput.value) || 1;
                if (currentVal > 1) {
                    mainQtyInput.value = currentVal - 1;
                    recalculateTotals();
                }
            });
        }

        document.querySelectorAll('.btn-plus').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const input = this.parentElement.querySelector('.ala-carte-qty');
                input.value = parseInt(input.value) + 1;
                recalculateTotals();
            });
        });

        document.querySelectorAll('.btn-minus').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const input = this.parentElement.querySelector('.ala-carte-qty');
                let val = parseInt(input.value);
                if (val > 0) {
                    input.value = val - 1;
                    recalculateTotals();
                }
            });
        });

        // Toggle inline order section at bottom
        const btnOrderNow = document.getElementById('btnOrderNow');
        const completeOrderSection = document.getElementById('completeOrderSection');
        const btnCancelOrderSection = document.getElementById('btnCancelOrderSection');

        if (btnCancelOrderSection && completeOrderSection) {
            btnCancelOrderSection.addEventListener('click', function () {
                $(completeOrderSection).slideUp(300);
                btnOrderNow.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
        }

        // Phone formatting for Food checkout
        const foodPhoneInput = document.getElementById('FoodPhoneNumber');
        if (foodPhoneInput) {
            foodPhoneInput.addEventListener('input', function (e) {
                let x = e.target.value.replace(/\D/g, '').match(/(\d{0,3})(\d{0,3})(\d{0,4})/);
                e.target.value = !x[2] ? x[1] : '(' + x[1] + ') ' + x[2] + (x[3] ? '-' + x[3] : '');
            });
        }

        // Pre-populate customer email & phone from localStorage if available
        function populateSavedFoodCustomerDetails() {
            if (typeof localStorage !== 'undefined') {
                const savedEmail = localStorage.getItem('customer_email');
                const savedPhone = localStorage.getItem('customer_phone');
                const emailInput = document.getElementById('FoodCustomerEmail');
                const phoneInput = document.getElementById('FoodPhoneNumber');
                if (savedEmail && emailInput && !emailInput.value) {
                    emailInput.value = savedEmail;
                }
                if (savedPhone && phoneInput && !phoneInput.value) {
                    phoneInput.value = savedPhone;
                }
            }
        }
        populateSavedFoodCustomerDetails();

        // Save to localStorage when food form is submitted
        const foodCheckoutForm = document.getElementById('food-checkout-form');
        if (foodCheckoutForm) {
            foodCheckoutForm.addEventListener('submit', function () {
                if (typeof localStorage !== 'undefined') {
                    const email = document.getElementById('FoodCustomerEmail')?.value?.trim();
                    const phone = document.getElementById('FoodPhoneNumber')?.value?.trim();
                    if (email) localStorage.setItem('customer_email', email);
                    if (phone) localStorage.setItem('customer_phone', phone);
                }
            });
        }

        // Google Places Autocomplete for FoodDeliveryAddress
        if (typeof google !== 'undefined') {
            const foodAddrInput = document.getElementById("FoodDeliveryAddress");
            if (foodAddrInput) {
                const autocomplete = new google.maps.places.Autocomplete(foodAddrInput);
                autocomplete.setFields(["address_components", "formatted_address"]);
            }
        }

        // Delivery method radio toggle (Home vs Uptown)
        $('.delivery-type-radio').on('change', function () {
            const isHome = $('#deliveryTypeHome').is(':checked');
            if (isHome) {
                $('#homeAddressContainer').slideDown(200);
                $('#FoodDeliveryAddress').prop('required', true);
                $('#uptownLocationContainer').slideUp(200);
            } else {
                $('#homeAddressContainer').slideUp(200);
                $('#FoodDeliveryAddress').prop('required', false);
                $('#uptownLocationContainer').slideDown(200);
            }
        });

        // Update selected location display when dropdown changes
        $('#uptownLocationSelect').on('change', function () {
            const selName = $(this).val();
            $('#selectedLocationNameDisplay').text(selName);
        });

        // Leaflet Map modal setup
        let modalMap = null;
        let modalMarker = null;

        $('#btnOpenLocationMap').on('click', function (e) {
            e.preventDefault();
            const $selectedOpt = $('#uptownLocationSelect option:selected');
            const locName = $selectedOpt.data('name') || $selectedOpt.val();
            const locDesc = $selectedOpt.data('desc') || '';
            const lat = parseFloat($selectedOpt.data('lat')) || 35.2271;
            const lng = parseFloat($selectedOpt.data('lng')) || -80.8431;

            $('#mapModalLocationName').text(locName);
            $('#mapModalDescription').text(locDesc ? locDesc : 'Charlotte Uptown delivery pickup location.');

            const mapModal = new bootstrap.Modal(document.getElementById('deliveryLocationMapModal'));
            mapModal.show();

            // Wait for modal to become visible before rendering Leaflet map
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
                    .bindPopup(`<strong>${locName}</strong><br/>${locDesc}`)
                    .openPopup();
            }, 300);
        });

        $('#deliveryLocationMapModal').on('shown.bs.modal', function () {
            if (modalMap) {
                modalMap.invalidateSize();
            }
        });

        if (btnOrderNow) {
            btnOrderNow.addEventListener('click', function () {
                const cartContainer = document.getElementById('food-cart-data-container');
                cartContainer.innerHTML = ''; // reset completely

                // Formulate main quantities
                const adminOrderId = btnOrderNow.getAttribute('data-admin-order-id');
                const mainQty = parseInt(mainQtyInput.value) || 1;

                cartContainer.innerHTML += `<input type="hidden" name="AdminFoodOrderId" value="${adminOrderId}" />`;
                cartContainer.innerHTML += `<input type="hidden" name="MainQuantity" value="${mainQty}" />`;

                // If Uptown delivery is selected, fill DeliveryAddress with selected Uptown location
                const isUptownSelected = $('#deliveryTypeUptown').is(':checked') || ($('#deliveryTypeUptown').attr('type') === 'hidden' && $('#deliveryTypeUptown').val() === 'Uptown');
                if (isUptownSelected) {
                    const selectedLocName = $('#uptownLocationSelect').val() || 'Uptown Charlotte';
                    $('#FoodDeliveryAddress').val('Uptown Pickup: ' + selectedLocName);
                }

                document.querySelectorAll('.ala-carte-item').forEach(function (itemRow) {
                    const id = itemRow.getAttribute('data-id');
                    const qty = parseInt(itemRow.querySelector('.ala-carte-qty').value) || 0;
                    if (qty > 0) {
                        cartContainer.innerHTML += `<input type="hidden" name="AlaCarteQuantities[${id}]" value="${qty}" />`;
                    }
                });

                // Reveal section and smoothly scroll to it
                $(completeOrderSection).slideDown(400, function () {
                    completeOrderSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    populateSavedFoodCustomerDetails();
                    const emailEl = document.getElementById('FoodCustomerEmail');
                    if (emailEl) {
                        if (!emailEl.value) {
                            emailEl.focus();
                        } else {
                            const phoneEl = document.getElementById('FoodPhoneNumber');
                            if (phoneEl && !phoneEl.value) phoneEl.focus();
                        }
                    }
                });
            });
        }

        recalculateTotals(); // Initial calculation
    });
})();
