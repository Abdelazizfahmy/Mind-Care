import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const barcode = searchParams.get('barcode') || ''

    if (!query && !barcode) {
      return NextResponse.json({ error: 'Query parameter "q" or "barcode" is required' }, { status: 400 })
    }

    const customUserAgent = 'MindCare/1.3.0 (contact@mindcare.com)'

    // 1. If barcode search is requested, query Open Food Facts
    if (barcode) {
      try {
        const offUrl = `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
        const res = await fetch(offUrl, {
          headers: { 'User-Agent': customUserAgent }
        })
        if (res.ok) {
          const data = await res.json()
          if (data.status === 1 && data.product) {
            const prod = data.product
            const nutriments = prod.nutriments || {}
            return NextResponse.json([
              {
                foodName: prod.product_name || 'Branded Product',
                caloriesKcal: nutriments['energy-kcal_100g'] || (nutriments['energy_100g'] ? nutriments['energy_100g'] / 4.184 : 0),
                proteinGrams: nutriments.proteins_100g || 0,
                carbsGrams: nutriments.carbohydrates_100g || 0,
                fatsGrams: nutriments.fat_100g || 0,
                sugarGrams: nutriments.sugars_100g || 0,
                sodiumMg: nutriments.sodium_100g ? nutriments.sodium_100g * 1000 : 0,
                barcode: barcode,
                source: 'openfoodfacts'
              }
            ])
          }
        }
      } catch (err) {
        console.error('Open Food Facts barcode lookup failed:', err)
      }
    }

    // 2. Query USDA FoodData Central if API key is provided, or fallback to high-fidelity mocks
    const usdaApiKey = process.env.USDA_API_KEY
    if (usdaApiKey && query) {
      try {
        const usdaUrl = `https://api.nal.usda.gov/fdc/v1/foods/search?query=${encodeURIComponent(query)}&pageSize=5&api_key=${usdaApiKey}`
        const res = await fetch(usdaUrl)
        if (res.ok) {
          const data = await res.json()
          if (data.foods && data.foods.length > 0) {
            const mappedFoods = data.foods.map((food: any) => {
              const getNutrient = (id: number) => {
                const nut = food.foodNutrients?.find((n: any) => n.nutrientId === id)
                return nut ? nut.value : 0
              }
              return {
                foodName: food.description,
                caloriesKcal: getNutrient(1008), // Energy kcal
                proteinGrams: getNutrient(1003), // Protein
                carbsGrams: getNutrient(1005), // Carbohydrates
                fatsGrams: getNutrient(1004), // Total Lipid (fat)
                sugarGrams: getNutrient(2000), // Sugars
                sodiumMg: getNutrient(1093), // Sodium
                fdcId: String(food.fdcId),
                source: 'usda'
              }
            })
            return NextResponse.json(mappedFoods)
          }
        }
      } catch (err) {
        console.error('USDA API search failed:', err)
      }
    }

    // 3. High-Fidelity Mock Search Fallback for Local Dev (including Egypt & Arab-favorite foods!)
    const cleanQuery = query.toLowerCase().trim()
    const mockDb = [
      { foodName: 'Koshary (Egyptian Rice, Lentils & Pasta)', caloriesKcal: 380, proteinGrams: 12, carbsGrams: 68, fatsGrams: 6, sugarGrams: 3, sodiumMg: 450 },
      { foodName: 'Falafel / Taameya (Egyptian fava bean)', caloriesKcal: 333, proteinGrams: 13, carbsGrams: 31, fatsGrams: 18, sugarGrams: 2, sodiumMg: 290 },
      { foodName: 'Ful Medames (Fava beans with olive oil)', caloriesKcal: 110, proteinGrams: 7, carbsGrams: 18, fatsGrams: 2.5, sugarGrams: 1, sodiumMg: 220 },
      { foodName: 'Shish Tawook (Grilled Chicken Skewers)', caloriesKcal: 190, proteinGrams: 26, carbsGrams: 2, fatsGrams: 8, sugarGrams: 0, sodiumMg: 380 },
      { foodName: 'Kabsa (Saudi Rice & Chicken)', caloriesKcal: 420, proteinGrams: 18, carbsGrams: 52, fatsGrams: 14, sugarGrams: 1, sodiumMg: 610 },
      { foodName: 'Dates (Medjool, 2 pieces)', caloriesKcal: 132, proteinGrams: 0.8, carbsGrams: 36, fatsGrams: 0.2, sugarGrams: 32, sodiumMg: 1 },
      { foodName: 'Apple (Medium)', caloriesKcal: 95, proteinGrams: 0.5, carbsGrams: 25, fatsGrams: 0.3, sugarGrams: 19, sodiumMg: 2 },
      { foodName: 'Greek Yogurt (Plain, Low Fat)', caloriesKcal: 130, proteinGrams: 15, carbsGrams: 6, fatsGrams: 3, sugarGrams: 4, sodiumMg: 60 },
      { foodName: 'Espresso / Black Coffee', caloriesKcal: 2, proteinGrams: 0.1, carbsGrams: 0, fatsGrams: 0, sugarGrams: 0, sodiumMg: 2 },
      { foodName: 'Green Tea (Unsweetened)', caloriesKcal: 0, proteinGrams: 0, carbsGrams: 0, fatsGrams: 0, sugarGrams: 0, sodiumMg: 0 }
    ]

    const matched = mockDb.filter(f => f.foodName.toLowerCase().includes(cleanQuery))
    const results = matched.length > 0 ? matched : mockDb.slice(0, 5)

    const finalResults = results.map(f => ({
      ...f,
      source: 'mock_database'
    }))

    return NextResponse.json(finalResults)
  } catch (error) {
    console.error('Error searching nutrition data:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
