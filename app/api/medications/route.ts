import { NextRequest, NextResponse } from 'next/server'

import crypto from 'crypto'
import { and, desc,eq } from 'drizzle-orm'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import { db } from '@/lib/db'
import { userMedications } from '@/lib/db/schema'

const ENCRYPTION_ALGORITHM = 'aes-256-gcm'
const KEY = crypto.scryptSync(
  process.env.MEDICATION_ENCRYPTION_KEY || 'mindcare_default_secret_key_rotation_2026',
  'salt',
  32
)

function encrypt(text: string): string {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, KEY, iv)
  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')
  const authTag = cipher.getAuthTag().toString('hex')
  return `${iv.toString('hex')}:${authTag}:${encrypted}`
}

function decrypt(encryptedText: string): string {
  try {
    if (!encryptedText.includes(':')) {
      // Return plaintext if it wasn't encrypted yet (legacy rows)
      return encryptedText
    }
    const parts = encryptedText.split(':')
    if (parts.length !== 3) return '[Decryption Error]'

    const iv = Buffer.from(parts[0], 'hex')
    const authTag = Buffer.from(parts[1], 'hex')
    const encrypted = parts[2]

    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, KEY, iv)
    decipher.setAuthTag(authTag)
    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')
    return decrypted
  } catch (err) {
    console.error('Decryption of medication failed:', err)
    return '[Unavailable/Secured Medication]'
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const list = await db
      .select()
      .from(userMedications)
      .where(eq(userMedications.userId, userId))
      .orderBy(desc(userMedications.createdAt))

    // Map through list and decrypt names securely
    const decryptedList = list.map(med => ({
      ...med,
      medicationName: decrypt(med.medicationName)
    }))

    return NextResponse.json(decryptedList)
  } catch (error) {
    console.error('Error fetching user medications:', error)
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
    const { medicationName, rxcui, fdaNdc, dosage, frequency, prescribedFor, startDate, endDate } = body

    if (!medicationName) {
      return NextResponse.json({ error: 'Medication name is required' }, { status: 400 })
    }

    // Encrypt medication name securely
    const encryptedName = encrypt(medicationName.trim())

    const [newMed] = await db
      .insert(userMedications)
      .values({
        userId,
        medicationName: encryptedName,
        rxcui: rxcui || null,
        fdaNdc: fdaNdc || null,
        dosage: dosage || '',
        frequency: frequency || '',
        prescribedFor: prescribedFor || '',
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        isActive: true,
        sideEffects: [],
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning()

    return NextResponse.json({
      ...newMed,
      medicationName: medicationName.trim()
    })
  } catch (error) {
    console.error('Error adding user medication:', error)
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
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Medication ID is required' }, { status: 400 })
    }

    // Verify ownership
    const [existing] = await db
      .select()
      .from(userMedications)
      .where(and(eq(userMedications.id, id), eq(userMedications.userId, userId)))
      .limit(1)

    if (!existing) {
      return NextResponse.json({ error: 'Medication not found' }, { status: 404 })
    }

    await db
      .delete(userMedications)
      .where(and(eq(userMedications.id, id), eq(userMedications.userId, userId)))

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting medication:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
