const axios = require('axios');

// Open-Meteo API - ¡No necesita API key!
const BASE_URL = 'https://api.open-meteo.com/v1';
const LAT = process.env.LAT || '39.4667';
const LON = process.env.LON || '-0.4667';

// Códigos WMO para traducir el clima
const weatherCodes = {
  0: 'Despejado',
  1: 'Principalmente despejado',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Niebla',
  48: 'Niebla con escarcha',
  51: 'Llovizna ligera',
  53: 'Llovizna moderada',
  55: 'Llovizna densa',
  61: 'Lluvia ligera',
  63: 'Lluvia moderada',
  65: 'Lluvia fuerte',
  71: 'Nevada ligera',
  73: 'Nevada moderada',
  75: 'Nevada intensa',
  77: 'Nieve granulada',
  80: 'Chubascos ligeros',
  81: 'Chubascos moderados',
  82: 'Chubascos violentos',
  85: 'Nevadas ligeras',
  86: 'Nevadas intensas',
  95: 'Tormenta',
  96: 'Tormenta con granizo ligero',
  99: 'Tormenta con granizo fuerte'
};

function getWeatherDescription(code) {
  return weatherCodes[code] || 'Desconocido';
}

function getCardinalDirection(degrees) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}

async function getCurrentWeather() {
  try {
    const response = await axios.get(`${BASE_URL}/forecast`, {
      params: {
        latitude: LAT,
        longitude: LON,
        current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m',
        timezone: 'Europe/Madrid',
        temperature_unit: 'celsius',
        wind_speed_unit: 'kmh'
      }
    });

    const current = response.data.current;
    
    return {
      location: 'Aldaia, Valencia',
      temperature: Math.round(current.temperature_2m),
      feels_like: Math.round(current.apparent_temperature),
      humidity: current.relative_humidity_2m,
      wind_speed: Math.round(current.wind_speed_10m),
      wind_direction: getCardinalDirection(current.wind_direction_10m),
      wind_direction_deg: current.wind_direction_10m,
      description: getWeatherDescription(current.weather_code),
      weather_code: current.weather_code,
      precipitation: current.precipitation,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error obteniendo clima actual:', error.message);
    throw new Error('No se pudo obtener el clima actual');
  }
}

async function getForecast() {
  try {
    const response = await axios.get(`${BASE_URL}/forecast`, {
      params: {
        latitude: LAT,
        longitude: LON,
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max',
        timezone: 'Europe/Madrid',
        forecast_days: 2 // Hoy y mañana
      }
    });

    const daily = response.data.daily;
    
    // Obtener datos de mañana (índice 1)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    return {
      date: tomorrow.toLocaleDateString('es-ES', { 
        weekday: 'long', 
        day: 'numeric', 
        month: 'long' 
      }),
      temp_max: Math.round(daily.temperature_2m_max[1]),
      temp_min: Math.round(daily.temperature_2m_min[1]),
      wind_speed: Math.round(daily.wind_speed_10m_max[1]),
      precipitation: daily.precipitation_sum[1],
      description: getWeatherDescription(daily.weather_code[1]),
      weather_code: daily.weather_code[1],
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error('Error obteniendo pronóstico:', error.message);
    throw new Error('No se pudo obtener el pronóstico');
  }
}

// Función adicional para obtener min/max del día actual
async function getTodayMinMax() {
  try {
    const response = await axios.get(`${BASE_URL}/forecast`, {
      params: {
        latitude: LAT,
        longitude: LON,
        daily: 'temperature_2m_max,temperature_2m_min',
        timezone: 'Europe/Madrid',
        forecast_days: 1
      }
    });

    const daily = response.data.daily;
    
    return {
      temp_min: Math.round(daily.temperature_2m_min[0]),
      temp_max: Math.round(daily.temperature_2m_max[0])
    };
  } catch (error) {
    console.error('Error obteniendo min/max del día:', error.message);
    return { temp_min: 0, temp_max: 0 };
  }
}

module.exports = {
  getCurrentWeather,
  getForecast,
  getTodayMinMax
};
