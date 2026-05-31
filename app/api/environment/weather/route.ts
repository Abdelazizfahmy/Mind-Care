import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const lat = searchParams.get('lat') || '30.0444' // Cairo default latitude
    const lng = searchParams.get('lng') || '31.2357' // Cairo default longitude

    // 1. Query Open-Meteo Weather Forecast API
    let weatherData: any = null
    try {
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code,uv_index`
      const res = await fetch(weatherUrl)
      if (res.ok) {
        weatherData = await res.json()
      }
    } catch (err) {
      console.error('Error fetching Open-Meteo weather forecast:', err)
    }

    // 2. Query Open-Meteo Air Quality API
    let airQualityData: any = null
    try {
      const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=pm2_5`
      const res = await fetch(aqUrl)
      if (res.ok) {
        airQualityData = await res.json()
      }
    } catch (err) {
      console.error('Error fetching Open-Meteo air quality forecast:', err)
    }

    // Interpret Weather Code to Condition String
    const interpretWeatherCode = (code?: number): string => {
      if (code === undefined) return 'Clear'
      if (code === 0) return 'Sunny'
      if (code >= 1 && code <= 3) return 'Partly Cloudy'
      if (code >= 45 && code <= 48) return 'Foggy'
      if (code >= 51 && code <= 67) return 'Rainy'
      if (code >= 71 && code <= 77) return 'Snowy'
      if (code >= 80 && code <= 82) return 'Showers'
      if (code >= 95 && code <= 99) return 'Thunderstorm'
      return 'Clear'
    }

    const currentTemp = weatherData?.current?.temperature_2m ?? 24.5
    const currentHumidity = weatherData?.current?.relative_humidity_2m ?? 55
    const weatherCode = weatherData?.current?.weather_code ?? 0
    const uvIndex = weatherData?.current?.uv_index ?? 4.0
    const pm25 = airQualityData?.current?.pm2_5 ?? 12.0

    // Reverse geocode city names for popular Egypt/Arab country coordinates or fallback
    let city = 'Cairo'
    const latitude = parseFloat(lat)
    const longitude = parseFloat(lng)

    if (Math.abs(latitude - 30.0444) < 0.5 && Math.abs(longitude - 31.2357) < 0.5) city = 'Cairo, Egypt'
    else if (Math.abs(latitude - 24.7136) < 0.5 && Math.abs(longitude - 46.6753) < 0.5) city = 'Riyadh, Saudi Arabia'
    else if (Math.abs(latitude - 25.2048) < 0.5 && Math.abs(longitude - 55.2708) < 0.5) city = 'Dubai, UAE'
    else if (Math.abs(latitude - 31.9522) < 0.5 && Math.abs(longitude - 35.9106) < 0.5) city = 'Amman, Jordan'
    else if (Math.abs(latitude - 33.8938) < 0.5 && Math.abs(longitude - 35.5018) < 0.5) city = 'Beirut, Lebanon'
    else city = `Lat:${latitude.toFixed(2)}, Lng:${longitude.toFixed(2)}`

    return NextResponse.json({
      weatherCondition: interpretWeatherCode(weatherCode),
      tempCelsius: currentTemp,
      humidityPercent: currentHumidity,
      uvIndex: uvIndex,
      airQualityPm25: pm25,
      locationCity: city,
      lightExposureHours: uvIndex > 5 ? 2.5 : uvIndex > 2 ? 1.5 : 0.5
    })
  } catch (error) {
    console.error('Error in weather auto-fetch route:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
