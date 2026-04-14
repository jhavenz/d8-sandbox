import { createFileRoute } from '@tanstack/react-router'
import { BrandingPage } from '#/components/BrandingPage'

export const Route = createFileRoute('/branding')({
  component: BrandingPage,
})
