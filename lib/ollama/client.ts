import {
  OllamaBenchmarkResult,
  OllamaDeleteResponse,
  OllamaHealthStatus,
  OllamaModel,
  OllamaModelCapabilities,
  OllamaModelsResponse,
  OllamaRunningModel,
  OllamaRunningModelsResponse,
  OllamaShowResponse
} from './types'

export class OllamaClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  /**
   * Get all available models from Ollama instance
   * Uses GET /api/tags endpoint for fast model listing
   */
  async getModels(): Promise<OllamaModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        cache: 'no-store',
        headers: {
          Accept: 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(
          `Ollama API error: ${response.status} ${response.statusText}`
        )
      }

      const data: OllamaModelsResponse = await response.json()
      return data.models || []
    } catch (error) {
      console.error('Failed to fetch Ollama models:', error)
      throw error
    }
  }

  /**
   * Get detailed model capabilities from Ollama instance
   * Uses POST /api/show endpoint for detailed model information
   */
  async getModelCapabilities(
    modelName: string
  ): Promise<OllamaModelCapabilities> {
    try {
      const response = await fetch(`${this.baseUrl}/api/show`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({ name: modelName })
      })

      if (!response.ok) {
        throw new Error(
          `Ollama API error: ${response.status} ${response.statusText}`
        )
      }

      const data: OllamaShowResponse = await response.json()
      return {
        name: data.name,
        capabilities: data.capabilities || [],
        contextWindow: data.context_window || 128_000,
        parameters: data.parameters || {}
      }
    } catch (error) {
      console.error(`Failed to get capabilities for ${modelName}:`, error)
      throw error
    }
  }

  /**
   * Check if Ollama instance is available (basic ping)
   */
  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'HEAD',
        cache: 'no-store'
      })
      return response.ok
    } catch {
      return false
    }
  }

  /**
   * Detailed health check with latency measurement and model count
   */
  async healthCheck(): Promise<OllamaHealthStatus> {
    const start = Date.now()
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      })

      const latencyMs = Date.now() - start

      if (!response.ok) {
        return {
          isAvailable: false,
          latencyMs,
          modelCount: 0,
          checkedAt: start,
          error: `HTTP ${response.status} ${response.statusText}`
        }
      }

      const data: OllamaModelsResponse = await response.json()
      return {
        isAvailable: true,
        latencyMs,
        modelCount: (data.models || []).length,
        checkedAt: start
      }
    } catch (error) {
      return {
        isAvailable: false,
        latencyMs: Date.now() - start,
        modelCount: 0,
        checkedAt: start,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Get currently running/loaded models via GET /api/ps
   */
  async getRunningModels(): Promise<OllamaRunningModel[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/ps`, {
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      })

      if (!response.ok) return []

      const data: OllamaRunningModelsResponse = await response.json()
      return data.models || []
    } catch (error) {
      console.error('Failed to fetch running Ollama models:', error)
      return []
    }
  }

  /**
   * Benchmark a model by running a short inference and measuring token rate
   * Uses POST /api/generate with stream=false for clean metrics
   */
  async benchmarkModel(modelName: string): Promise<OllamaBenchmarkResult> {
    const benchmarkPrompt = 'Respond in one sentence: What is your purpose?'
    const benchmarkedAt = Date.now()

    try {
      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          model: modelName,
          prompt: benchmarkPrompt,
          stream: false,
          options: { num_predict: 64 }
        })
      })

      if (!response.ok) {
        throw new Error(
          `Benchmark API error: ${response.status} ${response.statusText}`
        )
      }

      const data = await response.json()

      // Ollama returns durations in nanoseconds
      const nsToMs = (ns: number) => Math.round(ns / 1_000_000)
      const totalDurationMs = nsToMs(data.total_duration || 0)
      const loadDurationMs = nsToMs(data.load_duration || 0)
      const promptEvalDurationMs = nsToMs(data.prompt_eval_duration || 0)
      const evalDurationMs = nsToMs(data.eval_duration || 0)

      const promptTokens = data.prompt_eval_count || 0
      const evalTokens = data.eval_count || 0

      // Tokens per second calculations
      const promptTokensPerSec =
        promptEvalDurationMs > 0
          ? Math.round((promptTokens / promptEvalDurationMs) * 1000)
          : 0
      const evalTokensPerSec =
        evalDurationMs > 0
          ? Math.round((evalTokens / evalDurationMs) * 1000)
          : 0

      return {
        modelName,
        promptTokensPerSec,
        evalTokensPerSec,
        totalDurationMs,
        loadDurationMs,
        promptEvalDurationMs,
        evalDurationMs,
        promptTokens,
        evalTokens,
        benchmarkedAt
      }
    } catch (error) {
      console.error(`Benchmark failed for ${modelName}:`, error)
      throw error
    }
  }

  /**
   * Pull (download) a model from Ollama registry
   * Returns a ReadableStream for progress tracking
   */
  async pullModel(modelName: string): Promise<ReadableStream<Uint8Array>> {
    const response = await fetch(`${this.baseUrl}/api/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: modelName, stream: true })
    })

    if (!response.ok || !response.body) {
      throw new Error(`Failed to pull model: ${response.statusText}`)
    }

    return response.body
  }

  /**
   * Delete a model from Ollama
   */
  async deleteModel(modelName: string): Promise<OllamaDeleteResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/delete`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: modelName })
      })

      if (!response.ok) {
        return {
          success: false,
          message: `Failed to delete: ${response.status} ${response.statusText}`
        }
      }

      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}
