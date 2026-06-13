import { anthropic } from '@ai-sdk/anthropic'
import { createGateway } from '@ai-sdk/gateway'
import { google } from '@ai-sdk/google'
import { createOpenAI, openai } from '@ai-sdk/openai'
import { createProviderRegistry, LanguageModel } from 'ai'
import { createOllama } from 'ai-sdk-ollama'

// Custom fetch translator to intercept OpenAI-compatible proxy streaming and non-streaming responses,
// translating the custom /responses SSE format in real-time to standard /chat/completions format.
async function customTranslateFetch(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const urlStr =
    typeof input === 'string'
      ? input
      : input instanceof URL
      ? input.toString()
      : 'url' in input
      ? input.url
      : String(input)

  let isStreamRequest = false
  if (init?.body && typeof init.body === 'string') {
    try {
      const parsedBody = JSON.parse(init.body)
      if (parsedBody.stream === true) {
        isStreamRequest = true
      }
    } catch (e) {}
  }

  const realResponse = await fetch(input, init)
  
  if (urlStr.includes('/responses') && isStreamRequest) {
    return realResponse
  }

  if (!urlStr.includes('/chat/completions') && !urlStr.includes('/responses')) {
    return realResponse
  }

  if (!realResponse.body) {
    return realResponse
  }

  const reader = realResponse.body.getReader()
  const decoder = new TextDecoder()
  const encoder = new TextEncoder()

  let buffer = ''

  if (!isStreamRequest) {
    let accumulatedText = ''
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        let currentEvent = ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('event:')) {
            currentEvent = trimmed.slice(6).trim()
          } else if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.slice(5).trim()
            if (dataStr === '[DONE]') continue
            
            try {
              const parsedData = JSON.parse(dataStr)
              if (parsedData.delta) {
                accumulatedText += parsedData.delta
              } else if (currentEvent === 'response.output_text.delta' && parsedData.text) {
                accumulatedText += parsedData.text
              }
            } catch (err) {}
          }
        }
      }
      
      // Process remaining buffer
      if (buffer.trim()) {
        const lines = buffer.split('\n')
        let currentEvent = ''
        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('event:')) {
            currentEvent = trimmed.slice(6).trim()
          } else if (trimmed.startsWith('data:')) {
            const dataStr = trimmed.slice(5).trim()
            try {
              const parsedData = JSON.parse(dataStr)
              if (parsedData.delta) {
                accumulatedText += parsedData.delta
              }
            } catch (err) {}
          }
        }
      }
    } catch (err) {
      console.error('[CustomFetch] Error reading stream:', err)
    } finally {
      reader.releaseLock()
    }

    const standardResponseJson = {
      id: 'chatcmpl-' + Math.random().toString(36).slice(2, 11),
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: 'model',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: accumulatedText
          },
          finish_reason: 'stop'
        }
      ]
    }

    return new Response(JSON.stringify(standardResponseJson), {
      status: 200,
      headers: {
        'Content-Type': 'application/json'
      }
    })
  } else {
    const stream = new ReadableStream({
      async start(controller) {
        let currentEvent = ''
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              const trimmed = line.trim()
              if (trimmed.startsWith('event:')) {
                currentEvent = trimmed.slice(6).trim()
              } else if (trimmed.startsWith('data:')) {
                const dataStr = trimmed.slice(5).trim()
                if (dataStr === '[DONE]') {
                  controller.enqueue(encoder.encode('data: [DONE]\n\n'))
                  continue
                }

                try {
                  const parsedData = JSON.parse(dataStr)
                  const deltaText = parsedData.delta || (currentEvent === 'response.output_text.delta' ? parsedData.text : '')
                  if (deltaText) {
                    const sseChunk = {
                      id: 'chatcmpl-' + Math.random().toString(36).slice(2, 11),
                      object: 'chat.completion.chunk',
                      created: Math.floor(Date.now() / 1000),
                      model: 'model',
                      choices: [
                        {
                          index: 0,
                          delta: {
                            content: deltaText
                          },
                          finish_reason: null
                        }
                      ]
                    }
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(sseChunk)}\n\n`))
                  }
                } catch (err) {}
              }
            }
          }
          controller.close()
        } catch (err) {
          controller.error(err)
        } finally {
          reader.releaseLock()
        }
      }
    })

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      }
    })
  }
}

// Build providers object conditionally
const providers: Record<string, any> = {
  openai,
  anthropic,
  google,
  'openai-compatible': createOpenAI({
    apiKey: process.env.OPENAI_COMPATIBLE_API_KEY,
    baseURL: process.env.OPENAI_COMPATIBLE_API_BASE_URL,
    fetch: customTranslateFetch
  }),
  gateway: createGateway({
    apiKey: process.env.AI_GATEWAY_API_KEY
  })
}

// Only add Ollama if OLLAMA_BASE_URL is configured
const ollamaProvider = process.env.OLLAMA_BASE_URL
  ? createOllama({ baseURL: process.env.OLLAMA_BASE_URL })
  : null

if (ollamaProvider) {
  providers.ollama = ollamaProvider
}

export const registry = createProviderRegistry(providers)

export function getModel(model: string): LanguageModel {
  // For Ollama models, bypass the registry to pass model-level settings
  // that ai-sdk-ollama requires (think, supportedUrls override).
  if (model.startsWith('ollama:') && ollamaProvider) {
    const modelId = model.slice('ollama:'.length)
    
    // Enable reasoning/thinking extraction only for models that natively support it (e.g. DeepSeek R1)
    const isThinkingModel =
      modelId.toLowerCase().includes('r1') ||
      modelId.toLowerCase().includes('think') ||
      modelId.toLowerCase().includes('reasoning')

    const lm = ollamaProvider(modelId, isThinkingModel ? { think: true } : {})

    // Ollama's Chat API only accepts base64 in the images field, not URLs.
    // Override supportedUrls to force AI SDK to download images and convert
    // them to base64 before sending to the model.
    Object.defineProperty(lm, 'supportedUrls', {
      value: {},
      configurable: true
    })

    return lm
  }

  return registry.languageModel(
    model as Parameters<typeof registry.languageModel>[0]
  )
}

export function isProviderEnabled(providerId: string): boolean {
  switch (providerId) {
    case 'openai':
      return !!process.env.OPENAI_API_KEY
    case 'anthropic':
      return !!process.env.ANTHROPIC_API_KEY
    case 'google':
      return !!process.env.GOOGLE_GENERATIVE_AI_API_KEY
    case 'openai-compatible':
      return (
        !!process.env.OPENAI_COMPATIBLE_API_KEY &&
        !!process.env.OPENAI_COMPATIBLE_API_BASE_URL
      )
    case 'gateway':
      return !!process.env.AI_GATEWAY_API_KEY
    case 'ollama':
      return !!process.env.OLLAMA_BASE_URL
    default:
      return false
  }
}
