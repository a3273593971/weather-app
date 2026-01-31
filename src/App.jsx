import React, { useState, useEffect } from 'react';
import { Cloud, CloudSun, CloudRain, Sun, Snowflake, Wind, Droplets, Thermometer, MapPin, Search, RefreshCw, Clock } from 'lucide-react';

function App() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [city, setCity] = useState('');
  const [recentSearches, setRecentSearches] = useState(() => {
    const saved = localStorage.getItem('weatherRecentSearches');
    return saved ? JSON.parse(saved) : [];
  });

  const getWeatherIcon = (condition) => {
    const iconMap = {
      'sunny': Sun,
      'clear': Sun,
      'cloudy': Cloud,
      'partly-cloudy': CloudSun,
      'rain': CloudRain,
      'showers': CloudRain,
      'storm': CloudRain,
      'snow': Snowflake,
      'windy': Wind,
      'default': Cloud
    };
    const Icon = iconMap[condition?.toLowerCase()] || iconMap['default'];
    return <Icon className="w-24 h-24" />;
  };

  const fetchWeather = async (latitude, longitude, cityName) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
      );
      if (!response.ok) throw new Error('获取天气数据失败');
      const data = await response.json();

      const weatherCodeMap = {
        0: { condition: 'sunny', text: '晴朗' },
        1: { condition: 'partly-cloudy', text: '多云' },
        2: { condition: 'cloudy', text: '多云' },
        3: { condition: 'cloudy', text: '阴天' },
        45: { condition: 'cloudy', text: '雾' },
        48: { condition: 'cloudy', text: '雾' },
        51: { condition: 'rain', text: '小雨' },
        53: { condition: 'rain', text: '中雨' },
        55: { condition: 'rain', text: '大雨' },
        61: { condition: 'rain', text: '小雨' },
        63: { condition: 'rain', text: '中雨' },
        65: { condition: 'rain', text: '大雨' },
        71: { condition: 'snow', text: '小雪' },
        73: { condition: 'snow', text: '中雪' },
        75: { condition: 'snow', text: '大雪' },
        80: { condition: 'rain', text: '阵雨' },
        81: { condition: 'rain', text: '阵雨' },
        82: { condition: 'rain', text: '雷阵雨' },
        95: { condition: 'rain', text: '雷暴' },
        96: { condition: 'rain', text: '雷暴' },
        99: { condition: 'rain', text: '雷暴' }
      };

      const currentCode = data.current.weather_code;
      const currentWeather = weatherCodeMap[currentCode] || { condition: 'cloudy', text: '未知' };

      setWeather({
        cityName: cityName,
        current: {
          temp: Math.round(data.current.temperature_2m),
          feelsLike: Math.round(data.current.apparent_temperature),
          humidity: data.current.relative_humidity_2m,
          windSpeed: Math.round(data.current.wind_speed_10m),
          condition: currentWeather.condition,
          conditionText: currentWeather.text,
          isDay: data.current.is_day
        },
        daily: data.daily.time.slice(0, 7).map((time, index) => ({
          date: time,
          maxTemp: Math.round(data.daily.temperature_2m_max[index]),
          minTemp: Math.round(data.daily.temperature_2m_min[index]),
          code: data.daily.weather_code[index],
          condition: (weatherCodeMap[data.daily.weather_code[index]] || { condition: 'cloudy', text: '未知' }).condition
        }))
      });

      if (cityName) {
        saveRecentSearch(cityName, latitude, longitude);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const saveRecentSearch = (name, lat, lon) => {
    const newSearch = { name, lat, lon, timestamp: Date.now() };
    const updated = [newSearch, ...recentSearches.filter(s => s.name !== name)].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem('weatherRecentSearches', JSON.stringify(updated));
  };

  const searchCity = async (cityName) => {
    if (!cityName.trim()) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=zh&format=json`
      );
      if (!response.ok) throw new Error('搜索城市失败');
      const data = await response.json();
      if (!data.results || data.results.length === 0) {
        throw new Error('未找到该城市');
      }
      const city = data.results[0];
      setCity('');
      await fetchWeather(city.latitude, city.longitude, city.name);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      setLoading(true);
      setError('');
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const response = await fetch(
              `https://geocoding-api.open-meteo.com/v1/search?name=${latitude},${longitude}&count=1&language=zh&format=json`
            );
            const data = await response.json();
            const cityName = data.results?.[0]?.name || '当前位置';
            await fetchWeather(latitude, longitude, cityName);
          } catch {
            await fetchWeather(latitude, longitude, '当前位置');
          }
        },
        (err) => {
          setError('无法获取位置信息');
          setLoading(false);
        }
      );
    } else {
      setError('您的浏览器不支持地理定位');
    }
  };

  const getWeekDay = (dateStr) => {
    const date = new Date(dateStr);
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return days[date.getDay()];
  };

  useEffect(() => {
    getCurrentLocation();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-400 via-blue-500 to-indigo-600">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-4xl font-bold text-white text-center mb-8">天气预报</h1>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 shadow-xl">
          <div className="flex gap-2 mb-4">
            <div className="flex-1 flex gap-2">
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchCity(city)}
                placeholder="输入城市名称..."
                className="flex-1 px-4 py-3 rounded-xl bg-white/20 text-white placeholder-white/60 border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/50"
              />
              <button
                onClick={() => searchCity(city)}
                className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl transition-all flex items-center gap-2"
              >
                <Search className="w-5 h-5" />
                搜索
              </button>
            </div>
            <button
              onClick={getCurrentLocation}
              className="px-6 py-3 bg-white/20 hover:bg-white/30 text-white rounded-xl transition-all flex items-center gap-2"
            >
              <MapPin className="w-5 h-5" />
              定位
            </button>
          </div>

          {recentSearches.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              <span className="text-white/60 text-sm">最近搜索:</span>
              {recentSearches.map((search, index) => (
                <button
                  key={index}
                  onClick={() => fetchWeather(search.lat, search.lon, search.name)}
                  className="text-sm px-3 py-1 bg-white/10 hover:bg-white/20 rounded-full text-white/80 transition-all"
                >
                  {search.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading && (
          <div className="text-center py-12">
            <RefreshCw className="w-16 h-16 animate-spin text-white mx-auto mb-4" />
            <p className="text-white text-lg">加载中...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-500/20 backdrop-blur-lg rounded-xl p-6 mb-6 text-white text-center">
            {error}
          </div>
        )}

        {weather && !loading && (
          <div className="space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-xl">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">{weather.cityName}</h2>
                  <p className="text-white/80 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    {new Date().toLocaleString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>
                <div className="text-6xl font-bold text-white">
                  {weather.current.temp}°
                </div>
              </div>

              <div className="flex items-center justify-center gap-8 mb-6">
                <div className="text-center">
                  {getWeatherIcon(weather.current.condition)}
                  <p className="text-white text-xl mt-2">{weather.current.conditionText}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white/10 rounded-xl p-4 text-center">
                  <Thermometer className="w-6 h-6 mx-auto mb-2 text-white/80" />
                  <p className="text-white/60 text-sm">体感温度</p>
                  <p className="text-white text-xl font-semibold">{weather.current.feelsLike}°</p>
                </div>
                <div className="bg-white/10 rounded-xl p-4 text-center">
                  <Droplets className="w-6 h-6 mx-auto mb-2 text-white/80" />
                  <p className="text-white/60 text-sm">湿度</p>
                  <p className="text-white text-xl font-semibold">{weather.current.humidity}%</p>
                </div>
                <div className="bg-white/10 rounded-xl p-4 text-center">
                  <Wind className="w-6 h-6 mx-auto mb-2 text-white/80" />
                  <p className="text-white/60 text-sm">风速</p>
                  <p className="text-white text-xl font-semibold">{weather.current.windSpeed}km/h</p>
                </div>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 shadow-xl">
              <h3 className="text-xl font-bold text-white mb-4">未来7天预报</h3>
              <div className="grid grid-cols-7 gap-2">
                {weather.daily.map((day, index) => {
                  const DayIcon = {
                    'sunny': Sun,
                    'clear': Sun,
                    'cloudy': Cloud,
                    'partly-cloudy': CloudSun,
                    'rain': CloudRain,
                    'snow': Snowflake
                  }[day.condition] || Cloud;

                  return (
                    <div key={index} className="bg-white/10 rounded-xl p-3 text-center">
                      <p className="text-white/60 text-sm mb-2">{getWeekDay(day.date)}</p>
                      <DayIcon className="w-8 h-8 mx-auto mb-2 text-white" />
                      <p className="text-white font-semibold">{day.maxTemp}°</p>
                      <p className="text-white/60 text-sm">{day.minTemp}°</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
