import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'

interface AnimatedBubbleProps {
  children: ReactNode
  className?: string
  active?: boolean
}

/**
 * Measure the inner content and spring-animate the outer height.
 * Avoids the jump of transitioning `height: auto`. After streaming
 * settles, height is released back to auto so resize still works.
 */
export function AnimatedBubble({ children, className, active = false }: AnimatedBubbleProps) {
  const innerRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | 'auto'>('auto')
  const [animate, setAnimate] = useState(false)
  const first = useRef(true)

  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el) return

    const update = () => {
      const next = el.getBoundingClientRect().height
      if (first.current) {
        first.current = false
        setHeight(next)
        setAnimate(true)
        return
      }
      setHeight(next)
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (active) return
    const timer = window.setTimeout(() => setHeight('auto'), 420)
    return () => window.clearTimeout(timer)
  }, [active])

  return (
    <motion.div
      className={className}
      initial={false}
      animate={{ height }}
      transition={
        animate
          ? { type: 'spring', stiffness: 480, damping: 36, mass: 0.55 }
          : { duration: 0 }
      }
      style={{ overflow: 'hidden', willChange: active ? 'height' : undefined }}
    >
      <div ref={innerRef}>{children}</div>
    </motion.div>
  )
}
