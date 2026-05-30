'use client'

import { UseChatHelpers } from '@ai-sdk/react'
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  FileText
} from 'lucide-react'

import type { ToolPart, UIDataTypes, UIMessage, UITools } from '@/lib/types/ai'
import { cn } from '@/lib/utils'

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from './ui/collapsible'
import ProcessHeader from './process-header'

interface ScrapeSectionProps {
  tool: ToolPart<'scrape'>
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  status?: UseChatHelpers<UIMessage<unknown, UIDataTypes, UITools>>['status']
  borderless?: boolean
  isFirst?: boolean
  isLast?: boolean
}

export function ScrapeSection({
  tool,
  isOpen,
  onOpenChange,
  status,
  borderless = false,
  isFirst = false,
  isLast = false
}: ScrapeSectionProps) {
  const url = tool.input?.url
  const isLoading = status === 'submitted' || status === 'streaming'
  const isToolLoading =
    tool.state === 'input-streaming' ||
    tool.state === 'input-available' ||
    (tool.state === 'output-available' && tool.output?.state === 'scraping')

  const output = tool.state === 'output-available' ? tool.output : undefined
  const isScraping = output?.state === 'scraping'
  const scrapeResults = output?.state === 'complete' ? output : undefined

  let displayStatus: 'scraping' | 'success' | 'error' = 'scraping'
  let error: string | undefined
  let title: string | undefined
  let contentLength: number | undefined
  let contentPreview: string | undefined

  if (tool.state === 'output-error') {
    displayStatus = 'error'
    error = tool.errorText || 'Failed to scrape content'
  } else if (!output || isScraping) {
    displayStatus = 'scraping'
  } else if (scrapeResults) {
    const results = scrapeResults.results
    if (results?.[0]) {
      displayStatus = 'success'
      title = results[0].title
      contentLength = results[0].content?.length
      contentPreview = results[0].content?.substring(0, 500)
    } else {
      displayStatus = 'error'
      error = 'No content scraped'
    }
  }

  const getPageTitle = () => {
    if (title) return title
    if (!url) return 'Unknown URL'
    try {
      return new URL(url).hostname.replace('www.', '')
    } catch {
      return url
    }
  }

  const handleCopy = () => {
    if (scrapeResults?.results?.[0]?.content) {
      navigator.clipboard.writeText(scrapeResults.results[0].content)
    }
  }

  const header = (
    <ProcessHeader
      isLoading={isLoading && isToolLoading}
      label={
        <div className="flex items-center gap-2 min-w-0 overflow-hidden">
          <FileText className="h-4 w-4 shrink-0 text-emerald-500" />
          <span className="truncate block min-w-0 max-w-full">
            Scrape: {getPageTitle()}
          </span>
        </div>
      }
      meta={
        displayStatus === 'success' && contentLength ? (
          <>
            <Check size={16} className="text-green-500" />
            <span>
              {contentLength > 1000
                ? `${Math.round(contentLength / 1000)}k chars`
                : `${contentLength} chars`}
            </span>
          </>
        ) : displayStatus === 'error' ? (
          <>
            <AlertCircle size={16} className="text-destructive" />
            <span>{error}</span>
          </>
        ) : isToolLoading ? (
          <span className="animate-pulse">Scraping...</span>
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
              {displayStatus === 'success' && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation()
                      handleCopy()
                    }}
                    className="p-1 hover:bg-accent rounded transition-colors"
                    aria-label="Copy content"
                  >
                    <Copy className="h-4 w-4 text-muted-foreground" />
                  </button>
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation()
                      if (url) window.open(url, '_blank', 'noopener,noreferrer')
                    }}
                    className="p-1 hover:bg-accent rounded transition-colors"
                    aria-label="Open in new tab"
                  >
                    <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>
              )}
            </div>
          </CollapsibleTrigger>
          <CollapsibleContent>
            {contentPreview && (
              <div className="px-3 pb-3 border-t border-border">
                <div className="mt-3 p-3 bg-muted/50 rounded-md max-h-64 overflow-y-auto">
                  <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
                    {contentPreview}
                    {contentLength && contentLength > 500 && (
                      <span className="text-muted-foreground/50">
                        ...
                      </span>
                    )}
                  </pre>
                </div>
              </div>
            )}
          </CollapsibleContent>
        </div>
      </Collapsible>
    </div>
  )
}

export default ScrapeSection
