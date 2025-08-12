// src/features/weatherApp/WeatherServices.ts
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

// Base URLs for each API
export const weatherApi = createApi({
  reducerPath: "weatherApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/" }), // We'll use absolute URLs for each endpoint
  endpoints: (builder) => ({
    searchCity: builder.query<any, string>({
      query: (name) =>
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          name
        )}&count=5&language=en&format=json`,
    }),
    getForecast: builder.query<any, { lat: number; lon: number }>({
      query: ({ lat, lon }) =>
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`,
    }),
  }),
});

export const { useSearchCityQuery, useGetForecastQuery } = weatherApi;
