'use client'

/**
 * Memory Timeline Page
 * Visual interface for the user to view, manage, and delete their long-term memories.
 * Shows what the AI knows about the user across Chat Mode sessions.
 */

import { useCallback, useEffect, useState } from 'react'

import {
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Edit3,
  Heart,
  Lightbulb,
  MessageCircleHeart,
  Star,
  Target,
  Trash2,
  TrendingUp,
  User,
  X
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useLanguage } from '@/lib/contexts/language-context'

interface Memory {
  id: string
  content: string
  memoryType: string
  importanceScore: number
  sourceType: string
  isActive: boolean
  createdAt: string
  updatedAt?: string
}

const MEMORY_TYPE_CONFIG: Record<
  string,
  { label: string; icon: typeof Brain; color: string; bg: string; border: string }
> = {
  fact: {
    label: 'Fact',
    icon: User,
    color: 'text-sky-400',
    bg: 'bg-sky-500/10',
    border: 'border-sky-500/20'
  },
  goal: {
    label: 'Goal',
    icon: Target,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20'
  },
  preference: {
    label: 'Preference',
    icon: Heart,
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/20'
  },
  interest: {
    label: 'Interest',
    icon: Star,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20'
  },
  event: {
    label: 'Event',
    icon: Calendar,
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10',
    border: 'border-indigo-500/20'
  },
  recommendation: {
    label: 'Recommendation',
    icon: Lightbulb,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/20'
  },
  communication_style: {
    label: 'Communication',
    icon: MessageCircleHeart,
    color: 'text-teal-400',
    bg: 'bg-teal-500/10',
    border: 'border-teal-500/20'
  },
  progress: {
    label: 'Progress',
    icon: TrendingUp,
    color: 'text-lime-400',
    bg: 'bg-lime-500/10',
    border: 'border-lime-500/20'
  }
}

export default function MemoryTimelinePage() {
  const { isRTL } = useLanguage()
  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)

  const fetchMemories = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/memory?limit=100')
      if (res.ok) {
        const json = await res.json()
        setMemories(json.memories || [])
      } else if (res.status === 401) {
        toast.error('Please sign in to view your memories')
      }
    } catch {
      toast.error('Failed to load memory timeline')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMemories()
  }, [fetchMemories])

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this memory? The AI will no longer recall this information.')) return
    setDeleting(id)
    try {
      const res = await fetch(`/api/memory?id=${id}`, { method: 'DELETE' })
      if (res.ok) {
        setMemories(prev => prev.filter(m => m.id !== id))
        toast.success('Memory removed')
      } else {
        toast.error('Failed to remove memory')
      }
    } catch {
      toast.error('Delete request failed')
    } finally {
      setDeleting(null)
    }
  }

  const handleEditSave = async (id: string) => {
    if (!editContent.trim()) return
    try {
      const res = await fetch('/api/memory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, content: editContent })
      })
      if (res.ok) {
        setMemories(prev =>
          prev.map(m => (m.id === id ? { ...m, content: editContent } : m))
        )
        toast.success('Memory updated')
        setEditingId(null)
      }
    } catch {
      toast.error('Update failed')
    }
  }

  const filteredMemories =
    filter === 'all' ? memories : memories.filter(m => m.memoryType === filter)

  const memoryTypes = ['all', ...Object.keys(MEMORY_TYPE_CONFIG)]

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-500" />
        <p className="text-muted-foreground text-sm">Loading your memory timeline...</p>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-muted/20 to-background p-6 md:p-10">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 border-b border-border/40 pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
              <Brain className="size-8 text-teal-500" />
              Memory Timeline
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              What your AI coach knows about you — built across Chat Mode sessions
            </p>
          </div>
          <Link href="/search">
            <Button
              id="go-to-chat-mode-btn"
              className="rounded-full gap-2 bg-teal-600 hover:bg-teal-700 text-white"
            >
              <MessageCircleHeart className="size-4" />
              Start Chat Mode
            </Button>
          </Link>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(MEMORY_TYPE_CONFIG).map(([type, config]) => {
            const count = memories.filter(m => m.memoryType === type).length
            return (
              <button
                key={type}
                id={`filter-memory-${type}`}
                onClick={() => setFilter(filter === type ? 'all' : type)}
                className={`rounded-2xl border p-4 text-left transition-all duration-200 ${
                  filter === type
                    ? `${config.bg} ${config.border}`
                    : 'border-border/40 bg-background/60 hover:border-border'
                }`}
              >
                <div className={`flex items-center gap-2 mb-1`}>
                  <config.icon className={`size-4 ${config.color}`} />
                  <span className="text-xs font-semibold text-muted-foreground">
                    {config.label}
                  </span>
                </div>
                <div className={`text-2xl font-bold ${config.color}`}>{count}</div>
              </button>
            )
          })}
        </div>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-2">
          {memoryTypes.map(type => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-200 font-semibold ${
                filter === type
                  ? 'bg-teal-600 border-teal-600 text-white'
                  : 'bg-muted/10 border-border/30 text-muted-foreground hover:bg-muted/30'
              }`}
            >
              {type === 'all'
                ? `All (${memories.length})`
                : MEMORY_TYPE_CONFIG[type]?.label || type}
            </button>
          ))}
        </div>

        {/* Memory Timeline */}
        {filteredMemories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border/40 bg-background/40 p-16 text-center">
            <Brain className="size-12 text-muted/40 mx-auto mb-4" />
            <h3 className="font-semibold text-foreground mb-2">
              {memories.length === 0
                ? 'No memories yet'
                : `No ${filter} memories`}
            </h3>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto">
              {memories.length === 0
                ? 'Start a Chat Mode conversation to build your AI coach\'s memory about you.'
                : 'Switch filters to see other memory types.'}
            </p>
            {memories.length === 0 && (
              <Link href="/search">
                <Button
                  className="mt-6 rounded-full gap-2 bg-teal-600 hover:bg-teal-700 text-white"
                  id="start-chat-mode-empty-btn"
                >
                  <MessageCircleHeart className="size-4" />
                  Start Chat Mode
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredMemories.map(memory => {
              const config = MEMORY_TYPE_CONFIG[memory.memoryType] || MEMORY_TYPE_CONFIG.fact
              const isEditing = editingId === memory.id

              return (
                <div
                  key={memory.id}
                  id={`memory-${memory.id}`}
                  className={`rounded-2xl border ${config.border} ${config.bg} p-4 flex flex-col gap-3 transition-all duration-200 hover:shadow-sm`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Type icon */}
                      <div className={`p-2 rounded-xl ${config.bg} border ${config.border} shrink-0 mt-0.5`}>
                        <config.icon className={`size-3.5 ${config.color}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <div className="flex flex-col gap-2">
                            <textarea
                              value={editContent}
                              onChange={e => setEditContent(e.target.value)}
                              className="w-full text-sm p-2 bg-background border border-border/40 rounded-lg focus:outline-none focus:border-teal-500 resize-none"
                              rows={3}
                              autoFocus
                            />
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleEditSave(memory.id)}
                                size="sm"
                                className="rounded-full h-7 px-3 text-xs bg-teal-600 hover:bg-teal-700 text-white gap-1"
                              >
                                <CheckCircle2 className="size-3" />
                                Save
                              </Button>
                              <Button
                                onClick={() => setEditingId(null)}
                                variant="ghost"
                                size="sm"
                                className="rounded-full h-7 px-3 text-xs"
                              >
                                <X className="size-3" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-sm text-foreground leading-relaxed">{memory.content}</p>
                        )}

                        <div className="flex items-center gap-3 mt-2">
                          <span className={`text-[10px] font-bold ${config.color}`}>
                            {config.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(memory.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </span>
                          {/* Importance stars */}
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`size-2.5 ${
                                  i < Math.round((memory.importanceScore || 5) / 2)
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-muted-foreground/30'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] text-muted-foreground capitalize">
                            via {memory.sourceType?.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          id={`edit-memory-${memory.id}`}
                          onClick={() => {
                            setEditingId(memory.id)
                            setEditContent(memory.content)
                          }}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background/50 transition-colors"
                          title="Edit memory"
                        >
                          <Edit3 className="size-3.5" />
                        </button>
                        <button
                          id={`delete-memory-${memory.id}`}
                          onClick={() => handleDelete(memory.id)}
                          disabled={deleting === memory.id}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Remove memory"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Navigation footer */}
        <div className="flex flex-wrap gap-3 pt-4 border-t border-border/30">
          <Link
            href="/ollama"
            className="text-xs text-muted-foreground hover:text-teal-500 flex items-center gap-1 transition-colors"
          >
            <Brain className="size-3" />
            Ollama Dashboard
            <ChevronRight className="size-3" />
          </Link>
          <Link
            href="/goals"
            className="text-xs text-muted-foreground hover:text-teal-500 flex items-center gap-1 transition-colors"
          >
            <Target className="size-3" />
            Therapy Goals
            <ChevronRight className="size-3" />
          </Link>
        </div>
      </div>
    </div>
  )
}
