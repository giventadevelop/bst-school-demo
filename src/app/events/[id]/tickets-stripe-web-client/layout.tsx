import type { ReactNode } from 'react';
import { redirectIfManualOnly } from '@adwiise/site-features/manual-checkout';
import { manualCheckoutAdapter } from '@/lib/site-features/manualCheckoutAdapter';

/** Manual-only events never show card checkout: send buyers to the shared manual payment page. */
export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  await redirectIfManualOnly(id, manualCheckoutAdapter.loadEvent);
  return <>{children}</>;
}
