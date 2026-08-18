import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { chatEase } from '../lib/cubicBezier'

type ScrollReason = 'follow' | 'button' | 'send'

interface UseChatScrollOptions {
  threshold?: number
}

/**
 * Smart chat scroll:
 * - Follow only while the bottom sentinel is visible (isAtBottom).
 * - Wheel/trackpad/touch upward immediately freezes follow. Streaming
 *   may keep appending, but scrollTop is never written.
 * - Follow resumes only when the user returns to the bottom or clicks
 *   the floating button.
 * - All programmatic motion is rAF-throttled and eased with
 *   cubic-bezier(0.25, 0.1, 0.25, 1) — native smooth scrolling cannot
 *   accept a custom curve.
 */
export function useChatScroll(
  scrollerRef: RefObject<HTMLElement | null>,
  sentinelRef: RefObject<HTMLElement | null>,
  options: UseChatScrollOptions = {},
) {
  const threshold = options.threshold ?? 72
  const [isAtBottom, setIsAtBottom] = useState(true)
  const [unreadCount, setUnreadCount] = useState(0)

  const isAtBottomRef = useRef(true)
  const interruptedRef = useRef(false)
  const rafRef = useRef<number | null>(null)
  const animatingRef = useRef(false)
  const animFromRef = useRef(0)
  const animStartRef = useRef(0)
  const animDurationRef = useRef(320)
  const touchYRef = useRef<number | null>(null)
  const programmaticRef = useRef(false)

  const setPinned = useCallback((pinned: boolean) => {
    isAtBottomRef.current = pinned
    setIsAtBottom(pinned)
    if (pinned) {
      interruptedRef.current = false
      setUnreadCount(0)
    }
  }, [])

  const cancelAutoScroll = useCallback(() => {
    interruptedRef.current = true
    isAtBottomRef.current = false
    setIsAtBottom(false)
    animatingRef.current = false
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const measureAtBottom = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return false
    return el.scrollHeight - el.scrollTop - el.clientHeight <= threshold
  }, [scrollerRef, threshold])

  const tick = useCallback(
    (now: number) => {
      rafRef.current = null
      if (!isAtBottomRef.current || interruptedRef.current) {
        animatingRef.current = false
        return
      }
      const el = scrollerRef.current
      if (!el) {
        animatingRef.current = false
        return
      }

      const target = el.scrollHeight - el.clientHeight
      const duration = animDurationRef.current
      const t = Math.min(1, (now - animStartRef.current) / duration)
      const eased = chatEase(t)
      programmaticRef.current = true
      el.scrollTop = animFromRef.current + (target - animFromRef.current) * eased

      const remaining = el.scrollHeight - el.clientHeight - el.scrollTop
      if (t < 1 || remaining > 1) {
        if (t >= 1) {
          animFromRef.current = el.scrollTop
          animStartRef.current = now
          animDurationRef.current = 140
        }
        animatingRef.current = true
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      programmaticRef.current = true
      el.scrollTop = target
      animatingRef.current = false
    },
    [scrollerRef],
  )

  const scrollToBottom = useCallback(
    (reason: ScrollReason = 'follow') => {
      if (reason === 'follow' && (!isAtBottomRef.current || interruptedRef.current)) {
        return
      }

      if (reason === 'button' || reason === 'send') {
        setPinned(true)
      }

      const el = scrollerRef.current
      if (!el) return

      const duration = reason === 'button' ? 480 : reason === 'send' ? 360 : 220
      if (!animatingRef.current) {
        animFromRef.current = el.scrollTop
        animStartRef.current = performance.now()
        animDurationRef.current = duration
        animatingRef.current = true
        if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      // Already easing: keep the live target (tick reads scrollHeight each
      // frame) so streaming growth does not restart a janky animation.
    },
    [scrollerRef, setPinned, tick],
  )

  const bumpUnread = useCallback(() => {
    if (!isAtBottomRef.current) {
      setUnreadCount((count) => count + 1)
    }
  }, [])

  useEffect(() => {
    const scroller = scrollerRef.current
    const sentinel = sentinelRef.current
    if (!scroller || !sentinel) return

    const interruptIfUp = (deltaY: number) => {
      if (deltaY < 0) cancelAutoScroll()
    }

    const onWheel = (event: WheelEvent) => {
      interruptIfUp(event.deltaY)
    }

    const onTouchStart = (event: TouchEvent) => {
      touchYRef.current = event.touches[0]?.clientY ?? null
    }

    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY
      if (y == null || touchYRef.current == null) return
      const delta = touchYRef.current - y
      interruptIfUp(delta)
      touchYRef.current = y
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'Home') {
        cancelAutoScroll()
      }
    }

    const onScroll = () => {
      if (programmaticRef.current) {
        programmaticRef.current = false
        if (measureAtBottom()) setPinned(true)
        return
      }
      if (measureAtBottom()) setPinned(true)
      else cancelAutoScroll()
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setPinned(true)
      },
      { root: scroller, threshold: 0, rootMargin: '0px 0px 48px 0px' },
    )
    observer.observe(sentinel)

    scroller.addEventListener('wheel', onWheel, { passive: true })
    scroller.addEventListener('touchstart', onTouchStart, { passive: true })
    scroller.addEventListener('touchmove', onTouchMove, { passive: true })
    scroller.addEventListener('scroll', onScroll, { passive: true })
    scroller.addEventListener('keydown', onKeyDown)

    return () => {
      observer.disconnect()
      scroller.removeEventListener('wheel', onWheel)
      scroller.removeEventListener('touchstart', onTouchStart)
      scroller.removeEventListener('touchmove', onTouchMove)
      scroller.removeEventListener('scroll', onScroll)
      scroller.removeEventListener('keydown', onKeyDown)
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
    }
  }, [cancelAutoScroll, measureAtBottom, scrollerRef, sentinelRef, setPinned])

  return {
    isAtBottom,
    unreadCount,
    scrollToBottom,
    cancelAutoScroll,
    bumpUnread,
    resumeFollow: () => setPinned(true),
  }
}
