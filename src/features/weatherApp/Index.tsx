import React, { useState, useEffect, useRef } from "react";
import { useSearchCityQuery, useGetForecastQuery } from "./WeatherServices";


const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString("en-DE", { weekday: "short", day: "numeric", month: "short" });

const weatherCodeToEmoji: Record<number, string> = {
  0: "☀️",
  1: "🌤️",
  2: "⛅",
  3: "☁️",
  45: "🌫️",
  48: "🌫️",
  51: "🌦️",
  61: "🌧️",
  71: "❄️",
};

function Index() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selected, setSelected] = useState<{ name: string; lat: number; lon: number } | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const { data: cityData, isFetching: isSearching } = useSearchCityQuery(debouncedQuery, {
    skip: !debouncedQuery,
  });

  const { data: forecastData, isFetching: isLoadingForecast, error: forecastError } =
    useGetForecastQuery(
      selected ? { lat: selected.lat, lon: selected.lon } : { lat: 0, lon: 0 },
      { skip: !selected }
    );

  const suggestions = cityData?.results || [];
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Debounce search input
  useEffect(() => {
    const handler = debounce(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    handler();
    return () => handler.cancel();
  }, [query]);

  // Close suggestions on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white flex items-start justify-center p-6">
      <div className="w-full max-w-3xl bg-white shadow-lg rounded-2xl p-6">
        <header className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-semibold">Weather Preview — Germany</h1>
            <p className="text-sm text-slate-500">
              Type a German city, pick from suggestions, and view a multi-day forecast.
            </p>
          </div>
        </header>

        {/* Search Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (selected) setShowSuggestions(false);
          }}
          className="mb-4"
        >
          <label className="sr-only">Search location</label>
          <div className="relative" ref={wrapperRef}>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
                setShowSuggestions(true);
              }}
              placeholder="Search location (e.g. Berlin, Munich, Karlsruhe)"
              className="w-full border border-slate-200 rounded-xl py-3 px-4 focus:outline-none focus:ring-2 focus:ring-sky-300"
              aria-label="Search location"
            />

            <button
              type="submit"
              className="absolute right-2 top-2 bottom-2 bg-sky-600 text-white px-4 rounded-lg hover:bg-sky-700 disabled:opacity-60"
              disabled={isSearching || !selected}
            >
              {isSearching ? "…" : "Show"}
            </button>

            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute left-0 right-0 mt-14 bg-white border border-slate-100 rounded-xl shadow-md max-h-60 overflow-auto z-20">
                {suggestions.map((s: any) => (
                  <li
                    key={`${s.latitude}-${s.longitude}`}
                    className="p-3 hover:bg-slate-50 cursor-pointer"
                    onClick={() => {
                      setSelected({ name: s.name, lat: s.latitude, lon: s.longitude });
                      setQuery(s.name);
                      setShowSuggestions(false);
                    }}
                  >
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-slate-400">{s.country}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </form>

        <div className="mb-4 text-sm text-slate-500">
          Tip: Try cities like <strong>Karlsruhe</strong>, <strong>Waghäusel</strong>, or <strong>Berlin</strong>.
        </div>

        {/* Forecast Section */}
        <section>
          {isLoadingForecast && (
            <div className="py-8 text-center text-slate-500">Loading forecast…</div>
          )}

          {forecastError && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-md">
              Failed to load forecast.
            </div>
          )}

          {forecastData && forecastData.daily && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">
                    Forecast for {selected?.name}
                  </h2>
                  <div className="text-sm text-slate-400">
                    Timezone: {forecastData.timezone}
                  </div>
                </div>
                <div className="text-sm text-slate-500">Source: Open-Meteo</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {forecastData.daily.time.map((t: string, idx: number) => (
                  <article
                    key={t}
                    className="bg-gradient-to-b from-white to-slate-50 p-4 rounded-2xl border border-slate-100 shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm text-slate-500">{formatDate(t)}</div>
                      <div className="text-2xl">
                        {weatherCodeToEmoji[forecastData.daily.weathercode[idx]] || "❓"}
                      </div>
                    </div>

                    <div className="text-3xl font-bold">
                      {Math.round(forecastData.daily.temperature_2m_max[idx])}°C
                    </div>
                    <div className="text-sm text-slate-400 mt-1">
                      Min {Math.round(forecastData.daily.temperature_2m_min[idx])}°C
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {!isLoadingForecast && !forecastData && !forecastError && (
            <div className="py-8 text-center text-slate-400">
              No forecast selected yet. Search a city above.
            </div>
          )}
        </section>

        <footer className="mt-6 text-xs text-slate-400">
          Deliverable: Simple weather preview using Open-Meteo. No API key required.
        </footer>
      </div>
    </div>
  );
}

export default Index;
