// Rotate random motivational banner (Views/Shared/_RandomMessageBanner.cshtml) every 10 seconds
// with live countdown and Charlotte, NC weather from Open-Meteo

(function () {
    'use strict';

    function describeWeatherCode(code, isDay) {
        if (code === 0) return { icon: isDay === 0 ? '🌙' : '☀️', label: 'Clear' };
        if (code === 1 || code === 2) return { icon: isDay === 0 ? '☁️' : '⛅', label: 'Partly Cloudy' };
        if (code === 3) return { icon: '☁️', label: 'Cloudy' };
        if (code === 45 || code === 48) return { icon: '🌫️', label: 'Foggy' };
        if ((code >= 51 && code <= 57) || (code >= 80 && code <= 82)) return { icon: '🌦️', label: 'Showers' };
        if (code >= 61 && code <= 67) return { icon: '🌧️', label: 'Rain' };
        if (code >= 71 && code <= 77 || code === 85 || code === 86) return { icon: '❄️', label: 'Snow' };
        if (code >= 95) return { icon: '⛈️', label: 'Storm' };
        return { icon: '🌤️', label: 'Fair' };
    }

    function loadCharlotteWeather(weatherEl) {
        if (!weatherEl) return;

        const CACHE_KEY = 'dk_charlotte_weather_v1';
        const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

        function renderWeather(tempF, code, isDay) {
            const info = describeWeatherCode(code, isDay);
            const rounded = Math.round(tempF);
            weatherEl.textContent = `${info.icon} ${rounded}°F · ${info.label} · Charlotte`;
            weatherEl.classList.remove('d-none');
            weatherEl.classList.add('d-inline-flex');
        }

        try {
            const cachedRaw = sessionStorage.getItem(CACHE_KEY);
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw);
                if (cached && (Date.now() - cached.ts) < CACHE_TTL_MS && typeof cached.temp === 'number') {
                    renderWeather(cached.temp, cached.code, cached.isDay);
                    return;
                }
            }
        } catch (_) { /* ignore storage errors */ }

        const url = 'https://api.open-meteo.com/v1/forecast?latitude=35.2271&longitude=-80.8431&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit&timezone=America%2FNew_York';
        fetch(url, { headers: { 'Accept': 'application/json' } })
            .then(function (res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.json();
            })
            .then(function (data) {
                const current = data && data.current;
                if (!current || typeof current.temperature_2m !== 'number') return;
                renderWeather(current.temperature_2m, current.weather_code, current.is_day);
                try {
                    sessionStorage.setItem(CACHE_KEY, JSON.stringify({
                        ts: Date.now(),
                        temp: current.temperature_2m,
                        code: current.weather_code,
                        isDay: current.is_day
                    }));
                } catch (_) { /* ignore storage errors */ }
            })
            .catch(function (err) {
                console.warn('Could not load Open-Meteo weather:', err);
            });
    }

    function initBanner() {
        const banner = document.getElementById('trackingRandomBanner');
        const textEl = document.getElementById('trackingRandomBannerText');
        const timerEl = document.getElementById('trackingRandomBannerTimer');
        const weatherEl = document.getElementById('trackingBannerWeather');
        if (!banner || !textEl || banner.dataset.initialized === 'true') return;
        banner.dataset.initialized = 'true';

        loadCharlotteWeather(weatherEl);

        const INTERVAL_SECONDS = 10;
        let remaining = INTERVAL_SECONDS;
        let isFetching = false;

        function updateTimerDisplay() {
            if (timerEl) {
                timerEl.textContent = String(remaining);
            }
        }

        function refreshMessage() {
            if (isFetching) return;
            isFetching = true;

            const current = (textEl.textContent || '').trim();
            const url = '/api/random-message' + (current ? '?exclude=' + encodeURIComponent(current) : '');

            fetch(url, { headers: { 'Accept': 'application/json' } })
                .then(function (response) {
                    if (!response.ok) throw new Error('HTTP ' + response.status);
                    return response.json();
                })
                .then(function (data) {
                    if (!data || !data.message) return;
                    textEl.style.opacity = '0';
                    setTimeout(function () {
                        textEl.textContent = data.message;
                        textEl.style.opacity = '1';
                    }, 350);
                })
                .catch(function (err) {
                    console.error('Error refreshing banner message:', err);
                })
                .finally(function () {
                    remaining = INTERVAL_SECONDS;
                    updateTimerDisplay();
                    isFetching = false;
                });
        }

        updateTimerDisplay();

        setInterval(function () {
            if (document.hidden || isFetching) return;
            remaining -= 1;
            if (remaining <= 0) {
                if (timerEl) timerEl.textContent = '0';
                refreshMessage();
            } else {
                updateTimerDisplay();
            }
        }, 1000);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initBanner);
    } else {
        initBanner();
    }
})();
