/**
 * Ollama Model Manager
 * Centralized service for model discovery, capability detection, and management.
 * Used by the Ollama Dashboard and Chat Mode agent.
 */

import { OllamaClient } from './client'
import type {
  OllamaBenchmarkResult,
  OllamaDeleteResponse,
  OllamaHealthStatus,
  OllamaModel,
  OllamaModelCapabilities,
  OllamaRunningModel
} from './types'

export interface EnrichedModel extends OllamaModel {
  isRunning: boolean
  capabilities?: OllamaModelCapabilities
  lastBenchmark?: OllamaBenchmarkResult
  /** Formatted size string, e.g. "4.2 GB" */
  sizeFormatted: string
  /** Family derived from details, e.g. "llama", "qwen", "mistral" */
  family: string
  /** Whether model supports vision (image) inputs */
  supportsVision: boolean
  /** Whether model supports tool/function calling */
  supportsTools: boolean
}

function formatBytes(bytes: number): string {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(0)} MB`
  return `${bytes} B`
}

function extractFamily(model: OllamaModel): string {
  return model.details?.family || model.name.split(':')[0].toLowerCase()
}

export class OllamaModelManager {
  private client: OllamaClient
  /** In-memory cache of benchmark results (per model name) */
  private benchmarkCache = new Map<string, OllamaBenchmarkResult>()

  constructor(baseUrl: string) {
    this.client = new OllamaClient(baseUrl)
  }

  /**
   * Get all installed models, enriched with running status and capability hints.
   */
  async getEnrichedModels(): Promise<EnrichedModel[]> {
    const [models, runningModels] = await Promise.all([
      this.client.getModels().catch(() => [] as OllamaModel[]),
      this.client.getRunningModels().catch(() => [] as OllamaRunningModel[])
    ])

    const runningNames = new Set(runningModels.map(r => r.name))

    return models.map(model => {
      const family = extractFamily(model)
      const lastBenchmark = this.benchmarkCache.get(model.name)

      return {
        ...model,
        isRunning: runningNames.has(model.name),
        lastBenchmark,
        sizeFormatted: formatBytes(model.size),
        family,
        // Vision capability heuristic based on family/name
        supportsVision:
          family.includes('llava') ||
          family.includes('bakllava') ||
          model.name.includes('vision'),
        // Tool/function calling heuristic
        supportsTools:
          family.includes('mistral') ||
          family.includes('qwen') ||
          family.includes('llama3') ||
          model.name.includes('instruct')
      }
    })
  }

  /**
   * Get current health status of the Ollama instance.
   */
  async getHealth(): Promise<OllamaHealthStatus> {
    return this.client.healthCheck()
  }

  /**
   * Get currently loaded/running models.
   */
  async getRunningModels(): Promise<OllamaRunningModel[]> {
    return this.client.getRunningModels()
  }

  /**
   * Run a benchmark on a model and cache the result.
   */
  async benchmarkModel(modelName: string): Promise<OllamaBenchmarkResult> {
    const result = await this.client.benchmarkModel(modelName)
    this.benchmarkCache.set(modelName, result)
    return result
  }

  /**
   * Get cached benchmark result without running a new benchmark.
   */
  getCachedBenchmark(modelName: string): OllamaBenchmarkResult | undefined {
    return this.benchmarkCache.get(modelName)
  }

  /**
   * Pull a model and stream progress events to a callback.
   */
  async pullModelWithProgress(
    modelName: string,
    onProgress: (status: string, completed?: number, total?: number) => void
  ): Promise<void> {
    const stream = await this.client.pullModel(modelName)
    const reader = stream.getReader()
    const decoder = new TextDecoder()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const lines = decoder.decode(value).split('\n').filter(Boolean)
        for (const line of lines) {
          try {
            const event = JSON.parse(line)
            onProgress(event.status, event.completed, event.total)
          } catch {
            // Skip non-JSON lines
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }

  /**
   * Delete a model from Ollama.
   */
  async deleteModel(modelName: string): Promise<OllamaDeleteResponse> {
    const result = await this.client.deleteModel(modelName)
    if (result.success) {
      this.benchmarkCache.delete(modelName)
    }
    return result
  }

  /**
   * Get enriched details for a single model including capabilities.
   */
  async getModelDetails(
    modelName: string
  ): Promise<EnrichedModel & { capabilities: OllamaModelCapabilities }> {
    const [models, capabilities] = await Promise.all([
      this.getEnrichedModels(),
      this.client.getModelCapabilities(modelName)
    ])

    const model = models.find(m => m.name === modelName)
    if (!model) {
      throw new Error(`Model ${modelName} not found`)
    }

    return { ...model, capabilities }
  }
}

// Factory that creates a manager for the configured Ollama base URL
export function createOllamaModelManager(): OllamaModelManager {
  const baseUrl =
    process.env.OLLAMA_BASE_URL || 'http://host.docker.internal:11434'
  return new OllamaModelManager(baseUrl)
}
