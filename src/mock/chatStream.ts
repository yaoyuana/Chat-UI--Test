import type { ChatMessage } from '../types/chat'

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function lastUserText(messages: Array<Pick<ChatMessage, 'role' | 'content'>>) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === 'user') return messages[i]!.content
  }
  return ''
}

function chunkText(text: string) {
  const chunks: string[] = []
  let index = 0
  while (index < text.length) {
    const size = text[index] === '\n' ? 1 : 2 + Math.floor(Math.random() * 6)
    chunks.push(text.slice(index, index + size))
    index += size
  }
  return chunks
}

function replyFor(prompt: string) {
  const normalized = prompt.trim()
  if (/^\/error$/i.test(normalized)) {
    throw new Error('Mock upstream error')
  }

  if (/长文|滚动|打断|历史/.test(normalized)) {
    return [
      '好。下面这段足够长，方便你验证「向上滚动后视图冻结」：',
      '',
      '## 滚动铁律',
      '',
      '当底部哨兵仍在视口里时，流式输出会带着列表用 `cubic-bezier(0.25, 0.1, 0.25, 1)` 缓动贴底。一旦你向上拨动滚轮，自动跟随立刻注销——后续 chunk 只会把气泡向下撑开，**当前视口的 `scrollTop` 不会被改写**。',
      '',
      '1. 发送一条消息，看列表如何滑入底部。',
      '2. 生成过程中向上翻看历史，页面应纹丝不动。',
      '3. 点右下角「回到底部」，未读红点清零，跟随恢复。',
      '',
      '### 高度为什么不跳',
      '',
      '气泡外层用 Framer Motion 的弹簧去插值测量高度，而不是直接 `height: auto`。内容每增高几像素，外层以 stiffness/damping 追过去，所以撑开像弹簧而不是闪切。',
      '',
      '```ts',
      'motion.div animate={{ height }}',
      'transition={{ type: "spring", stiffness: 480, damping: 36 }}',
      '```',
      '',
      '后面再铺一段占位文字：交互设计里，滚动权必须属于用户。自动滚动只是一种「在你愿意被带着走」时的辅助，而不是权限。把这条原则写进 `useChatScroll` 之后，流式高频更新和浏览历史才能共存。',
      '',
      '再重复一次要点：冻结、缓动、弹簧高度、chunk 淡入。你可以继续滚动，或回到底部继续跟随。',
    ].join('\n')
  }

  if (/代码|react|hook|typescript|实现/.test(normalized.toLowerCase())) {
    return [
      `围绕「${normalized.slice(0, 42)}」给一个可运行的骨架：`,
      '',
      '## 结构',
      '',
      '- `useChatScroll`：哨兵、打断、rAF 节流滚动',
      '- `useChatStream`：`fetch` + `ReadableStream` + `AbortController`',
      '- `MessageItem`：弹簧高度 + 闪烁光标',
      '',
      '```tsx',
      'const reader = response.body.getReader()',
      'const decoder = new TextDecoder()',
      'while (true) {',
      '  const { done, value } = await reader.read()',
      '  if (done) break',
      '  dispatch({ type: "append", id, chunk: decoder.decode(value, { stream: true }) })',
      '}',
      '```',
      '',
      '流式期间只改最后一条 assistant 的引用；其余消息保持引用相等，`React.memo` 就不会重绘整列。',
    ].join('\n')
  }

  if (/你好|hello|hi\b|开始/.test(normalized.toLowerCase())) {
    return [
      '你好，我是 **Lumina** 的演示模型。数据全部 mock，重点是交互：',
      '',
      '- 流式输出时气泡弹簧撑开，文字带 50ms 淡入',
      '- 自动滚动使用自定义缓动，可被滚轮立刻打断',
      '- 支持复制、重试、停止、编辑用户消息',
      '',
      '试着发「写一段长文」去压滚动，或点输入框上方的示例卡片。',
    ].join('\n')
  }

  return [
    `关于 **${normalized.slice(0, 80) || '这个话题'}**，我用流式 markdown 回你一版：`,
    '',
    '## 结论',
    '',
    '先给可执行的判断，再补细节。演示通道没有真实模型，但传输层就是浏览器的 `fetch` + `ReadableStream`，停止按钮走 `AbortController`。',
    '',
    '- **跟随**：底部可见才滚动',
    '- **冻结**：向上滚动立即 `isAtBottom = false`',
    '- **恢复**：回到底部，或点击悬浮按钮',
    '',
    '### 一小段示例',
    '',
    '```bash',
    'npm run dev      # 本地预览',
    'npm run build    # GitHub Pages 构建',
    '```',
    '',
    '如果你想看更长的撑开与滚动，直接说「写一段长文」。',
  ].join('\n')
}

export function createMockChatStream(
  messages: Array<Pick<ChatMessage, 'role' | 'content'>>,
  signal: AbortSignal,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  const prompt = lastUserText(messages)

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const abort = () => {
        try {
          controller.error(new DOMException('The operation was aborted.', 'AbortError'))
        } catch {
          /* already closed */
        }
      }
      if (signal.aborted) {
        abort()
        return
      }
      signal.addEventListener('abort', abort, { once: true })

      try {
        await sleep(220)
        if (signal.aborted) return
        const text = replyFor(prompt)
        for (const chunk of chunkText(text)) {
          if (signal.aborted) return
          controller.enqueue(encoder.encode(chunk))
          await sleep(16 + Math.random() * 28)
        }
        controller.close()
      } catch (error) {
        if (signal.aborted) return
        controller.error(error instanceof Error ? error : new Error('Mock stream failed'))
      } finally {
        signal.removeEventListener('abort', abort)
      }
    },
  })
}

export async function mockChatResponse(
  messages: Array<Pick<ChatMessage, 'role' | 'content'>>,
  signal?: AbortSignal,
): Promise<Response> {
  const abortSignal = signal ?? new AbortController().signal
  if (abortSignal.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError')
  }
  return new Response(createMockChatStream(messages, abortSignal), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  })
}
