/**
 * Weather Forecast Component
 *
 * Displays 7-day weather forecast
 */

'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Cloud,
  Sun,
  CloudRain,
  Snowflake,
  RefreshCw,
  MapPin,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import { type WeatherForecast } from '@/lib/weather-service';
import { useLocale, useTranslations } from 'next-intl';

interface WeatherForecastProps {
  className?: string;
}

export function WeatherForecastWidget({ className }: WeatherForecastProps) {
  const locale = useLocale();
  const t = useTranslations();
  const [forecast, setForecast] = useState<WeatherForecast[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchForecast = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/weather');
      if (!response.ok) {
        throw new Error('Failed to fetch weather data');
      }

      const result = await response.json();

      // Handle new unified API response format
      if (result.success && result.data) {
        setForecast(result.data.weather?.forecast || result.data.forecast || []);
      } else {
        // Fallback for old format
        setForecast(result.forecast || []);
      }
    } catch {
      setError(t('weather.failedToFetch'));
    } finally {
      setIsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void fetchForecast();
  }, [fetchForecast]);

  const loadingKeys = [
    'forecast-skeleton-1',
    'forecast-skeleton-2',
    'forecast-skeleton-3',
    'forecast-skeleton-4',
    'forecast-skeleton-5',
    'forecast-skeleton-6',
    'forecast-skeleton-7',
  ];

  const getWeatherIcon = (iconCode: string, size: string = 'w-8 h-8') => {
    if (iconCode.includes('01')) return <Sun className={`${size} text-yellow-500`} />;
    if (iconCode.includes('02') || iconCode.includes('03'))
      return <Cloud className={`${size} text-muted-foreground`} />;
    if (iconCode.includes('09') || iconCode.includes('10'))
      return <CloudRain className={`${size} text-blue-500`} />;
    if (iconCode.includes('13'))
      return <Snowflake className={`${size} text-sky-500 dark:text-sky-300`} aria-hidden="true" />;
    return <Cloud className={`${size} text-muted-foreground`} />;
  };

  const getTempTrend = (current: number, next: number) => {
    const diff = next - current;
    if (Math.abs(diff) < 2) return <Minus className="w-4 h-4 text-muted-foreground" />;
    if (diff > 0) return <TrendingUp className="w-4 h-4 text-red-500" />;
    return <TrendingDown className="w-4 h-4 text-blue-500" />;
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-8 w-8 rounded" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {loadingKeys.map(key => (
              <Skeleton key={key} className="h-32 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardContent className="pt-6">
          <div className="text-center py-4">
            <p className="text-destructive mb-4 text-sm">{error}</p>
            <Button onClick={fetchForecast} variant="outline" size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              {t('common.retry')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (forecast.length === 0) return null;

  return (
    <Card className={className}>
      <CardContent className="pt-1">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              {locale === 'zh' ? '上海 · 未来7天天气' : 'Shanghai · 7-Day Forecast'}
            </h3>
          </div>
          <Button
            onClick={fetchForecast}
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            aria-label={t('common.refresh')}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {forecast.map((day, idx) => {
            const date = new Date(day.date);
            const dayName = date.toLocaleDateString(locale, { weekday: 'short' });
            const monthDay = date.toLocaleDateString(locale, { month: 'numeric', day: 'numeric' });
            const isToday = idx === 0;

            return (
              <div
                key={day.date}
                className={`rounded-lg border p-3 text-center transition-colors ${
                  isToday
                    ? 'border-foreground/25 bg-background ring-1 ring-foreground/10 shadow-xs'
                    : 'border-border/80 bg-muted/25 hover:bg-muted/50'
                }`}
              >
                <div className="mb-0.5 text-xs font-medium text-foreground">
                  {isToday ? t('common.today') : dayName}
                </div>
                <div className="mb-2.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                  {monthDay}
                </div>
                <div className="mb-2.5 flex justify-center">
                  {day.icon ? (
                    getWeatherIcon(day.icon, 'w-8 h-8')
                  ) : (
                    <Cloud className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>
                <div className="mb-0.5 text-sm font-semibold tabular-nums text-foreground">
                  {Math.round(day.maxTemp)}°
                </div>
                <div className="mb-2 text-xs tabular-nums text-muted-foreground">
                  {Math.round(day.minTemp)}°
                </div>
                <div className="truncate text-[11px] text-muted-foreground" title={day.description}>
                  {day.description}
                </div>
                {idx < forecast.length - 1 && (
                  <div className="mt-2 flex justify-center">
                    {getTempTrend(day.avgTemp, forecast[idx + 1].avgTemp)}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 text-right text-[11px] text-muted-foreground">
          {locale === 'zh' ? '数据来源：Open-Meteo' : 'Data source: Open-Meteo'}
        </div>
      </CardContent>
    </Card>
  );
}
