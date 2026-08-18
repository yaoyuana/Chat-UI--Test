import { memo, useMemo } from 'react'

interface MarkdownContentProps {
  text: string
  trailing?: string
  caret?: boolean
}

function renderInline(text: string, keyPrefix: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).filter(Boolean)
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <strong key={key} className="font-semibold text-zinc-50">
          {token.slice(2, -2)}
        </strong>
      )
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code key={key} className="rounded bg-white/10 px-1 py-0.5 font-mono text-[0.85em] text-orange-100">
          {token.slice(1, -1)}
        </code>
      )
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return (
        <em key={key} className="italic text-zinc-200">
          {token.slice(1, -1)}
        </em>
      )
    }
    return <span key={key}>{token}</span>
  })
}

interface Block {
  type: 'p' | 'h' | 'ul' | 'ol' | 'code'
  level?: number
  lang?: string
  items?: string[]
  text?: string
}

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = []
  const parts = text.split(/```/)
  parts.forEach((part, index) => {
    if (index % 2 === 1) {
      const newline = part.indexOf('\n')
      const lang = newline === -1 ? '' : part.slice(0, newline).trim()
      const code = newline === -1 ? part : part.slice(newline + 1).replace(/\n$/, '')
      blocks.push({ type: 'code', lang, text: code })
      return
    }

    const lines = part.split('\n')
    let paragraph: string[] = []
    let list: { ordered: boolean; items: string[] } | null = null

    const flushParagraph = () => {
      if (!paragraph.length) return
      blocks.push({ type: 'p', text: paragraph.join(' ') })
      paragraph = []
    }
    const flushList = () => {
      if (!list) return
      blocks.push({ type: list.ordered ? 'ol' : 'ul', items: list.items })
      list = null
    }

    for (const line of lines) {
      const heading = /^(#{1,3})\s+(.*)$/.exec(line)
      const ul = /^\s*[-*+]\s+(.*)$/.exec(line)
      const ol = /^\s*\d+\.\s+(.*)$/.exec(line)
      if (heading) {
        flushParagraph()
        flushList()
        blocks.push({ type: 'h', level: heading[1].length, text: heading[2] })
      } else if (ul) {
        flushParagraph()
        if (!list || list.ordered) {
          flushList()
          list = { ordered: false, items: [] }
        }
        list.items.push(ul[1])
      } else if (ol) {
        flushParagraph()
        if (!list || !list.ordered) {
          flushList()
          list = { ordered: true, items: [] }
        }
        list.items.push(ol[1])
      } else if (!line.trim()) {
        flushParagraph()
        flushList()
      } else {
        flushList()
        paragraph.push(line.trim())
      }
    }
    flushParagraph()
    flushList()
  })
  return blocks
}

export const MarkdownContent = memo(function MarkdownContent({ text, trailing, caret }: MarkdownContentProps) {
  const blocks = useMemo(() => parseBlocks(text), [text])

  return (
    <div className="md space-y-3 text-[15px] leading-7 text-zinc-200">
      {blocks.map((block, index) => {
        if (block.type === 'code') {
          return (
            <pre
              key={index}
              className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0c10] p-4 text-[13px] leading-6 text-zinc-100"
            >
              {block.lang ? (
                <div className="mb-2 text-[10px] uppercase tracking-[0.16em] text-zinc-500">{block.lang}</div>
              ) : null}
              <code className="font-mono">{block.text}</code>
            </pre>
          )
        }
        if (block.type === 'h') {
          const Tag = (block.level === 1 ? 'h1' : block.level === 2 ? 'h2' : 'h3') as 'h1' | 'h2' | 'h3'
          const size = block.level === 1 ? 'text-xl' : block.level === 2 ? 'text-lg' : 'text-base'
          return (
            <Tag key={index} className={`${size} font-semibold tracking-tight text-zinc-50`}>
              {renderInline(block.text ?? '', `h${index}`)}
            </Tag>
          )
        }
        if (block.type === 'ul' || block.type === 'ol') {
          const Tag = block.type
          return (
            <Tag key={index} className={`ml-5 space-y-1 ${block.type === 'ul' ? 'list-disc' : 'list-decimal'}`}>
              {(block.items ?? []).map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item, `l${index}-${itemIndex}`)}</li>
              ))}
            </Tag>
          )
        }
        return (
          <p key={index} className="whitespace-pre-wrap">
            {renderInline(block.text ?? '', `p${index}`)}
          </p>
        )
      })}
      {trailing || caret ? (
        <span className="whitespace-pre-wrap text-zinc-100">
          {trailing ? <span className="chunk-in">{trailing}</span> : null}
          {caret ? <span className="streaming-caret" aria-hidden /> : null}
        </span>
      ) : caret ? (
        <span className="streaming-caret" aria-hidden />
      ) : null}
    </div>
  )
})
