import { NextRequest, NextResponse } from 'next/server'

import { executePharmacologyCheck } from '@/lib/tools/pharmacology'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { medications } = body

    if (!medications || !Array.isArray(medications) || medications.length < 2) {
      return NextResponse.json({ error: 'A medications list containing at least 2 drugs is required' }, { status: 400 })
    }

    const checkInteraction = true
    const results = await executePharmacologyCheck({ medications, checkInteraction })

    return NextResponse.json(results)
  } catch (error) {
    console.error('Error in drug interaction API endpoint:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
