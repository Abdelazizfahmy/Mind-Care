export interface OllamaModel {
  name: string
  model: string
  modified_at: string
  size: number
  digest: string
  details?: {
    format: string
    family: string
    families?: string[]
    parameter_size: string
    quantization_level: string
  }
}

export interface OllamaModelCapabilities {
  name: string
  capabilities: string[]
  contextWindow: number
  parameters: Record<string, any>
  timestamp?: number
}

export interface OllamaModelsResponse {
  models: OllamaModel[]
}

export interface OllamaShowResponse {
  name: string
  capabilities: string[]
  context_window: number
  parameters: Record<string, any>
}

/** Health status from GET /api/tags + latency probe */
export interface OllamaHealthStatus {
  isAvailable: boolean
  latencyMs: number
  modelCount: number
  checkedAt: number
  error?: string
}

/** A currently-running model from GET /api/ps */
export interface OllamaRunningModel {
  name: string
  model: string
  size: number
  digest: string
  expires_at: string
  size_vram: number
}

export interface OllamaRunningModelsResponse {
  models: OllamaRunningModel[]
}

/** Benchmark result for a single model */
export interface OllamaBenchmarkResult {
  modelName: string
  promptTokensPerSec: number
  evalTokensPerSec: number
  totalDurationMs: number
  loadDurationMs: number
  promptEvalDurationMs: number
  evalDurationMs: number
  promptTokens: number
  evalTokens: number
  benchmarkedAt: number
}

/** Response from POST /api/pull */
export interface OllamaPullResponse {
  status: string
  digest?: string
  total?: number
  completed?: number
}

/** Response from DELETE /api/delete */
export interface OllamaDeleteResponse {
  success: boolean
  message?: string
}
