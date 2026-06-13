/**
 * Ollama Health Monitor
 * Periodic health polling with status-change events and exponential backoff.
 * Designed to be used server-side (Node.js / Next.js API routes).
 */

import { OllamaClient } from './client'
import type { OllamaHealthStatus } from './types'

type HealthChangeListener = (status: OllamaHealthStatus) => void

interface MonitorOptions {
  /** Poll interval in ms (default: 30_000) */
  intervalMs?: number
  /** Initial retry delay in ms (default: 2_000) */
  initialRetryMs?: number
  /** Max retry delay cap in ms (default: 60_000) */
  maxRetryMs?: number
}

export class OllamaHealthMonitor {
  private client: OllamaClient
  private intervalMs: number
  private initialRetryMs: number
  private maxRetryMs: number
  private timer: ReturnType<typeof setTimeout> | null = null
  private lastStatus: OllamaHealthStatus | null = null
  private listeners: Set<HealthChangeListener> = new Set()
  private consecutiveFailures = 0

  constructor(baseUrl: string, options: MonitorOptions = {}) {
    this.client = new OllamaClient(baseUrl)
    this.intervalMs = options.intervalMs ?? 30_000
    this.initialRetryMs = options.initialRetryMs ?? 2_000
    this.maxRetryMs = options.maxRetryMs ?? 60_000
  }

  /** Start the health polling loop */
  start(): void {
    if (this.timer !== null) return
    this.scheduleNext(0)
  }

  /** Stop the health polling loop */
  stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  /** Subscribe to health status change events */
  onStatusChange(listener: HealthChangeListener): () => void {
    this.listeners.add(listener)
    // Immediately emit current status if available
    if (this.lastStatus) listener(this.lastStatus)
    return () => this.listeners.delete(listener)
  }

  /** Get the most recently known health status (synchronous) */
  getLastStatus(): OllamaHealthStatus | null {
    return this.lastStatus
  }

  /** Force an immediate health check outside of the polling loop */
  async checkNow(): Promise<OllamaHealthStatus> {
    const status = await this.client.healthCheck()
    this.updateStatus(status)
    return status
  }

  private scheduleNext(delayMs: number): void {
    this.timer = setTimeout(() => {
      this.poll()
    }, delayMs)
  }

  private async poll(): Promise<void> {
    try {
      const status = await this.client.healthCheck()
      this.consecutiveFailures = 0
      this.updateStatus(status)
      this.scheduleNext(this.intervalMs)
    } catch {
      this.consecutiveFailures++
      // Exponential backoff capped at maxRetryMs
      const backoff = Math.min(
        this.initialRetryMs * Math.pow(2, this.consecutiveFailures - 1),
        this.maxRetryMs
      )
      this.scheduleNext(backoff)
    }
  }

  private updateStatus(status: OllamaHealthStatus): void {
    const prevAvailable = this.lastStatus?.isAvailable
    this.lastStatus = status

    // Notify listeners only if availability changed or first check
    if (prevAvailable === undefined || prevAvailable !== status.isAvailable) {
      this.listeners.forEach(listener => listener(status))
    }
  }
}

// Singleton instance for server-side usage
let monitorInstance: OllamaHealthMonitor | null = null

export function getOllamaHealthMonitor(): OllamaHealthMonitor {
  if (!monitorInstance) {
    const baseUrl =
      process.env.OLLAMA_BASE_URL || 'http://host.docker.internal:11434'
    monitorInstance = new OllamaHealthMonitor(baseUrl, {
      intervalMs: 30_000,
      initialRetryMs: 2_000,
      maxRetryMs: 60_000
    })
  }
  return monitorInstance
}
