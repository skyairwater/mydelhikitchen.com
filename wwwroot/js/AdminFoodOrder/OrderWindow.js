// Ordering window auto-calculation and preview for Views/AdminFoodOrder/Create.cshtml & Edit.cshtml
// Dependencies: jQuery (loaded by _Layout.cshtml)

(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', function () {
        const deliveryInput = document.getElementById('datepicker');
        const hoursInput = document.getElementById('OrderingWindowHours');
        const opensAtInput = document.getElementById('OrderingOpensAt');
        const previewEl = document.getElementById('orderingWindowPreview');
        const presetButtons = document.querySelectorAll('.btn-window-preset');

        if (!deliveryInput || !hoursInput || !opensAtInput) return;

        function pad2(n) {
            return String(n).padStart(2, '0');
        }

        // Parse MM/dd/yyyy or yyyy-MM-dd into a local Date at 00:00
        function parseDeliveryDate(val) {
            if (!val) return null;
            const trimmed = val.trim();
            const usMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
            if (usMatch) {
                const m = parseInt(usMatch[1], 10) - 1;
                const d = parseInt(usMatch[2], 10);
                const y = parseInt(usMatch[3], 10);
                const dt = new Date(y, m, d, 0, 0, 0, 0);
                return isNaN(dt.getTime()) ? null : dt;
            }
            const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
            if (isoMatch) {
                const y = parseInt(isoMatch[1], 10);
                const m = parseInt(isoMatch[2], 10) - 1;
                const d = parseInt(isoMatch[3], 10);
                const dt = new Date(y, m, d, 0, 0, 0, 0);
                return isNaN(dt.getTime()) ? null : dt;
            }
            return null;
        }

        function formatDateTimeLocal(dt) {
            return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}T${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`;
        }

        function parseDateTimeLocal(val) {
            if (!val) return null;
            const match = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
            if (!match) return null;
            const dt = new Date(
                parseInt(match[1], 10),
                parseInt(match[2], 10) - 1,
                parseInt(match[3], 10),
                parseInt(match[4], 10),
                parseInt(match[5], 10),
                0,
                0
            );
            return isNaN(dt.getTime()) ? null : dt;
        }

        function highlightActivePreset(hours) {
            presetButtons.forEach(function (btn) {
                const presetVal = parseInt(btn.getAttribute('data-hours'), 10);
                const isMatch = presetVal === hours;
                btn.classList.toggle('btn-primary', isMatch);
                btn.classList.toggle('btn-outline-secondary', !isMatch);
            });
        }

        function updatePreview() {
            if (!previewEl) return;
            const opensAt = parseDateTimeLocal(opensAtInput.value);
            if (!opensAt) {
                previewEl.textContent = 'Select a delivery date and window to preview when ordering opens.';
                return;
            }
            const formatted = opensAt.toLocaleString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit'
            });
            const hours = parseInt(hoursInput.value, 10) || 24;
            previewEl.innerHTML = `<i class="bi bi-clock-history me-1 text-primary"></i>Customers can place orders starting <strong>${formatted}</strong> (${hours}h window).`;
        }

        function recalcOpensAtFromHours() {
            let hours = parseInt(hoursInput.value, 10);
            if (isNaN(hours) || hours < 1) hours = 24;
            if (hours > 100) hours = 100;

            highlightActivePreset(hours);

            const deliveryDate = parseDeliveryDate(deliveryInput.value);
            if (!deliveryDate) {
                updatePreview();
                return;
            }

            const opensAt = new Date(deliveryDate.getTime() - hours * 60 * 60 * 1000);
            opensAtInput.value = formatDateTimeLocal(opensAt);
            updatePreview();
        }

        // Listen for DeliveryDate changes (supports both jQuery UI datepicker and manual typing)
        if (typeof $ !== 'undefined') {
            $('#datepicker').on('change input', recalcOpensAtFromHours);
        } else {
            deliveryInput.addEventListener('change', recalcOpensAtFromHours);
        }

        hoursInput.addEventListener('input', recalcOpensAtFromHours);
        hoursInput.addEventListener('change', function () {
            let hours = parseInt(hoursInput.value, 10);
            if (isNaN(hours) || hours < 1) hours = 1;
            if (hours > 100) hours = 100;
            hoursInput.value = hours;
            recalcOpensAtFromHours();
        });

        presetButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                const h = parseInt(btn.getAttribute('data-hours'), 10) || 24;
                hoursInput.value = h;
                recalcOpensAtFromHours();
            });
        });

        // If admin edits the exact date/time manually, keep it and refresh the preview
        opensAtInput.addEventListener('change', function () {
            const deliveryDate = parseDeliveryDate(deliveryInput.value);
            const opensAt = parseDateTimeLocal(opensAtInput.value);
            if (deliveryDate && opensAt) {
                const diffHours = Math.round((deliveryDate.getTime() - opensAt.getTime()) / (60 * 60 * 1000));
                if (diffHours >= 1 && diffHours <= 100) {
                    hoursInput.value = diffHours;
                    highlightActivePreset(diffHours);
                } else {
                    highlightActivePreset(-1);
                }
            }
            updatePreview();
        });

        // Initial setup (don't overwrite server-populated custom OrderingOpensAt on Edit)
        const initialHours = parseInt(hoursInput.value, 10) || 24;
        highlightActivePreset(initialHours);
        if (!opensAtInput.value) {
            recalcOpensAtFromHours();
        } else {
            updatePreview();
        }
    });
})();
