"use client";

import { useEffect, useState } from "react";
import { Sun, Cloud, CloudRain, CloudSnow, CloudLightning, CloudFog, Thermometer } from "lucide-react";

interface WeatherWidgetProps {
  date: string;
  location: string;
}

interface WeatherData {
  weatherCode: number;
  maxTemp: number;
  minTemp: number;
}

export default function WeatherWidget({ date, location }: WeatherWidgetProps) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchWeather = async () => {
      setLoading(true);
      setError(false);
      
      try {
        // 1. Geocoding: 위치 이름으로 위도/경도 찾기
        // 위치 이름에서 '캠핑장' 같은 공통 단어 제거하면 검색 확률이 올라감
        const searchQuery = location.replace(/캠핑장|오토캠핑장|캠핑/g, "").trim() || location;
        
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=1&language=ko`);
        const geoData = await geoRes.json();
        
        let lat = 37.5665; // 기본값: 서울
        let lon = 126.9780;
        
        if (geoData.results && geoData.results.length > 0) {
          lat = geoData.results[0].latitude;
          lon = geoData.results[0].longitude;
        } else {
          // 검색 실패 시, 한국 중앙 좌표 등 대체 로직 가능 (여기선 기본 서울 좌표 사용)
        }

        // 2. 해당 날짜의 날씨 가져오기
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia/Seoul&start_date=${date}&end_date=${date}`);
        
        if (!weatherRes.ok) throw new Error("날씨 API 오류");
        
        const weatherData = await weatherRes.json();
        
        if (weatherData.daily && weatherData.daily.weather_code && weatherData.daily.weather_code.length > 0) {
          if (isMounted) {
            setWeather({
              weatherCode: weatherData.daily.weather_code[0],
              maxTemp: Math.round(weatherData.daily.temperature_2m_max[0]),
              minTemp: Math.round(weatherData.daily.temperature_2m_min[0]),
            });
          }
        } else {
          throw new Error("해당 날짜의 날씨 데이터가 없습니다.");
        }

      } catch (err) {
        console.error("날씨 정보 로드 실패:", err);
        if (isMounted) setError(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    // 오늘 기준으로 16일 이내의 날짜만 예보 가능
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(date);
    const diffDays = Math.floor((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays >= -30 && diffDays <= 16) {
      fetchWeather();
    } else {
      setLoading(false);
      setError(true); // 너무 먼 미래이거나 너무 오래된 과거
    }

    return () => {
      isMounted = false;
    };
  }, [date, location]);

  if (loading) {
    return <div className="animate-pulse bg-white/20 rounded-xl h-10 w-32"></div>;
  }

  if (error || !weather) {
    return null; // 에러나 데이터가 없으면 UI를 그리지 않음
  }

  // WMO 날씨 코드 해석
  const getWeatherInfo = (code: number) => {
    if (code === 0) return { text: "맑음", icon: <Sun className="w-7 h-7 text-yellow-500 mb-1" />, bg: "bg-orange-50 text-orange-700 border-orange-200" };
    if (code >= 1 && code <= 3) return { text: "흐림", icon: <Cloud className="w-7 h-7 text-gray-500 mb-1" />, bg: "bg-gray-50 text-gray-700 border-gray-200" };
    if (code === 45 || code === 48) return { text: "안개", icon: <CloudFog className="w-7 h-7 text-gray-400 mb-1" />, bg: "bg-gray-50 text-gray-700 border-gray-200" };
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { text: "비", icon: <CloudRain className="w-7 h-7 text-blue-500 mb-1" />, bg: "bg-blue-50 text-blue-700 border-blue-200" };
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { text: "눈", icon: <CloudSnow className="w-7 h-7 text-indigo-400 mb-1" />, bg: "bg-indigo-50 text-indigo-700 border-indigo-200" };
    if (code >= 95 && code <= 99) return { text: "뇌우", icon: <CloudLightning className="w-7 h-7 text-purple-500 mb-1" />, bg: "bg-purple-50 text-purple-700 border-purple-200" };
    
    return { text: "알 수 없음", icon: <Cloud className="w-7 h-7 text-gray-400 mb-1" />, bg: "bg-gray-50 text-gray-700 border-gray-200" };
  };

  const info = getWeatherInfo(weather.weatherCode);

  return (
    <div className={`flex flex-col items-center justify-center p-2 rounded-2xl border shadow-sm ${info.bg} shrink-0 w-[72px] h-[72px]`}>
      {info.icon}
      <div className="flex gap-1 text-[11px] font-black tracking-tighter">
        <span className="text-blue-600">{weather.minTemp}°</span>
        <span className="text-gray-300">/</span>
        <span className="text-red-500">{weather.maxTemp}°</span>
      </div>
    </div>
  );
}
