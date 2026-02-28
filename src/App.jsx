import { useMemo, useState } from "react";
import "./App.css";

const WEATHER_CODE_LABELS = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Cloudy",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Heavy freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Heavy freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light showers",
  81: "Showers",
  82: "Heavy showers",
  85: "Light snow showers",
  86: "Snow showers",
  95: "Thunderstorm",
  96: "Thunder + hail",
  99: "Severe thunder + hail",
};

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [error, setError] = useState("");
  const [forecastError, setForecastError] = useState("");
  const [loading, setLoading] = useState(false);

  const API_KEY = "f29ac8b22d2591626e7c8669532ba6ad";

  const getForecastLabel = (code) => WEATHER_CODE_LABELS[code] || "Unknown";

  const formatDay = (isoDate) => {
    try {
      return new Date(`${isoDate}T00:00:00`).toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    } catch {
      return isoDate;
    }
  };

  const getTenDayForecast = async (latitude, longitude) => {
    setForecastError("");

    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=10`
    );

    if (!response.ok) {
      throw new Error("Unable to load 10-day forecast.");
    }

    const data = await response.json();

    if (!data?.daily?.time?.length) {
      throw new Error("No forecast data available.");
    }

    const nextTenDays = data.daily.time.map((date, index) => ({
      date,
      tempMax: Math.round(data.daily.temperature_2m_max[index]),
      tempMin: Math.round(data.daily.temperature_2m_min[index]),
      rainChance: data.daily.precipitation_probability_max[index],
      code: data.daily.weather_code[index],
    }));

    setForecast(nextTenDays);
  };

  const getWeather = async () => {
    const query = city.trim();
    if (!query) {
      setError("Please enter a city name.");
      setWeather(null);
      setForecast([]);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setForecastError("");

      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(query)}&appid=${API_KEY}&units=metric`
      );

      if (!response.ok) {
        throw new Error("City not found. Try another name.");
      }

      const data = await response.json();
      setWeather(data);

      await getTenDayForecast(data.coord.lat, data.coord.lon);
    } catch (err) {
      setWeather(null);
      setForecast([]);
      setError(err.message || "Unable to fetch weather right now.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      getWeather();
    }
  };

  const weatherIcon = useMemo(() => {
    if (!weather?.weather?.[0]?.icon) return null;
    return `https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`;
  }, [weather]);

  const formatTime = (unixSeconds, timezoneOffsetSeconds = 0) => {
    if (!unixSeconds) return "-";
    const date = new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
    return date.toUTCString().slice(17, 22);
  };

  return (
    <main className="page">
      <section className="container">
        <p className="eyebrow">Live weather</p>
        <h1>Weather Dashboard</h1>

        <div className="search" role="search">
          <input
            type="text"
            placeholder="Search city, for example London"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="City"
          />
          <button onClick={getWeather} disabled={loading}>
            {loading ? "Checking..." : "Search"}
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        {!error && !weather && !loading && (
          <p className="hint">Get temperature, wind, humidity and daylight times instantly.</p>
        )}

        {weather && (
          <article className="weather-box" aria-live="polite">
            <header className="weather-header">
              <div>
                <h2>{weather.name}</h2>
                <p>{weather.weather[0].description}</p>
              </div>
              {weatherIcon && <img src={weatherIcon} alt={weather.weather[0].main} />}
            </header>

            <div className="temp-line">
              <span>{Math.round(weather.main.temp)} C</span>
              <small>Feels like {Math.round(weather.main.feels_like)} C</small>
            </div>

            <div className="stats-grid">
              <div>
                <label>Humidity</label>
                <p>{weather.main.humidity}%</p>
              </div>
              <div>
                <label>Wind</label>
                <p>{weather.wind.speed} m/s</p>
              </div>
              <div>
                <label>Pressure</label>
                <p>{weather.main.pressure} hPa</p>
              </div>
              <div>
                <label>Sunrise / Sunset</label>
                <p>
                  {formatTime(weather.sys.sunrise, weather.timezone)} / {" "}
                  {formatTime(weather.sys.sunset, weather.timezone)}
                </p>
              </div>
            </div>
          </article>
        )}

        {forecastError && <p className="error">{forecastError}</p>}

        {forecast.length > 0 && (
          <section className="forecast-box" aria-live="polite">
            <h3>10-Day Forecast</h3>
            <div className="forecast-scroll">
              {forecast.map((day) => (
                <article className="forecast-card" key={day.date}>
                  <p className="forecast-day">{formatDay(day.date)}</p>
                  <p className="forecast-temps">
                    <strong>{day.tempMax} C</strong>
                    <span>{day.tempMin} C</span>
                  </p>
                  <p className="forecast-label">{getForecastLabel(day.code)}</p>
                  <p className="forecast-rain">Rain: {day.rainChance}%</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

export default App;
