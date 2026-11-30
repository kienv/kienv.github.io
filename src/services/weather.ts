import type { TempUnit, WeatherLocation, WeatherSnapshot } from '@/types/onboard';

export type WeatherIconKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'rain'
  | 'snow'
  | 'storm';

export function mapWmoCode(code: number): { label: string; icon: WeatherIconKind } {
  if (code === 0) return { label: 'Clear', icon: 'clear' };
  if (code === 1 || code === 2) return { label: 'Partly cloudy', icon: 'partly-cloudy' };
  if (code === 3) return { label: 'Cloudy', icon: 'cloudy' };
  if (code === 45 || code === 48) return { label: 'Fog', icon: 'fog' };
  if (code >= 51 && code <= 57) return { label: 'Drizzle', icon: 'rain' };
  if (code >= 61 && code <= 67) return { label: 'Rain', icon: 'rain' };
  if (code >= 71 && code <= 77) return { label: 'Snow', icon: 'snow' };
  if (code >= 80 && code <= 82) return { label: 'Showers', icon: 'rain' };
  if (code === 85 || code === 86) return { label: 'Snow showers', icon: 'snow' };
  if (code >= 95 && code <= 99) return { label: 'Thunderstorm', icon: 'storm' };
  return { label: 'Mild', icon: 'partly-cloudy' };
}

export function formatTemperature(tempC: number, unit: TempUnit): string {
  const value = unit === 'C' ? Math.round(tempC) : Math.round((tempC * 9) / 5 + 32);
  return `${value}°${unit}`;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface OpenMeteoForecastResponse {
  current?: {
    temperature_2m?: number;
    weather_code?: number;
  };
  daily?: {
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
  };
}

export async function fetchWeather(
  location: WeatherLocation,
): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: 'temperature_2m,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const data = await fetchJsonWithTimeout<OpenMeteoForecastResponse>(url, 8000);

  const temp = data.current?.temperature_2m;
  const code = data.current?.weather_code ?? 0;
  if (typeof temp !== 'number' || Number.isNaN(temp)) {
    throw new Error('Missing temperature in weather response');
  }

  const mapped = mapWmoCode(code);
  const high = data.daily?.temperature_2m_max?.[0];
  const low = data.daily?.temperature_2m_min?.[0];

  return {
    temperatureC: temp,
    highC: typeof high === 'number' ? high : null,
    lowC: typeof low === 'number' ? low : null,
    weatherCode: code,
    condition: mapped.label,
    fetchedAt: Date.now(),
    locationName: location.name,
  };
}

interface GeocodingResponse {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    admin1?: string;
  }>;
}

export async function searchCities(query: string): Promise<WeatherLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const params = new URLSearchParams({
    name: trimmed,
    count: '6',
    language: 'en',
    format: 'json',
  });
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;
  const data = await fetchJsonWithTimeout<GeocodingResponse>(url, 8000);
  if (!Array.isArray(data.results)) return [];
  return data.results.map((r) => ({
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    country: r.country,
    admin1: r.admin1,
  }));
}
