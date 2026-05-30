import { ErrorPageClient } from '@/components/error-page-client'

export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ error: string }>
}) {
  const params = await searchParams

  return <ErrorPageClient errorMessage={params?.error ?? null} />
}
