'use server';

import type { SfManualPaymentRequestInput } from '@adwiise/site-features/manual-checkout';
import { fetchWithJwtRetry } from '@/lib/proxyHandler';
import { getApiBaseUrl, getTenantId } from '@/lib/env';
import { sendManualPaymentConfirmationEmailServer } from '@/app/events/[id]/manual-checkout/success/ApiServerActions';

/**
 * Server actions the shared manual checkout (@adwiise/site-features) calls from the browser.
 * The tenant always comes from this site's env, never from the browser.
 */
function apiBase(): string {
  const base = getApiBaseUrl();
  if (!base) throw new Error('API base URL is not configured');
  return base;
}

async function backendMessage(res: Response): Promise<string> {
  try {
    const text = await res.text();
    const data = text ? JSON.parse(text) : {};
    // The readable reason is in detail/title; message is a key such as "error.insufficientInventory".
    const message = typeof data?.message === 'string' ? data.message : '';
    if (message && !message.startsWith('error.')) return message;
    return typeof data?.detail === 'string' ? data.detail : typeof data?.title === 'string' ? data.title : '';
  } catch {
    return '';
  }
}

export async function createManualPaymentRequestAction(
  payload: SfManualPaymentRequestInput
): Promise<{ id: number | null; error?: string }> {
  // Return the reason instead of throwing: a thrown server action reaches the browser in
  // production as a generic framework error, so the buyer would never see why it failed.
  try {
    // The backend reads paymentMethodType (not manualPaymentMethodType).
    const { manualPaymentMethodType, ...rest } = payload;
    const body = { ...rest, paymentMethodType: manualPaymentMethodType, tenantId: getTenantId() };
    const res = await fetchWithJwtRetry(`${apiBase()}/api/manual-payments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
    if (!res.ok) {
      const message = await backendMessage(res);
      console.error('[manual-checkout] Backend rejected the payment request:', res.status, message);
      return { id: null, error: message || 'We could not submit your payment request. Please try again, or contact the organizer if it keeps failing.' };
    }
    const created = await res.json();
    return { id: created?.id ?? null };
  } catch (err) {
    console.error('[manual-checkout] Could not create the payment request:', err);
    return { id: null, error: 'We could not submit your payment request. Please try again, or contact the organizer if it keeps failing.' };
  }
}

export async function fetchManualPaymentMethodsAction(): Promise<Array<{ providerName: string; enabled: boolean }>> {
  const res = await fetchWithJwtRetry(`${apiBase()}/api/manual-payment-methods`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Failed to fetch manual payment methods: ${res.status}`);
  const data = await res.json();
  return (Array.isArray(data) ? data : []).map(({ providerName, enabled }: { providerName: string; enabled: boolean }) => ({ providerName, enabled }));
}

export async function sendManualPaymentConfirmationEmailAction(requestId: number): Promise<{ success: boolean; error?: string }> {
  return sendManualPaymentConfirmationEmailServer(requestId);
}
