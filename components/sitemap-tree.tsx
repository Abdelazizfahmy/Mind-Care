'use client'

import { useState } from 'react'

import { UseChatHelpers } from '@ai-sdk/react'
import {
  AlertCircle,
  Check,
  ChevronRight,
  ExternalLink,
  FolderTree,
  Link2,
  Map
} from 'lucide-react'

import type { ToolPart, UIDataTypes, UIMessage, UITools } from '@/lib/types/ai'
import { cn } from '@/lib/utils'

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from './ui/collapsible'
import ProcessHeader from './process-header'

interface SitemapTreeProps {
  tool: ToolPart<'map'>
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  status?: UseChatHelpers<UIMessage<unknown, UIDataTypes, UITools>>['status']
  borderless?: boolean
  isFirst?: boolean
  isLast?: boolean
}

export function SitemapTree({
  tool,
  isOpen,
  onOpenChange,
  status,
  borderless = false,
  isFirst = false,
  isLast = false
}: SitemapTreeProps) {
  const url = tool.input?.url
  const isLoading = status === 'submitted' || status === 'streaming'
  const isToolLoading =
    tool.state === 'input-streaming' ||
    tool.state === 'input-available' ||
    (tool.state === 'output-available' && tool.output?.state === 'mapping')

  const output = tool.state === 'output-available' ? tool.output : undefined
  const isMapping = output?.state === 'mapping'
  const mapResults = output?.state === 'complete' ? output : undefined

  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({})

  let displayStatus: 'mapping' | 'success' | 'error' = 'mapping'
  let error: string | undefined
  let categories: Record<string, string[]> = {}
  let totalLinks = 0

  if (tool.state === 'output-error') {
    displayStatus = 'error'
    error = tool.errorText || 'Map failed'
  } else if (!output || isMapping) {
    displayStatus = 'mapping'
  } else if (mapResults) {
    displayStatus = 'success'
    categories = mapResults.categories || {}
    totalLinks = mapResults.totalLinks || 0
  }

  const getDomainTitle = () => {
    if (!url) return 'Unknown'
    try {
      return new URL(url).hostname.replace('www.', '')
    } catch {
      return url
    }
  }

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => ({ ...prev, [cat]: !prev[cat] }))
  }

  const sortedCategories = Object.entries(categories).sort(
    ([, a], [, b]) => b.length - a.length
  )

  const header = (
    <ProcessHeader
      isLoading={isLoading && isToolLoading}
      label={
        <div className="flex items-center gap-2 min-w-0 overflow-hidden">
          <Map className="h-4 w-4 shrink-0 text-amber-500" />
          <span className="truncate block min-w-0 max-w-full">
            Sitemap: {getDomainTitle()}
          </span>
        </div>
      }
      meta={
        displayStatus === 'success' ? (
          <>
            <Check size={16} className="text-green-500" />
            <span>
              {totalLinks} URLs in {sortedCategories.length} sections
            </span>
          </>
        ) : displayStatus === 'error' ? (
          <>
            <AlertCircle size={16} className="text-destructive" />
            <span>{error}</span>
          </>
        ) : isToolLoading ? (
          <span className="animate-pulse">Mapping...</span>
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
              {sortedCategories.length > 0 && (
                <div className="mt-3 space-y-1 max-h-80 overflow-y-auto">
                  {sortedCategories.map(([category, links]) => (
                    <div key={category}>
                      <button
                        type="button"
                        onClick={() => toggleCategory(category)}
                        className="flex items-center gap-2 w-full p-2 rounded-md hover:bg-accent/50 transition-colors text-left"
                      >
                        <ChevronRight
                          className={cn(
                            'h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-200',
                            expandedCategories[category] && 'rotate-90'
                          )}
                        />
                        <FolderTree className="h-3.5 w-3.5 shrink-0 text-amber-500/70" />
                        <span className="text-sm font-medium flex-1">
                          /{category}
                        </span>
                        <span className="text-xs text-muted-foreground px-1.5 py-0.5 bg-muted rounded-full">
                          {links.length}
                        </span>
                      </button>
                      {expandedCategories[category] && (
                        <div className="ml-8 space-y-0.5 mt-0.5">
                          {links.slice(0, 20).map((link, i) => (
                            <a
                              key={i}
                              href={link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 p-1.5 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-accent/30 transition-colors group"
                            >
                              <Link2 className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {(() => {
                                  try {
                                    return new URL(link).pathname
                                  } catch {
                                    return link
                                  }
                                })()}
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </a>
                          ))}
                          {links.length > 20 && (
                            <p className="text-xs text-muted-foreground/60 pl-5 py-1">
                              +{links.length - 20} more URLs
                            </p>
                          )}
                        </div>
                      )}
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

export default SitemapTree
