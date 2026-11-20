import { useApiLoading } from './useDB';

export interface SubscriptionStatus {
  trial: {
    endsAt: string;
    daysLeft: number;
    expired: boolean;
  };
  subscription: {
    plan: 'MONTHLY' | 'YEARLY' | 'STUDIO_MONTHLY' | 'STUDIO_YEARLY';
    status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
    expiresAt: string;
  } | null;
  lastExpiredPlan: {
    plan: 'MONTHLY' | 'YEARLY' | 'STUDIO_MONTHLY' | 'STUDIO_YEARLY';
    expiresAt: string;
  } | null;
  hasAccess: boolean;
  businessType?: string;
  plans?: Record<string, { amount: number; display: string; name: string; features: string[] }>;
  razorpayKeyId?: string | null;
}

export function useSubscriptionStatus() {
  return useApiLoading<SubscriptionStatus>('/subscription/status');
}
