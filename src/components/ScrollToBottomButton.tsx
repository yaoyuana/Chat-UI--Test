import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

interface ScrollToBottomButtonProps {
  visible: boolean
  unreadCount: number
  onClick: () => void
}

export function ScrollToBottomButton({ visible, unreadCount, onClick }: ScrollToBottomButtonProps) {
  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          type="button"
          onClick={onClick}
          initial={{ opacity: 0, y: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.92 }}
          transition={{ duration: 0.22, ease: [0.25, 0.1, 0.25, 1] }}
          className="absolute bottom-28 right-6 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1c1e24] text-zinc-100 shadow-lg hover:border-accent/50"
          aria-label="回到底部"
          title="回到底部"
        >
          <ChevronDown className="h-5 w-5" />
          {unreadCount > 0 ? (
            <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-red-500 px-1 text-center text-[10px] font-semibold leading-4 text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </motion.button>
      ) : null}
    </AnimatePresence>
  )
}
