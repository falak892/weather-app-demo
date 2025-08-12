import React, { useState } from "react";
import { Form, Select, Typography, Spin, Alert } from "antd";
import backgroundImage from "../images/background.jpg";

const { Option } = Select;

type GeoResult = {
  id: number | string;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string;
};

type ForecastDaily = {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  weathercode: number[];
};

type CurrentWeather = {
  temperature: number;
  weathercode: number;
  windspeed: number;
  winddirection: number;
  time: string;
};

function weatherCodeToEmoji(code: number) {
  if (code === 0) return "☀️";
  if (code === 1 || code === 2 || code === 3) return "⛅";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 56, 57].includes(code)) return "🌦️";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "🌧️";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  return "🌤️";
}

export default function App() {
  const [form] = Form.useForm();
  const [options, setOptions] = useState<GeoResult[]>([]);
  const [fetching, setFetching] = useState(false);

  const [selectedCity, setSelectedCity] = useState<GeoResult | null>(null);
  const [forecast, setForecast] = useState<ForecastDaily | null>(null);
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather | null>(
    null
  );
  const [loadingForecast, setLoadingForecast] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCities = async (value: string) => {
    if (!value || value.length < 2) {
      setOptions([]);
      return;
    }

    setFetching(true);
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        value
      )}&country=DE&count=6&language=en`;

      const res = await fetch(url);
      const data = await res.json();
      const results = (data.results || [])
        .filter((r: any) => r.country_code === "DE") // only Germany
        .map((r: any) => ({
          id: r.id ?? `${r.latitude}_${r.longitude}`,
          name: r.name + (r.admin1 ? `, ${r.admin1}` : ""),
          latitude: r.latitude,
          longitude: r.longitude,
          country: r.country,
          admin1: r.admin1,
        }));
      setOptions(results);
    } catch {
      setOptions([]);
    } finally {
      setFetching(false);
    }
  };

  const fetchForecast = async (lat: number, lon: number) => {
    setLoadingForecast(true);
    setError(null);
    setForecast(null);
    setCurrentWeather(null);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weathercode&current_weather=true&timezone=Europe%2FBerlin`;

      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch forecast");
      const data = await res.json();
      if (!data || !data.daily) throw new Error("No forecast data");
      setForecast(data.daily);
      if (data.current_weather) {
        setCurrentWeather(data.current_weather);
      }
    } catch {
      setError("Failed to fetch weather forecast.");
    } finally {
      setLoadingForecast(false);
    }
  };

  const onChange = (value: string | undefined, option: any) => {
    if (!value) {
      setSelectedCity(null);
      setForecast(null);
      setCurrentWeather(null);
      setError(null);
      return;
    }
    const city: GeoResult = option.geoResult;
    setSelectedCity(city);
    fetchForecast(city.latitude, city.longitude);
  };

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div
      className="min-h-screen flex items-start justify-center p-6"
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="w-full max-w-3xl bg-white/80 shadow-lg rounded-2xl p-6 backdrop-blur-sm">
        <header className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-semibold">
              Weather Preview — Germany
            </h1>
            <p className="text-sm text-slate-700">
              Type a German city, pick from suggestions, and view a multi-day
              forecast.
            </p>
          </div>
        </header>

        <Form form={form} layout="vertical">
          <Form.Item
            name="city"
            rules={[{ required: true, message: "Please select a city!" }]}
            label="Search location"
          >
            <Select
              showSearch
              placeholder="Search location (e.g. Berlin, Munich, Karlsruhe)"
              filterOption={false}
              onSearch={fetchCities}
              notFoundContent={fetching ? <Spin size="small" /> : null}
              onChange={onChange}
              style={{ width: "100%" }}
              allowClear
            >
              {options.map((city) => (
                <Option key={city.id} value={String(city.id)} geoResult={city}>
                  {city.name} ({city.country})
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Form>

        {loadingForecast && <Spin tip="Loading forecast..." />}

        {error && (
          <Alert type="error" message={error} style={{ marginBottom: 16 }} />
        )}

        {currentWeather && selectedCity && (
          <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-blue-400 to-indigo-600 text-white shadow-md flex items-center justify-between">
            <div>
              <div className="text-xl font-semibold">
                Current Weather — {selectedCity.name}
              </div>
              <div className="text-4xl flex items-center gap-2">
                {weatherCodeToEmoji(currentWeather.weathercode)}
                {Math.round(currentWeather.temperature)}°C
              </div>
              <div className="text-sm mt-1">
                Wind: {Math.round(currentWeather.windspeed)} km/h, direction:{" "}
                {Math.round(currentWeather.winddirection)}°
              </div>
              <div className="text-xs mt-1 opacity-80">
                Updated at: {new Date(currentWeather.time).toLocaleTimeString()}
              </div>
            </div>
          </div>
        )}

        {forecast && selectedCity && (
          <div>
            <Typography.Title level={4}>
              Forecast for {selectedCity.name}
            </Typography.Title>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
              {forecast.time.map((t, idx) => (
                <article
                  key={t}
                  className="bg-gradient-to-b from-white to-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-sm text-slate-500">
                      {formatDate(t)}
                    </div>
                    <div className="text-2xl">
                      {weatherCodeToEmoji(forecast.weathercode[idx])}
                    </div>
                  </div>

                  <div className="text-3xl font-bold">
                    {Math.round(forecast.temperature_2m_max[idx])}°C
                  </div>

                  <div className="text-sm text-slate-400 mt-1">
                    Min {Math.round(forecast.temperature_2m_min[idx])}°C
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {!loadingForecast && !forecast && (
          <div className="py-8 text-center text-slate-400">
            No forecast selected yet. Search a city above.
          </div>
        )}
      </div>
    </div>
  );
}
