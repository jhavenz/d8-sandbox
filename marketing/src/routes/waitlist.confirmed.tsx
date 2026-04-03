import { createFileRoute } from '@tanstack/react-router'
import { Daemon8Icon } from '#/components/Daemon8Logo'

export const Route = createFileRoute('/waitlist/confirmed')({
  component: WaitlistConfirmedPage,
})

function WaitlistConfirmedPage() {
  return (
    <div className="da-waitlist">
      <div className="da-hero__glow" aria-hidden="true" />
      <div className="da-hero__glow da-hero__glow--green" aria-hidden="true" />

      <div className="da-waitlist__inner">
        <div className="da-waitlist__logo">
          <Daemon8Icon size={52} />
        </div>

        <h1 className="da-waitlist__heading">You&rsquo;re on the list.</h1>
        <p className="da-waitlist__sub">
          Daemon8 is under active development. We&rsquo;ll keep you in the loop
          as we expand to more platforms.
        </p>

        <a href="https://daemon8.ai" className="da-waitlist__back">
          daemon8.ai
        </a>
      </div>
    </div>
  )
}
