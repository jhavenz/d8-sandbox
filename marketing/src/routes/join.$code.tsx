import { createFileRoute, redirect } from '@tanstack/react-router'
import { useEffect } from 'react'
import { storeReferralCode } from '#/lib/referral'

export const Route = createFileRoute('/join/$code')({
  // Server-side: immediately redirect to the home page.
  // The client useEffect below stores the code before navigation resolves.
  loader: async () => {
    throw redirect({ to: '/' })
  },
  component: JoinRedirect,
})

function JoinRedirect() {
  const { code } = Route.useParams()

  useEffect(() => {
    storeReferralCode(code.toUpperCase())
    window.location.replace('/')
  }, [code])

  return null
}
