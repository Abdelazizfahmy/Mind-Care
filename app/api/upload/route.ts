import { NextRequest, NextResponse } from 'next/server'

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { getCurrentUserId } from '@/lib/auth/get-current-user'
import {
  getRequiredSupabaseServiceRoleConfig,
  hasSupabaseServiceRoleConfig
} from '@/lib/supabase/env'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
const STORAGE_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || 'user-uploads'

function createStorageClient() {
  const { url, serviceRoleKey } = getRequiredSupabaseServiceRoleConfig()

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
}

export async function POST(req: NextRequest) {
  try {
    const userId = await getCurrentUserId()
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!hasSupabaseServiceRoleConfig()) {
      return NextResponse.json(
        {
          error: 'Supabase storage is not configured',
          message:
            'Set SUPABASE_INTERNAL_URL or NEXT_PUBLIC_SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY.'
        },
        { status: 400 }
      )
    }

    const contentType = req.headers.get('content-type') || ''
    if (!contentType.includes('multipart/form-data')) {
      return NextResponse.json(
        { error: 'Invalid content type' },
        { status: 400 }
      )
    }

    const formData = await req.formData()
    const file = formData.get('file') as File
    const chatId = formData.get('chatId') as string
    if (!file) {
      return NextResponse.json({ error: 'File is required' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File too large (max 5MB)' },
        { status: 400 }
      )
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file type' },
        { status: 400 }
      )
    }

    const supabase = createStorageClient()
    const result = await uploadFileToSupabase(supabase, file, userId, chatId)

    return NextResponse.json({ success: true, file: result }, { status: 200 })
  } catch (err: any) {
    console.error('Upload Error:', err)
    return NextResponse.json(
      { error: 'Upload failed', message: err.message },
      { status: 500 }
    )
  }
}

function sanitizeFilename(filename: string) {
  return filename.replace(/[^a-z0-9.\-_]/gi, '_').toLowerCase()
}

async function uploadFileToSupabase(
  supabase: SupabaseClient,
  file: File,
  userId: string,
  chatId: string
) {
  const sanitizedFileName = sanitizeFilename(file.name)
  const filePath = `${userId}/chats/${chatId}/${Date.now()}-${sanitizedFileName}`

  try {
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, buffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false
      })

    if (error) {
      throw error
    }

    const { data: publicUrlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath)

    let publicUrl = publicUrlData.publicUrl
    const internalUrl = process.env.SUPABASE_INTERNAL_URL
    const clientUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    if (internalUrl && clientUrl && publicUrl.startsWith(internalUrl)) {
      publicUrl = publicUrl.replace(internalUrl, clientUrl)
    }

    return {
      filename: file.name,
      url: publicUrl,
      mediaType: file.type,
      type: 'file'
    }
  } catch (error: any) {
    throw new Error('Upload failed: ' + error.message)
  }
}
