import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

import { generateText } from 'ai'
import { and,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { updateMedicalReportAnalysis } from '@/lib/db/profile-actions'
import { medicalReports } from '@/lib/db/schema'
import { selectModel } from '@/lib/utils/model-selection'
import { getModel } from '@/lib/utils/registry'

export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { reportId } = body

    if (!reportId) {
      return NextResponse.json({ error: 'Report ID is required' }, { status: 400 })
    }

    // Load report from DB and verify ownership
    const [report] = await db
      .select()
      .from(medicalReports)
      .where(and(eq(medicalReports.id, reportId), eq(medicalReports.userId, userId)))
      .limit(1)

    if (!report) {
      return NextResponse.json({ error: 'Report not found or unauthorized' }, { status: 404 })
    }

    // Resolve the active AI model config
    const cookieStore = await cookies()
    const selectedModel = await selectModel({ cookieStore })
    if (!selectedModel) {
      return NextResponse.json({ error: 'No enabled AI model is available' }, { status: 503 })
    }

    const modelInstance = getModel(`${selectedModel.providerId}:${selectedModel.id}`)

    const prompt = `You are a supportive, high-fidelity AI clinical translation assistant.
The user has uploaded a medical report or medical scan/image to their "Medical Vault" and requested a supportive, clear explanation of its clinical jargon, abbreviations, and parameters.

Report Title: ${report.title}
Report Type: ${report.reportType}
User Notes/Context: ${report.notes || 'None provided'}

Your task is to analyze these parameters and provide a supportive translation and explanation:
1. Explain common clinical terms, indicators, or abbreviations that are typical for this type of medical report (e.g. if a blood test, explain what parameters like TSH, CBC, HbA1c, CRP, or Lipids represent; if a scan/MRI/CT, explain typical radiological/anatomical terms; if a doctor's note or prescription, explain drug mechanisms).
2. Provide the explanation in BOTH English and Arabic (RTL compatible, using clear and professional Arabic terms).
3. Under no circumstances should you provide a definitive psychiatric or physical medical diagnosis or promise clinical cures. Keep the tone warm, positive, encouraging, and focused on positive psychology empowerment.
4. Always display a prominent, highly visible disclaimer at the top of the explanation:
   "This AI-generated explanation is for informational and educational purposes only. It is not a substitute for professional medical advice, diagnosis, or discussions with your physician."
   "هذا التفسير المولّد بالذكاء الاصطناعي مخصص للأغراض التثقيفية والإرشادية فقط. ولا يعد بديلاً عن الاستشارة الطبية المتخصصة، أو التشخيص، أو النقاش مع طبيبك المعالج."

Format the output in clean, elegant markdown with clear headings, bullets, and separation of English and Arabic sections. Do NOT wrap the output in markdown code block backticks (e.g., do not start with \`\`\`markdown). Just return the raw markdown text.`

    const { text } = await generateText({
      model: modelInstance,
      prompt,
      ...(selectedModel.providerOptions && {
        providerOptions: selectedModel.providerOptions
      })
    })

    const analysisResult = text.trim()

    // Cache the analysis result on the report record
    await updateMedicalReportAnalysis(userId, reportId, analysisResult)

    return NextResponse.json({
      success: true,
      analysisResult,
      report
    })
  } catch (error) {
    console.error('Error analyzing medical report:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
