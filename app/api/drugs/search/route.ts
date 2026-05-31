import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''

    if (!query) {
      return NextResponse.json([])
    }

    // 1. Query RxNorm REST API for autocomplete
    try {
      const rxNormUrl = `https://rxnav.nlm.nih.gov/REST/drugs.json?name=${encodeURIComponent(query)}`
      const res = await fetch(rxNormUrl)
      if (res.ok) {
        const data = await res.json()
        const conceptProperties = data.drugGroup?.conceptGroup?.flatMap((g: any) => g.conceptProperties || []) || []
        
        if (conceptProperties.length > 0) {
          const results = conceptProperties.slice(0, 10).map((c: any) => ({
            name: c.name,
            rxcui: c.rxcui,
            synonym: c.synonym || ''
          }))
          return NextResponse.json(results)
        }
      }
    } catch (err) {
      console.error('RxNorm search failed:', err)
    }

    // 2. High-fidelity fallback list (including common psychiatric and general OTC drugs)
    const mockCatalog = [
      { name: 'Fluoxetine (Prozac)', rxcui: '4493' },
      { name: 'Sertraline (Zoloft)', rxcui: '36437' },
      { name: 'Escitalopram (Lexapro)', rxcui: '321894' },
      { name: 'Citalopram (Celexa)', rxcui: '2556' },
      { name: 'Paroxetine (Paxil)', rxcui: '32937' },
      { name: 'Lithium Carbonate', rxcui: '6448' },
      { name: 'Lamotrigine (Lamictal)', rxcui: '327361' },
      { name: 'Sodium Valproate (Depakene)', rxcui: '38287' },
      { name: 'Phenelzine (Nardil)', rxcui: '8123' },
      { name: 'Aspirin', rxcui: '1191' },
      { name: 'Ibuprofen (Advil / Motrin)', rxcui: '5640' },
      { name: 'Naproxen (Aleve)', rxcui: '7258' },
      { name: 'Acetaminophen (Paracetamol / Panadol)', rxcui: '161' },
      { name: 'Tramadol (Ultram)', rxcui: '10689' }
    ]

    const cleanQuery = query.toLowerCase().trim()
    const matches = mockCatalog.filter(d => d.name.toLowerCase().includes(cleanQuery))
    const results = matches.length > 0 ? matches : mockCatalog.slice(0, 5)

    return NextResponse.json(results)
  } catch (error) {
    console.error('Error in drug search route:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
