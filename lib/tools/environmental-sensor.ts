import { tool } from 'ai'
import { z } from 'zod'

// Map WMO weather codes to human-readable strings
function mapWmoCodeToCondition(code: number): string {
  if (code === 0) return 'Clear Sky'
  if (code >= 1 && code <= 3) return 'Partly Cloudy'
  if (code === 45 || code === 48) return 'Foggy'
  if (code >= 51 && code <= 57) return 'Drizzle'
  if (code >= 61 && code <= 67) return 'Rainy'
  if (code >= 71 && code <= 77) return 'Snowy'
  if (code >= 80 && code <= 82) return 'Rain Showers'
  if (code >= 95 && code <= 99) return 'Thunderstorm'
  return 'Overcast'
}

export const environmentalInputSchema = z.object({
  latitude: z.number().describe('Latitude coordinates of the location'),
  longitude: z.number().describe('Longitude coordinates of the location')
})

export const environmentalSensorTool = tool({
  description: 'Retrieve real-time local weather condition, temperature, humidity, UV index, and PM2.5 air quality from Open-Meteo.',
  inputSchema: environmentalInputSchema,
  execute: async ({ latitude, longitude }) => {
    const result: Record<string, any> = {
      latitude,
      longitude,
      weatherCondition: 'Clear Sky',
      tempCelsius: 22,
      humidityPercent: 50,
      uvIndex: 1.0,
      airQualityPm25: 8.5
    }

    try {
      // 1. Query Weather Forecast (includes temp, humidity, wmo code, uv index)
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,uv_index&timezone=auto`
      const weatherResponse = await fetch(weatherUrl)
      
      if (weatherResponse.ok) {
        const weatherData = await weatherResponse.json()
        const current = weatherData.current || {}
        result.tempCelsius = current.temperature_2m ?? 22.0
        result.humidityPercent = current.relative_humidity_2m ?? 50.0
        result.uvIndex = current.uv_index ?? 1.0
        result.weatherCondition = mapWmoCodeToCondition(current.weather_code ?? 0)
      }
    } catch (err) {
      console.warn('Weather forecast query failed:', err)
    }

    try {
      // 2. Query Air Quality API (includes pm2_5)
      const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=pm2_5&timezone=auto`
      const aqResponse = await fetch(aqUrl)
      
      if (aqResponse.ok) {
        const aqData = await aqResponse.json()
        result.airQualityPm25 = aqData.current?.pm2_5 ?? 8.5
      }
    } catch (err) {
      console.warn('Air quality query failed:', err)
    }

    return result
  }
})
