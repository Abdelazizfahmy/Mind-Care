'use client'

import { UseChatHelpers } from '@ai-sdk/react'
import {
  AlertCircle,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  Network
} from 'lucide-react'

import type { ToolPart, UIDataTypes, UIMessage, UITools } from '@/lib/types/ai'
import { cn } from '@/lib/utils'

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from './ui/collapsible'
import ProcessHeader from './process-header'

interface CrawlProgressProps {
  tool: ToolPart<'crawl'>
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  status?: UseChatHelpers<UIMessage<unknown, UIDataTypes, UITools>>['status']
  borderless?: boolean
  isFirst?: boolean
  isLast?: boolean
}

export function CrawlProgress({
  tool,
  isOpen,
  onOpenChange,
  status,
  borderless = false,
  isFirst = false,
  isLast = false
}: CrawlProgressProps) {
  const url = tool.input?.url
  const isLoading = status === 'submitted' || status === 'streaming'
  const isToolLoading =
    tool.state === 'input-streaming' ||
    tool.state === 'input-available' ||
    (tool.state === 'output-available' && tool.output?.state === 'crawling')

  const output = tool.state === 'output-available' ? tool.output : undefined
  const isCrawling = output?.state === 'crawling'
  const crawlResults = output?.state === 'complete' ? output : undefined

  let displayStatus: 'crawling' | 'success' | 'error' = 'crawling'
  let error: string | undefined
  let progress = { total: 0, completed: 0 }
  let pages: any[] = []

  if (tool.state === 'output-error') {
    displayStatus = 'error'
    error = tool.errorText || 'Crawl failed'
  } else if (!output || isCrawling) {
    displayStatus = 'crawling'
    if (output?.progress) {
      progress = output.progress
    }
  } else if (crawlResults) {
    displayStatus = 'success'
    pages = crawlResults.pages || []
    progress = crawlResults.progress || {
      total: pages.length,
      completed: pages.length
    }
  }

  const progressPercent =
    progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0

  const getDomainTitle = () => {
    if (!url) return 'Unknown'
    try {
      return new URL(url).hostname.replace('www.', '')
    } catch {
      return url
    }
  }

  const header = (
    <ProcessHeader
      isLoading={isLoading && isToolLoading}
      label={
        <div className="flex items-center gap-2 min-w-0 overflow-hidden">
          <Network className="h-4 w-4 shrink-0 text-blue-500" />
          <span className="truncate block min-w-0 max-w-full">
            Crawl: {getDomainTitle()}
          </span>
        </div>
      }
      meta={
        displayStatus === 'success' ? (
          <>
            <Check size={16} className="text-green-500" />
            <span>{pages.length} pages crawled</span>
          </>
        ) : displayStatus === 'error' ? (
          <>
            <AlertCircle size={16} className="text-destructive" />
            <span>{error}</span>
          </>
        ) : displayStatus === 'crawling' ? (
          <div className="flex items-center gap-2">
            <Loader2 size={14} className="animate-spin text-blue-500" />
            <span className="animate-pulse">
              {progress.completed}/{progress.total || '?'} pages
            </span>
          </div>
        ) : undefined
      }
    />
  )

  return (
    <div className="relative">
      {borderless && (
        <>
          {!isFirst && (
            <div className="absolute left-[19.5px] w-px bg-border h-2 top-0" />
          )}
          {!isLast && (
            <div className="absolute left-[19.5px] w-px bg-border h-2 bottom-0" />
          )}
        </>
      )}
      <Collapsible open={isOpen} onOpenChange={onOpenChange}>
        <div
          className={cn(
            'rounded-lg',
            !borderless && 'bg-card border border-border'
          )}
        >
          <CollapsibleTrigger asChild>
            <div className="flex items-center gap-2 p-3 cursor-pointer hover:bg-accent/50 transition-colors">
              <div className="flex-1 min-w-0">{header}</div>
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="px-3 pb-3 border-t border-border">
              {/* Progress bar */}
              {displayStatus === 'crawling' && progress.total > 0 && (
                <div className="mt-3">
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {progressPercent}% complete
                  </p>
                </div>
              )}

              {/* Crawled pages list */}
              {pages.length > 0 && (
                <div className="mt-3 space-y-1 max-h-64 overflow-y-auto">
                  {pages.map((page, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 p-2 rounded-md hover:bg-accent/50 transition-colors group"
                    >
                      <Globe className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate font-medium">
                          {page.title}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {page.url}
                        </p>
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {page.content?.length > 1000
                          ? `${Math.round(page.content.length / 1000)}k`
                          : `${page.content?.length || 0}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          window.open(page.url, '_blank', 'noopener,noreferrer')
                        }
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-accent rounded transition-all"
                        aria-label="Open page"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CollapsibleContent>
        </div>
      </Collapsible>
    </div>
  )
}

export default CrawlProgress
