import { NextRequest, NextResponse } from 'next/server'

import { createOllamaModelManager } from '@/lib/ollama/model-manager'

const manager = createOllamaModelManager()

/** GET /api/ollama — list all models with health status */
export async function GET() {
  try {
    const [models, health, running] = await Promise.all([
      manager.getEnrichedModels(),
      manager.getHealth(),
      manager.getRunningModels()
    ])

    return NextResponse.json({
      health,
      models,
      runningModels: running,
      timestamp: Date.now()
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json(
      { error: 'Failed to fetch Ollama status', detail: message },
      { status: 503 }
    )
  }
}

/** POST /api/ollama — benchmark or delete a model */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, modelName } = body as {
      action: 'benchmark' | 'delete' | 'pull'
      modelName: string
    }

    if (!modelName) {
      return NextResponse.json(
        { error: 'modelName is required' },
        { status: 400 }
      )
    }

    switch (action) {
      case 'benchmark': {
        const result = await manager.benchmarkModel(modelName)
        return NextResponse.json({ benchmark: result })
      }

      case 'delete': {
        const result = await manager.deleteModel(modelName)
        if (!result.success) {
          return NextResponse.json(
            { error: result.message || 'Delete failed' },
            { status: 400 }
          )
        }
        return NextResponse.json({ success: true, modelName })
      }

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
