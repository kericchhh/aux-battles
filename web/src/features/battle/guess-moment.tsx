import { AnimatePresence, m, useIsPresent } from 'motion/react'

import type { Feedback } from './feedback'

function FeedbackWord({ feedback }: { feedback: Feedback }) {
  const present = useIsPresent()

  return (
    <m.p
      className="feedback"
      data-tone={feedback.tone}
      aria-hidden={!present || undefined}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
    >
      {feedback.text}
    </m.p>
  )
}

export function GuessMoment({ feedback }: { feedback: Feedback | null }) {
  return (
    <>
      <div role="status" className="live">
        <AnimatePresence initial={false}>
          {feedback && <FeedbackWord key={feedback.id} feedback={feedback} />}
        </AnimatePresence>
      </div>
      {feedback && (
        <span key={feedback.id} className="moment" data-tone={feedback.tone} aria-hidden />
      )}
    </>
  )
}
