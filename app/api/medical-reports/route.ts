import { NextRequest, NextResponse } from 'next/server'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import {
  deleteMedicalReport,
  getMedicalReports,
  saveMedicalReport} from '@/lib/db/profile-actions'

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const reports = await getMedicalReports(userId)
    return NextResponse.json(reports)
  } catch (error) {
    console.error('Error fetching medical reports:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { title, reportType, fileUrl, fileType, notes } = body

    if (!title || !reportType || !fileUrl || !fileType) {
      return NextResponse.json({ error: 'Title, reportType, fileUrl, and fileType are required' }, { status: 400 })
    }

    const newReport = await saveMedicalReport(userId, {
      userId,
      title,
      reportType,
      fileUrl,
      fileType,
      notes: notes || null
    })

    return NextResponse.json(newReport)
  } catch (error) {
    console.error('Error saving medical report:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const reportId = searchParams.get('id')

    if (!reportId) {
      return NextResponse.json({ error: 'Report ID is required' }, { status: 400 })
    }

    const deletedReport = await deleteMedicalReport(userId, reportId)
    if (!deletedReport) {
      return NextResponse.json({ error: 'Report not found or unauthorized' }, { status: 404 })
    }

    return NextResponse.json({ success: true, deleted: deletedReport })
  } catch (error) {
    console.error('Error deleting medical report:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
