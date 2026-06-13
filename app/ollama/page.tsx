'use client'

/**
 * Ollama Model Management Dashboard
 * Displays all local models, health status, benchmarks, and management actions.
 */

import { useEffect, useState, useCallback } from 'react'

import {
  Activity,
  AlertCircle,
  Brain,
  CheckCircle,
  ChevronRight,
  Clock,
  Cpu,
  Database,
  Eye,
  HardDrive,
  RefreshCw,
  Server,
  Trash2,
  Wrench,
  Zap
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/contexts/language-context'

interface OllamaModel {
  name: string
  model: string
  size: number
  sizeFormatted: string
  family: string
  isRunning: boolean
  supportsVision: boolean
  supportsTools: boolean
  details?: {
    parameter_size: string
    quantization_level: string
    family: string
  }
  lastBenchmark?: {
    evalTokensPerSec: number
    totalDurationMs: number
    benchmarkedAt: number
  }
}

interface OllamaHealth {
  isAvailable: boolean
  latencyMs: number
  modelCount: number
  checkedAt: number
  error?: string
}

interface OllamaData {
  health: OllamaHealth
  models: OllamaModel[]
  runningModels: Array<{ name: string; expires_at: string }>
  timestamp: number
}

export default function OllamaDashboardPage() {
  const { isRTL } = useLanguage()
  const [data, setData] = useState<OllamaData | null>(null)
  const [loading, setLoading] = useState(true)
  const [benchmarking, setBenchmarking] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/ollama')
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } catch {
      toast.error('Failed to connect to Ollama API')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    // Refresh every 30 seconds
    const interval = setInterval(fetchData, 30_000)
    return () => clearInterval(interval)
  }, [fetchData])

  const handleBenchmark = async (modelName: string) => {
    setBenchmarking(modelName)
    try {
      const res = await fetch('/api/ollama', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'benchmark', modelName })
      })
      const json = await res.json()
      if (res.ok && json.benchmark) {
        toast.success(
          `${modelName}: ${json.benchmark.evalTokensPerSec} tok/s generation speed`
        )
        fetchData()
      } else {
        toast.error(`Benchmark failed: ${json.error || 'Unknown error'}`)
      }
    } catch {
      toast.error('Benchmark request failed')
    } finally {
      setBenchmarking(null)
    }
  }

  const handleDelete = async (modelName: string) => {
    if (!confirm(`Delete model "${modelName}"? This cannot be undone.`)) return
    setDeleting(modelName)
    try {
      const res = await fetch('/api/ollama', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', modelName })
      })
      const json = await res.json()
      if (res.ok && json.success) {
        toast.success(`Deleted ${modelName}`)
        fetchData()
      } else {
        toast.error(`Delete failed: ${json.error || 'Unknown error'}`)
      }
    } catch {
      toast.error('Delete request failed')
    } finally {
      setDeleting(null)
    }
  }

  const getLatencyColor = (ms: number) => {
    if (ms < 100) return 'text-emerald-500'
    if (ms < 500) return 'text-amber-500'
    return 'text-rose-500'
  }

  const getLatencyLabel = (ms: number) => {
    if (ms < 100) return 'Excellent'
    if (ms < 500) return 'Good'
    return 'Slow'
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-sky-500" />
        <p className="text-muted-foreground text-sm font-medium">
          Connecting to Ollama...
        </p>
      </div>
    )
  }

  const health = data?.health
  const models = data?.models || []

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-muted/20 to-background p-6 md:p-10">
      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 border-b border-border/40 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <Brain className="size-8 text-sky-500" />
              Ollama Model Dashboard
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Local AI model management — private, offline, no data leaves your machine
            </p>
          </div>
          <Button
            onClick={fetchData}
            variant="outline"
            className="rounded-full gap-2 border-sky-500/30 hover:border-sky-500"
            id="refresh-ollama-btn"
          >
            <RefreshCw className="size-4" />
            Refresh
          </Button>
        </div>

        {/* Health Status Banner */}
        <div
          className={`rounded-3xl border p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
            health?.isAvailable
              ? 'border-emerald-500/30 bg-emerald-500/5'
              : 'border-rose-500/30 bg-rose-500/5 animate-pulse'
          }`}
        >
          <div className="flex items-center gap-4">
            <div
              className={`p-3 rounded-2xl ${health?.isAvailable ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}
            >
              {health?.isAvailable ? (
                <CheckCircle className="size-6" />
              ) : (
                <AlertCircle className="size-6" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-foreground text-base">
                {health?.isAvailable
                  ? 'Ollama Online — Models Ready'
                  : 'Ollama Offline — Check Docker'}
              </h3>
              <p className="text-muted-foreground text-sm">
                {health?.isAvailable
                  ? `${health.modelCount} model${health.modelCount !== 1 ? 's' : ''} installed • Last checked ${new Date(health.checkedAt).toLocaleTimeString()}`
                  : health?.error || 'Cannot reach Ollama instance. Make sure it is running.'}
              </p>
            </div>
          </div>

          {health?.isAvailable && (
            <div className="flex items-center gap-6 shrink-0">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getLatencyColor(health.latencyMs)}`}>
                  {health.latencyMs}ms
                </div>
                <div className="text-xs text-muted-foreground">{getLatencyLabel(health.latencyMs)}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-sky-500">{health.modelCount}</div>
                <div className="text-xs text-muted-foreground">Models</div>
              </div>
              {data?.runningModels && data.runningModels.length > 0 && (
                <div className="text-center">
                  <div className="text-2xl font-bold text-amber-500">{data.runningModels.length}</div>
                  <div className="text-xs text-muted-foreground">Running</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Stats Row */}
        {health?.isAvailable && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: 'Total Models',
                value: String(models.length),
                icon: Database,
                color: 'text-sky-500',
                bg: 'bg-sky-500/10'
              },
              {
                label: 'Running Now',
                value: String(data?.runningModels?.length ?? 0),
                icon: Activity,
                color: 'text-emerald-500',
                bg: 'bg-emerald-500/10'
              },
              {
                label: 'Vision Models',
                value: String(models.filter(m => m.supportsVision).length),
                icon: Eye,
                color: 'text-amber-500',
                bg: 'bg-amber-500/10'
              },
              {
                label: 'Tool-capable',
                value: String(models.filter(m => m.supportsTools).length),
                icon: Wrench,
                color: 'text-rose-400',
                bg: 'bg-rose-500/10'
              }
            ].map(stat => (
              <div
                key={stat.label}
                className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-5 flex items-center gap-4 shadow-sm"
              >
                <div className={`p-2.5 rounded-2xl ${stat.bg}`}>
                  <stat.icon className={`size-5 ${stat.color}`} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Model Cards Grid */}
        <div>
          <h2 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
            <Server className="size-5 text-sky-500" />
            Installed Models
          </h2>

          {models.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border/40 bg-background/40 p-12 text-center">
              <Brain className="size-12 text-muted/40 mx-auto mb-4" />
              <p className="text-muted-foreground">
                {health?.isAvailable
                  ? 'No models installed. Pull a model with: ollama pull qwen2.5:14b'
                  : 'Cannot load models — Ollama is offline.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {models.map(model => (
                <div
                  key={model.name}
                  id={`model-card-${model.name.replace(/[:.]/g, '-')}`}
                  className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm relative overflow-hidden group hover:border-sky-500/30 transition-all duration-200"
                >
                  {/* Running indicator */}
                  {model.isRunning && (
                    <div className="absolute top-4 right-4">
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
                        RUNNING
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col gap-4">
                    {/* Model name + family */}
                    <div>
                      <h3 className="font-bold text-foreground text-base pr-20 truncate">
                        {model.name}
                      </h3>
                      <p className="text-xs text-muted-foreground capitalize mt-0.5">
                        {model.family} family
                        {model.details?.parameter_size &&
                          ` • ${model.details.parameter_size}`}
                        {model.details?.quantization_level &&
                          ` • ${model.details.quantization_level}`}
                      </p>
                    </div>

                    {/* Capability badges */}
                    <div className="flex flex-wrap gap-1.5">
                      {model.supportsVision && (
                        <span className="text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg px-2 py-0.5 flex items-center gap-1">
                          <Eye className="size-3" />
                          Vision
                        </span>
                      )}
                      {model.supportsTools && (
                        <span className="text-[10px] font-bold bg-sky-500/10 border border-sky-500/20 text-sky-400 rounded-lg px-2 py-0.5 flex items-center gap-1">
                          <Wrench className="size-3" />
                          Tools
                        </span>
                      )}
                      <span className="text-[10px] font-bold bg-muted/30 border border-border/20 text-muted-foreground rounded-lg px-2 py-0.5 flex items-center gap-1">
                        <HardDrive className="size-3" />
                        {model.sizeFormatted}
                      </span>
                    </div>

                    {/* Benchmark result */}
                    {model.lastBenchmark ? (
                      <div className="rounded-2xl bg-muted/20 border border-border/20 p-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap className="size-4 text-amber-500" />
                          <span className="text-xs font-semibold text-foreground">
                            {model.lastBenchmark.evalTokensPerSec} tok/s
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="size-3" />
                          {(model.lastBenchmark.totalDurationMs / 1000).toFixed(1)}s total
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-muted/10 border border-dashed border-border/20 p-3 text-center text-xs text-muted-foreground">
                        No benchmark yet — run one below
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2 border-t border-border/20">
                      <Button
                        id={`benchmark-btn-${model.name.replace(/[:.]/g, '-')}`}
                        onClick={() => handleBenchmark(model.name)}
                        disabled={benchmarking === model.name}
                        variant="outline"
                        size="sm"
                        className="rounded-full gap-1.5 flex-1 text-xs border-sky-500/30 hover:border-sky-500 hover:text-sky-500"
                      >
                        {benchmarking === model.name ? (
                          <RefreshCw className="size-3 animate-spin" />
                        ) : (
                          <Cpu className="size-3" />
                        )}
                        {benchmarking === model.name ? 'Running...' : 'Benchmark'}
                      </Button>
                      <Button
                        id={`delete-btn-${model.name.replace(/[:.]/g, '-')}`}
                        onClick={() => handleDelete(model.name)}
                        disabled={deleting === model.name}
                        variant="ghost"
                        size="sm"
                        className="rounded-full text-rose-400 hover:text-rose-500 hover:bg-rose-500/10"
                      >
                        {deleting === model.name ? (
                          <RefreshCw className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Links */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-border/30">
          <Link
            href="/search"
            className="text-xs text-muted-foreground hover:text-sky-500 flex items-center gap-1 transition-colors"
          >
            <Brain className="size-3" />
            Start Chat Mode
            <ChevronRight className="size-3" />
          </Link>
          <Link
            href="/memory"
            className="text-xs text-muted-foreground hover:text-sky-500 flex items-center gap-1 transition-colors"
          >
            <Database className="size-3" />
            Memory Timeline
            <ChevronRight className="size-3" />
          </Link>
        </div>
      </div>
    </div>
  )
}
