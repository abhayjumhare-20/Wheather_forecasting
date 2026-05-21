const API_KEY = '8faa05deb44db4fc31986f5d3062e5cb';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/';


let tempChart;
let humidityChart;
let windChart;
let pressureChart;

let map;
let marker;

document.addEventListener('DOMContentLoaded', function () {
    getWeather('Indore'); // Load default weather for Indore
    initMap();
});

document.getElementById('weatherForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const city = document.getElementById('cityInput').value;
    if (city) {
        getWeather(city);
    }
});

function initMap() {
    try {
        // Leaflet requires the container to exist.
        map = L.map('map').setView([22.7196, 75.8577], 5);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);

        marker = L.marker([22.7196, 75.8577]).addTo(map);
    } catch (e) {
        console.error('Map init error:', e);
    }
}

function setError(message) {
    // Update an error message area without destroying the whole page.
    let el = document.getElementById('errorBanner');
    if (!el) {
        el = document.createElement('div');
        el.id = 'errorBanner';
        el.className = 'error';
        document.body.prepend(el);
    }
    el.textContent = message;
}

function clearError() {
    const el = document.getElementById('errorBanner');
    if (el) el.remove();
}

async function getWeather(city) {
    try {
        clearError();

        const response = await fetch(`${BASE_URL}weather?q=${city}&appid=${API_KEY}&units=metric`);
        if (!response.ok) {
            // OpenWeather returns 404 for unknown city
            throw new Error('City not found. Please try another city.');
        }

        const data = await response.json();
        updateCurrentWeather(data);
        getForecast(city);
        // Get ML prediction
        getRainPrediction(data);
    } catch (error) {
        setError(error.message || 'Failed to load weather.');
        return;
    }
}


function updateCurrentWeather(data) {
    document.getElementById('currentTemp').textContent = Math.round(data.main.temp) + '°';
    document.getElementById('feelsLike').textContent = `Feels like ${Math.round(data.main.feels_like)}°`;
    document.getElementById('humidity').textContent = data.main.humidity + '%';
    document.getElementById('clouds').textContent = data.clouds.all + '%';
    document.getElementById('location').textContent = `${data.name}, ${data.sys.country}`;

    const description = data.weather?.[0]?.description || '--';
    document.getElementById('description').textContent = description.charAt(0).toUpperCase() + description.slice(1);

    document.getElementById('wind').textContent = `${data.wind.speed} km/h`;
    document.getElementById('pressure').textContent = `${data.main.pressure} hPa`;
    document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
    document.getElementById('minMax').textContent = `${Math.round(data.main.temp_min)}°/${Math.round(data.main.temp_max)}°`;

    // Update date and time
    const now = new Date();
    document.getElementById('dateTime').textContent =
        now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Update background based on weather description
    updateBackground(description);

    // Update geography (lat/lon + map)
    const lat = data.coord?.lat;
    const lon = data.coord?.lon;
    if (typeof lat === 'number' && typeof lon === 'number') {
        document.getElementById('latitude').textContent = lat.toFixed(4);
        document.getElementById('longitude').textContent = lon.toFixed(4);

        if (map && marker) {
            marker.setLatLng([lat, lon]);
            map.setView([lat, lon], 10);
            // Ensure leaflet recalculates layout if panel is in a flex container.
            setTimeout(() => map.invalidateSize(), 150);
        }
    }
}

function updateBackground(description) {
    const descLower = (description || '').toLowerCase();
    let bgClass = 'clear'; // default

    if (descLower.includes('clear')) {
        bgClass = 'clear';
    } else if (descLower.includes('cloud') || descLower.includes('overcast')) {
        bgClass = descLower.includes('cloud') ? 'cloudy' : 'overcast';
    } else if (descLower.includes('rain') || descLower.includes('drizzle') || descLower.includes('shower')) {
        if (descLower.includes('rain')) {
            bgClass = 'rain';
        } else if (descLower.includes('drizzle')) {
            bgClass = 'drizzle';
        } else if (descLower.includes('shower')) {
            bgClass = 'shower';
        }
    } else if (descLower.includes('thunder')) {
        bgClass = 'thunderstorm';
    } else if (descLower.includes('snow') || descLower.includes('sleet') || descLower.includes('blizzard')) {
        if (descLower.includes('snow')) {
            bgClass = 'snow';
        } else if (descLower.includes('sleet')) {
            bgClass = 'sleet';
        } else if (descLower.includes('blizzard')) {
            bgClass = 'blizzard';
        }
    } else if (descLower.includes('mist') || descLower.includes('fog') || descLower.includes('haze')) {
        if (descLower.includes('mist')) {
            bgClass = 'mist';
        } else if (descLower.includes('fog')) {
            bgClass = 'fog';
        } else if (descLower.includes('haze')) {
            bgClass = 'haze';
        }
    } else if (descLower.includes('ice')) {
        bgClass = 'ice';
    } else if (descLower.includes('sunny')) {
        bgClass = 'sunny';
    }

    document.body.className = bgClass;
}

async function getForecast(city) {
    try {
        const response = await fetch(`${BASE_URL}forecast?q=${city}&appid=${API_KEY}&units=metric`);
        if (!response.ok) {
            throw new Error('Forecast not available');
        }
        const data = await response.json();
        updateForecast(data);
    } catch (error) {
        console.error('Forecast error:', error);
    }
}

function isRainy(weatherMain) {
    if (!weatherMain) return false;
    const w = weatherMain.toLowerCase();
    return w.includes('rain') || w.includes('drizzle') || w.includes('shower') || w.includes('thunder');
}

function updateForecast(data) {
    const forecastList = document.getElementById('forecastList');
    forecastList.innerHTML = '';

    const hours = data.list.slice(0, 8);
    const labels = [];
    const temps = [];
    const humidities = [];
    const winds = [];
    const pressures = [];

    let maxT = -Infinity;
    let minT = Infinity;
    let humidSum = 0;
    let rainyCount = 0;

    hours.forEach((hour) => {
        const time = new Date(hour.dt * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const t = Math.round(hour.main.temp);
        const h = hour.main.humidity;
        const w = hour.wind.speed;
        const p = hour.main.pressure;
        const weatherDesc = hour.weather?.[0]?.main || hour.weather?.[0]?.description || '';

        labels.push(time);
        temps.push(t);
        humidities.push(h);
        winds.push(w);
        pressures.push(p);

        maxT = Math.max(maxT, t);
        minT = Math.min(minT, t);
        humidSum += h;
        if (isRainy(weatherDesc)) rainyCount += 1;

        const card = document.createElement('div');
        card.className = 'forecast-card';
        const isNowRainy = isRainy(weatherDesc);

        card.innerHTML = `
            <div class="forecast-time">${time}</div>
            <div class="forecast-temp">${t}°</div>
            <div class="forecast-humidity">${h}%${isNowRainy ? ' • ☔' : ''}</div>
        `;
        forecastList.appendChild(card);
    });

    const avgHumidity = humidities.length ? (humidSum / humidities.length) : 0;

    document.getElementById('avgHumidity').textContent = `${Math.round(avgHumidity)}%`;
    document.getElementById('maxTemp').textContent = `${maxT}°`;
    document.getElementById('minTemp').textContent = `${minT}°`;
    document.getElementById('rainyHours').textContent = rainyCount;

    renderCharts(labels, temps, humidities, winds, pressures);
}

function baseChartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: 'rgba(255,255,255,0.9)'
                }
            },
            tooltip: {
                enabled: true
            }
        },
        scales: {
            x: {
                ticks: { color: 'rgba(255,255,255,0.9)' },
                grid: { color: 'rgba(255,255,255,0.08)' }
            },
            y: {
                ticks: { color: 'rgba(255,255,255,0.9)' },
                grid: { color: 'rgba(255,255,255,0.08)' }
            }
        }
    };
}

function renderCharts(labels, temps, humidities, winds, pressures) {
    const lineColor = 'rgba(255, 255, 255, 0.95)';
    const fillColor = 'rgba(120, 200, 255, 0.25)';

    const ctxTemp = document.getElementById('tempChart');
    const ctxHum = document.getElementById('humidityChart');
    const ctxWind = document.getElementById('windChart');
    const ctxPres = document.getElementById('pressureChart');

    if (!ctxTemp || !ctxHum || !ctxWind || !ctxPres) return;

    if (tempChart) tempChart.destroy();
    if (humidityChart) humidityChart.destroy();
    if (windChart) windChart.destroy();
    if (pressureChart) pressureChart.destroy();

    tempChart = new Chart(ctxTemp, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Temperature (°C)',
                    data: temps,
                    borderColor: lineColor,
                    backgroundColor: fillColor,
                    pointRadius: 4,
                    tension: 0.3,
                    fill: true
                }
            ]
        },
        options: {
            ...baseChartOptions()
        }
    });

    humidityChart = new Chart(ctxHum, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                {
                    label: 'Humidity (%)',
                    data: humidities,
                    backgroundColor: 'rgba(100, 255, 190, 0.35)',
                    borderColor: 'rgba(100, 255, 190, 0.8)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            ...baseChartOptions()
        }
    });

    windChart = new Chart(ctxWind, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Wind Speed (km/h)',
                    data: winds,
                    borderColor: 'rgba(255, 196, 87, 0.95)',
                    backgroundColor: 'rgba(255, 196, 87, 0.25)',
                    pointRadius: 4,
                    tension: 0.3,
                    fill: true
                }
            ]
        },
        options: {
            ...baseChartOptions()
        }
    });

    pressureChart = new Chart(ctxPres, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Pressure (hPa)',
                    data: pressures,
                    borderColor: 'rgba(181, 132, 255, 0.95)',
                    backgroundColor: 'rgba(181, 132, 255, 0.20)',
                    pointRadius: 4,
                    tension: 0.3,
                    fill: true
                }
            ]
        },
        options: {
            ...baseChartOptions()
        }
    });
}

async function getRainPrediction(data) {
    try {
        // Prepare data for prediction
        const predictionData = {
            MinTemp: data.main.temp_min,
            MaxTemp: data.main.temp_max,
            WindGustDir: data.wind.deg ? getWindDirection(data.wind.deg) : 'N',
            WindGustSpeed: data.wind.speed,
            Humidity: data.main.humidity,
            Pressure: data.main.pressure,
            Temp: data.main.temp
        };

        const response = await fetch('http://127.0.0.1:5000/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(predictionData)
        });

        if (!response.ok) {
            throw new Error('Prediction failed');
        }

        const result = await response.json();
        document.getElementById('rainPrediction').textContent = result.RainTomorrow;
    } catch (error) {
        console.error('Prediction error:', error);
        document.getElementById('rainPrediction').textContent = 'Error';
    }
}

function getWindDirection(deg) {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round(deg / 22.5) % 16;
    return directions[index];
}

