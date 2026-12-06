// Scripts for Views/Food/Index.cshtml
// Dependencies (loaded by the view before this file): FullCalendar v7 global bundle + Bootstrap 5 theme plugin

(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', function () {
        const calendarEl = document.getElementById('foodCalendar');
        if (!calendarEl || typeof FullCalendar === 'undefined') return;

        const calendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            headerToolbar: {
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,dayGridWeek,listWeek'
            },
            height: 'auto',
            fixedWeekCount: false
        });

        calendar.render();
    });
})();
