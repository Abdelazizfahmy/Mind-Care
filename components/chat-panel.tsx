'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import Textarea from 'react-textarea-autosize'
import { useRouter } from 'next/navigation'

import { UseChatHelpers } from '@ai-sdk/react'
import { ArrowUp, ChevronDown, Download, MessageCirclePlus, Square } from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'
import { SHORTCUT_EVENTS } from '@/lib/keyboard-shortcuts'
import { UploadedFile } from '@/lib/types'
import type { UIDataTypes, UIMessage, UITools } from '@/lib/types/ai'
import type { ModelSelectorData } from '@/lib/types/model-selector'
import { cn } from '@/lib/utils'

import { useArtifact } from './artifact/artifact-context'
import { Button } from './ui/button'
import { IconBlinkingLogo } from './ui/icons'
import { ActionButtons } from './action-buttons'
import { FileUploadButton } from './file-upload-button'
import { MessageNavigationDots } from './message-navigation-dots'
import { ModelSelectorClient } from './model-selector-client'
import { PromptTemplateChips } from './prompt-template-chips'
import { SearchModeSelector } from './search-mode-selector'
import { UploadedFileList } from './uploaded-file-list'

// Constants for timing delays
const INPUT_UPDATE_DELAY_MS = 10 // Delay to ensure input value is updated before form submission

interface ChatPanelProps {
  chatId: string
  input: string
  handleInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void
  status: UseChatHelpers<UIMessage<unknown, UIDataTypes, UITools>>['status']
  messages: UIMessage[]
  setMessages: (messages: UIMessage[]) => void
  query?: string
  stop: () => void
  append: (message: any) => void
  /** Whether to show the scroll to bottom button */
  showScrollToBottomButton: boolean
  /** Reference to the scroll container */
  scrollContainerRef: React.RefObject<HTMLDivElement>
  uploadedFiles: UploadedFile[]
  setUploadedFiles: React.Dispatch<React.SetStateAction<UploadedFile[]>>
  /** Callback to reset chatId when starting a new chat */
  onNewChat?: () => void
  /** Whether the current session is guest */
  isGuest?: boolean
  /** Whether the deployment is cloud mode */
  isCloudDeployment?: boolean
  modelSelectorData?: ModelSelectorData
  /** Chat sections for message navigation dots */
  sections?: { id: string; userMessage: UIMessage }[]
}

export function ChatPanel({
  chatId,
  input,
  handleInputChange,
  handleSubmit,
  status,
  messages,
  setMessages,
  query,
  stop,
  append,
  showScrollToBottomButton,
  uploadedFiles,
  setUploadedFiles,
  scrollContainerRef,
  onNewChat,
  isGuest = false,
  isCloudDeployment = false,
  modelSelectorData,
  sections = []
}: ChatPanelProps) {
  const { t, isRTL, language } = useLanguage()
  const router = useRouter()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const isFirstRender = useRef(true)
  const [isComposing, setIsComposing] = useState(false) // Composition state
  const [enterDisabled, setEnterDisabled] = useState(false) // Disable Enter after composition ends
  const [isInputFocused, setIsInputFocused] = useState(false) // Track input focus
  const { close: closeArtifact } = useArtifact()
  const isLoading = status === 'submitted' || status === 'streaming'
  const hasAvailableModels =
    isCloudDeployment || modelSelectorData?.hasAvailableModels !== false

  const handleCompositionStart = () => setIsComposing(true)

  const handleCompositionEnd = () => {
    setIsComposing(false)
    setEnterDisabled(true)
    setTimeout(() => {
      setEnterDisabled(false)
    }, 300)
  }

  const handleNewChat = useCallback(() => {
    setMessages([])
    closeArtifact()
    // Reset focus state when clearing chat
    setIsInputFocused(false)
    inputRef.current?.blur()
    // Reset chatId in parent component
    onNewChat?.()
    router.push('/')
  }, [setMessages, closeArtifact, onNewChat, router])

  // Listen for keyboard shortcut events
  // Uses defaultPrevented to prevent duplicate handling
  // when multiple ChatPanel instances are mounted (Next.js component caching)
  const handleNewChatRef = useRef(handleNewChat)
  useEffect(() => {
    handleNewChatRef.current = handleNewChat
  }, [handleNewChat])

  useEffect(() => {
    const handleNewChatShortcut = (e: Event) => {
      if (e.defaultPrevented) return
      e.preventDefault()
      handleNewChatRef.current()
    }

    window.addEventListener(SHORTCUT_EVENTS.newChat, handleNewChatShortcut)
    return () => {
      window.removeEventListener(SHORTCUT_EVENTS.newChat, handleNewChatShortcut)
    }
  }, [])

  const isToolInvocationInProgress = () => {
    if (!messages.length) return false

    const lastMessage = messages[messages.length - 1]
    if (lastMessage.role !== 'assistant' || !lastMessage.parts) return false

    const parts = lastMessage.parts
    const lastPart = parts[parts.length - 1]

    return (
      (lastPart?.type === 'tool-search' ||
        lastPart?.type === 'tool-fetch' ||
        lastPart?.type === 'tool-scrape' ||
        lastPart?.type === 'tool-crawl' ||
        lastPart?.type === 'tool-map' ||
        lastPart?.type === 'tool-askQuestion') &&
      ((lastPart as any)?.state === 'input-streaming' ||
        (lastPart as any)?.state === 'input-available')
    )
  }

  // if query is not empty, submit the query
  useEffect(() => {
    if (isFirstRender.current && query && query.trim().length > 0) {
      append({
        role: 'user',
        content: query
      })
      isFirstRender.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const handleFileRemove = useCallback(
    (index: number) => {
      setUploadedFiles(prev => prev.filter((_, i) => i !== index))
    },
    [setUploadedFiles]
  )
  // Scroll to the bottom of the container
  const handleScrollToBottom = () => {
    const scrollContainer = scrollContainerRef.current
    if (scrollContainer) {
      scrollContainer.scrollTo({
        top: scrollContainer.scrollHeight,
        behavior: 'smooth'
      })
    }
  }

  return (
    <div
      className={cn(
        'w-full bg-background group/form-container shrink-0',
        messages.length > 0 ? 'sticky bottom-0 px-3 pb-3 md:px-4 md:pb-4' : 'px-4 md:px-6'
      )}
    >
      {messages.length === 0 && (
        <div className="mb-6 md:mb-10 flex flex-col items-center gap-2 md:gap-4">
          <IconBlinkingLogo className="size-12" />
          <h1 className="text-xl md:text-2xl font-medium text-foreground text-center">
            {t('researchPrompt')}
          </h1>
        </div>
      )}
      {uploadedFiles.length > 0 && (
        <UploadedFileList files={uploadedFiles} onRemove={handleFileRemove} />
      )}
      <form
        onSubmit={e => {
          if (!hasAvailableModels) {
            e.preventDefault()
            toast.error(t('noEnabledModel'))
            return
          }
          handleSubmit(e)
          // Reset focus state after submission
          setIsInputFocused(false)
          inputRef.current?.blur()
        }}
        className={cn('max-w-full md:max-w-3xl w-full mx-auto relative')}
      >
        {/* Scroll to bottom button */}
        {messages.length > 0 && (
          <div
            className={cn(
              'transition-opacity duration-200',
              showScrollToBottomButton
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            )}
          >
            <Button
              type="button"
              variant="outline"
              size="icon"
              className={cn(
                'absolute -top-12 md:-top-14 z-20 size-9 md:size-10 rounded-full shadow-lg hover:shadow-xl transition-all',
                'bg-background/95 backdrop-blur-sm border-2',
                isRTL ? 'left-1/2 -translate-x-1/2' : 'left-1/2 -translate-x-1/2'
              )}
              onClick={handleScrollToBottom}
              title={t('scrollToBottom') || 'Scroll to bottom'}
            >
              <ChevronDown className="size-4 md:size-5" />
            </Button>
          </div>
        )}
        {/* Message navigation dots */}
        {sections.length > 0 && (
          <div
            className={cn(
              'transition-opacity duration-200',
              !showScrollToBottomButton && status === 'ready'
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            )}
          >
            <MessageNavigationDots sections={sections} />
          </div>
        )}

        <div
          className={cn(
            'relative flex flex-col w-full bg-muted rounded-3xl border border-input transition-all duration-200',
            isInputFocused &&
              'ring-2 ring-ring/30 ring-offset-2 ring-offset-background border-ring/50'
          )}
        >
          <Textarea
            ref={inputRef}
            name="input"
            rows={2}
            maxRows={5}
            tabIndex={0}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
            placeholder={messages.length > 0 ? t('replyPlaceholder') : t('askAnythingPlaceholder')}
            spellCheck={false}
            value={input}
            disabled={isLoading || isToolInvocationInProgress()}
            className={cn(
              "resize-none w-full min-h-[52px] bg-transparent border-0 px-3 pt-3 pb-2 md:px-4 md:pt-4 md:pb-2 text-sm md:text-base placeholder:text-muted-foreground focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
              isRTL ? "text-right" : "text-left"
            )}
            onChange={handleInputChange}
            onKeyDown={e => {
              if (
                e.key === 'Enter' &&
                !e.shiftKey &&
                !isComposing &&
                !enterDisabled
              ) {
                if (input.trim().length === 0 && uploadedFiles.filter(f => f.status === 'uploaded').length === 0) {
                  e.preventDefault()
                  return
                }
                e.preventDefault()
                const textarea = e.target as HTMLTextAreaElement
                textarea.form?.requestSubmit()
                // Reset focus state after Enter key submission
                setIsInputFocused(false)
                textarea.blur()
              }
            }}
          />

          {/* Bottom menu area */}
          <div className={cn("flex items-center justify-between px-2 py-2 md:px-3 md:py-2.5 gap-2 md:gap-3", isRTL && "flex-row-reverse")}>
            <div className={cn("flex items-center gap-1.5 md:gap-2", isRTL && "flex-row-reverse")}>
              {!isGuest && (
                <FileUploadButton
                  onFileSelect={async files => {
                    const newFiles: UploadedFile[] = files.map(file => ({
                      file,
                      status: 'uploading'
                    }))
                    setUploadedFiles(prev => [...prev, ...newFiles])
                    await Promise.all(
                      newFiles.map(async uf => {
                        const formData = new FormData()
                        formData.append('file', uf.file)
                        formData.append('chatId', chatId)
                        try {
                           const res = await fetch('/api/upload', {
                             method: 'POST',
                             body: formData
                           })

                           if (!res.ok) {
                             throw new Error('Upload failed')
                           }

                           const { file: uploaded } = await res.json()
                           setUploadedFiles(prev =>
                             prev.map(f =>
                               f.file === uf.file
                                 ? {
                                     ...f,
                                     status: 'uploaded',
                                     url: uploaded.url,
                                     name: uploaded.filename,
                                     key: uploaded.key
                                   }
                                 : f
                             )
                           )
                        } catch (e) {
                          toast.error(language === 'ar' ? `فشل تحميل الملف ${uf.file.name}` : `Failed to upload ${uf.file.name}`)
                          setUploadedFiles(prev =>
                            prev.map(f =>
                              f.file === uf.file ? { ...f, status: 'error' } : f
                            )
                          )
                        }
                      })
                    )
                  }}
                />
              )}
              <SearchModeSelector />
            </div>
            <div className={cn("flex items-center gap-1.5 md:gap-2", isRTL && "flex-row-reverse")}>
              {!isCloudDeployment && modelSelectorData && (
                <ModelSelectorClient data={modelSelectorData} />
              )}
              {messages.length > 0 && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleNewChat}
                  className="shrink-0 size-9 md:size-10 rounded-full group hover:bg-accent"
                  type="button"
                  disabled={isLoading}
                >
                  <MessageCirclePlus className="size-4 md:size-[18px] group-hover:rotate-12 transition-all" />
                </Button>
              )}
              <Button
                type={isLoading ? 'button' : 'submit'}
                size={'icon'}
                className={cn(
                  'size-9 md:size-10 rounded-full shrink-0 shadow-sm',
                  isLoading && 'animate-pulse'
                )}
                disabled={
                  (input.length === 0 && uploadedFiles.filter(f => f.status === 'uploaded').length === 0 && !isLoading) || !hasAvailableModels
                }
                onClick={isLoading ? stop : undefined}
                title={
                  hasAvailableModels
                    ? undefined
                    : t('noEnabledModel')
                }
              >
                {isLoading ? (
                  <Square className="size-4 md:size-[18px]" />
                ) : (
                  <ArrowUp className="size-4 md:size-[18px]" />
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Action buttons for prompt suggestions */}
        {messages.length === 0 && (
          <>
            <ActionButtons
              onSelectPrompt={message => {
                // Set the input value and submit
                handleInputChange({
                  target: { value: message }
                } as React.ChangeEvent<HTMLTextAreaElement>)
                // Submit the form after a small delay to ensure the input is updated
                setTimeout(() => {
                  inputRef.current?.form?.requestSubmit()
                  // Reset focus state after action button submission
                  setIsInputFocused(false)
                  inputRef.current?.blur()
                }, INPUT_UPDATE_DELAY_MS)
              }}
              onCategoryClick={category => {
                // Set the category in the input
                handleInputChange({
                  target: { value: category }
                } as React.ChangeEvent<HTMLTextAreaElement>)
                // Focus the input
                inputRef.current?.focus()
              }}
              inputRef={inputRef}
              className="mt-2"
            />
            <div className="mt-3">
              <PromptTemplateChips
                onSelectPrompt={prompt => {
                  handleInputChange({
                    target: { value: prompt }
                  } as React.ChangeEvent<HTMLTextAreaElement>)
                  setTimeout(() => {
                    inputRef.current?.form?.requestSubmit()
                    setIsInputFocused(false)
                    inputRef.current?.blur()
                  }, INPUT_UPDATE_DELAY_MS)
                }}
              />
            </div>
          </>
        )}
        {/* Export button when chat has messages */}
        {messages.length > 0 && status === 'ready' && (
          <div className="flex justify-center mt-3 md:mt-4">
            <button
              type="button"
              className={cn(
                "flex items-center gap-2 px-4 py-2 text-xs md:text-sm",
                "text-muted-foreground hover:text-foreground",
                "bg-muted/50 hover:bg-accent border border-border/50 hover:border-border",
                "rounded-full transition-all duration-200",
                "shadow-sm hover:shadow-md",
                "active:scale-95"
              )}
              onClick={async () => {
                try {
                  const response = await fetch('/api/export', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ chatId, format: 'markdown' })
                  })
                  if (!response.ok) throw new Error('Export failed')
                  const blob = await response.blob()
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = response.headers.get('Content-Disposition')?.split('filename="')[1]?.replace('"', '') || `research_${Date.now()}.md`
                  document.body.appendChild(a)
                  a.click()
                  document.body.removeChild(a)
                  URL.revokeObjectURL(url)
                  toast.success(language === 'ar' ? 'تم تصدير البحث بنجاح' : 'Research exported successfully')
                } catch {
                  toast.error(language === 'ar' ? 'فشل تصدير البحث' : 'Failed to export research')
                }
              }}
            >
              <Download className="h-3.5 w-3.5 md:h-4 md:w-4" />
              <span className="font-medium">{t('exportResearch')}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
