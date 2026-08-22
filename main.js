document.addEventListener('DOMContentLoaded', () => {
    const citySelect = document.getElementById('city-select');
    const getForecastBtn = document.getElementById('get-forecast-btn');
    const selectedCityName = document.getElementById('selected-city-name');
    const forecastContainer = document.getElementById('forecast-container');
    const loadingMessage = document.getElementById('loading-message');
    const errorMessage = document.getElementById('error-message');
    const emptyMessage = document.getElementById('empty-message');

    const europeanCities = {
        london: { name: 'London', lat: 51.5074, lon: -0.1278 },
        paris: { name: 'Paris', lat: 48.8566, lon: 2.3522 },
        rome: { name: 'Rome', lat: 41.9028, lon: 12.4964 },
        berlin: { name: 'Berlin', lat: 52.52, lon: 13.405 },
        madrid: { name: 'Madrid', lat: 40.4168, lon: -3.7038 },
        amsterdam: { name: 'Amsterdam', lat: 52.3676, lon: 4.9041 },
        barcelona: { name: 'Barcelona', lat: 41.3851, lon: 2.1734 },
        prague: { name: 'Prague', lat: 50.0755, lon: 14.4378 },
        vienna: { name: 'Vienna', lat: 48.2082, lon: 16.3738 },
        dublin: { name: 'Dublin', lat: 53.3498, lon: -6.2603 },
        lisbon: { name: 'Lisbon', lat: 38.7223, lon: -9.1393 },
        brussels: { name: 'Brussels', lat: 50.8503, lon: 4.3517 },
        copenhagen: { name: 'Copenhagen', lat: 55.6761, lon: 12.5683 },
        stockholm: { name: 'Stockholm', lat: 59.3293, lon: 18.0686 },
        warsaw: { name: 'Warsaw', lat: 52.2297, lon: 21.0122 },
        budapest: { name: 'Budapest', lat: 47.4979, lon: 19.0402 }
    };

    Object.entries(europeanCities).forEach(([key, city]) => {
        const option = document.createElement('option');
        option.value = key;
        option.textContent = city.name;
        citySelect.appendChild(option);
    });

    const setState = (state) => {
        loadingMessage.hidden = state !== 'loading';
        errorMessage.hidden = state !== 'error';
        emptyMessage.hidden = state !== 'empty';
        forecastContainer.setAttribute('aria-busy', state === 'loading' ? 'true' : 'false');
    };

    const setLoading = (isLoading) => {
        getForecastBtn.disabled = isLoading;
        getForecastBtn.querySelector('span').textContent = isLoading ? 'Loading…' : 'Get forecast';
    };

    const loadSelectedForecast = () => {
        const city = europeanCities[citySelect.value];
        if (!city) {
            selectedCityName.textContent = 'Select a city to begin';
            forecastContainer.querySelectorAll('.weather-card').forEach((card) => card.remove());
            errorMessage.textContent = 'Choose a city above to load its forecast.';
            setState('error');
            return;
        }
        fetchWeather(city.lat, city.lon, city.name);
    };

    getForecastBtn.addEventListener('click', loadSelectedForecast);
    citySelect.addEventListener('change', () => {
        if (citySelect.value) loadSelectedForecast();
    });

    async function fetchWeather(lat, lon, cityName) {
        forecastContainer.querySelectorAll('.weather-card').forEach((card) => card.remove());
        selectedCityName.textContent = `Loading ${cityName}…`;
        setState('loading');
        setLoading(true);

        const apiUrl = `https://www.7timer.info/bin/api.pl?lon=${lon}&lat=${lat}&product=civillight&output=json`;

        try {
            const response = await fetch(apiUrl);
            if (!response.ok) throw new Error(`Request failed (${response.status})`);
            const data = await response.json();
            if (!Array.isArray(data.dataseries) || data.dataseries.length === 0) throw new Error('No forecast data was returned.');
            displayForecast(data.dataseries, cityName);
        } catch (error) {
            console.error('Error fetching weather data:', error);
            selectedCityName.textContent = `Forecast unavailable for ${cityName}`;
            errorMessage.innerHTML = `We couldn't load this forecast right now. <button class="retry-button" type="button">Try again</button>`;
            errorMessage.querySelector('.retry-button').addEventListener('click', fetchWeather.bind(null, lat, lon, cityName));
            setState('error');
        } finally {
            setLoading(false);
        }
    }

    function displayForecast(dataseries, cityName) {
        setState('ready');
        selectedCityName.textContent = `7-day forecast for ${cityName}`;
        const today = new Date();

        dataseries.slice(0, 7).forEach((dayData, index) => {
            const date = new Date(today);
            date.setDate(today.getDate() + index);
            const dayLabel = index === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
            const dateLabel = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const weatherDescription = getWeatherDescription(dayData.weather);
            const minTemp = Number(dayData.temp2m?.min ?? 0).toFixed(0);
            const maxTemp = Number(dayData.temp2m?.max ?? 0).toFixed(0);
            const windSpeed = Number(dayData.wind10m_max ?? 0).toFixed(0);

            const weatherCard = document.createElement('article');
            weatherCard.className = `weather-card${index === 0 ? ' is-today' : ''}`;
            weatherCard.innerHTML = `
                <div class="card-date"><strong>${dayLabel}</strong><span>${dateLabel}</span></div>
                <div class="weather-icon ${getWeatherIconClass(dayData.weather)}" role="img" aria-label="${weatherDescription}"></div>
                <p class="condition">${weatherDescription}</p>
                <p class="temperature"><span>${maxTemp}°</span><small>${minTemp}°</small></p>
                <p class="wind"><span aria-hidden="true">↗</span> ${windSpeed} m/s</p>
            `;
            forecastContainer.appendChild(weatherCard);
        });
    }

    function getWeatherIconClass(weatherCode) {
        const classes = {
            clear: 'icon-clear', pcloudy: 'icon-pcloudy', cloudy: 'icon-cloudy',
            lightrain: 'icon-lightrain', rain: 'icon-rain', snow: 'icon-snow',
            ts: 'icon-ts', tsrain: 'icon-tsrain', fog: 'icon-fog', ishower: 'icon-ishower',
            mshower: 'icon-oshower', oshower: 'icon-oshower', sleet: 'icon-rainsnow',
            wind: 'icon-wind', lightts: 'icon-ts', lightsnow: 'icon-lightsnow'
        };
        return classes[weatherCode] || 'icon-default';
    }

    function getWeatherDescription(weatherCode) {
        const descriptions = {
            clear: 'Clear skies', pcloudy: 'Partly cloudy', cloudy: 'Cloudy', lightrain: 'Light rain',
            rain: 'Rainy', snow: 'Snowy', ts: 'Thunderstorm', tsrain: 'Stormy rain', fog: 'Foggy',
            ishower: 'Scattered showers', mshower: 'Moderate showers', oshower: 'Occasional showers',
            sleet: 'Sleet', wind: 'Windy', lightts: 'Light thunderstorm', lightsnow: 'Light snow'
        };
        return descriptions[weatherCode] || 'Mixed conditions';
    }

    citySelect.value = 'london';
    loadSelectedForecast();
});
