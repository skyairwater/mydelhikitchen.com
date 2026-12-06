// Scripts for Views/Food/Confirmation.cshtml
// Dependencies: Leaflet (loaded by the view only when a pickup location exists)

(function () {
    'use strict';

    // Remember customer contact details for the next order
    const data = document.getElementById('confirmationData');
    if (data && typeof localStorage !== 'undefined') {
        localStorage.setItem('customer_email', data.getAttribute('data-customer-email') || '');
        localStorage.setItem('customer_phone', data.getAttribute('data-customer-phone') || '');
    }

    // Pickup location map
    document.addEventListener('DOMContentLoaded', function () {
        const mapElem = document.getElementById('confirmationPickupMap');
        if (!mapElem || typeof L === 'undefined') return;

        const lat = parseFloat(mapElem.getAttribute('data-lat')) || 35.2271;
        const lng = parseFloat(mapElem.getAttribute('data-lng')) || -80.8431;
        const name = mapElem.getAttribute('data-name') || 'Pickup Spot';
        const desc = mapElem.getAttribute('data-desc') || '';

        const map = L.map('confirmationPickupMap').setView([lat, lng], 16);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        L.marker([lat, lng]).addTo(map)
            .bindPopup(`<strong>${name}</strong><br/>${desc}`)
            .openPopup();
    });
})();
