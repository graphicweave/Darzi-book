const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3050';

interface AnnouncementData {
  announcements: { id: number; title: string; message: string; type: string; startsAt: string; expiresAt: string | null }[];
  offers: { id: number; name: string; description: string; plan: string; originalAmount: number; offerAmount: number; currency: string; startsAt: string; expiresAt: string }[];
}

let cached: AnnouncementData | null = null;

const promise: Promise<AnnouncementData> = fetch(`${API_URL}/api/public/announcements`)
  .then(r => r.ok ? r.json() : { announcements: [], offers: [] })
  .then(data => { cached = data; return data; })
  .catch(() => ({ announcements: [], offers: [] }));

export function getPublicData(): Promise<AnnouncementData> {
  if (cached) return Promise.resolve(cached);
  return promise;
}
