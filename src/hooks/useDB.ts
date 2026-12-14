import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';
import { api } from '../api/client';
import type { Customer, FamilyMember, Measurement, Order, OrderStatus, VoiceNote, VoiceNoteEntity } from '../types';

export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

// Global version counter for cache invalidation
let dataVersion = 0;
const listeners = new Set<() => void>();

function notify() {
  dataVersion++;
  listeners.forEach(fn => fn());
}

export const invalidateAll = notify;

function useDataVersion() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => dataVersion,
  );
}

function useApiQuery<T>(path: string | null, deps: unknown[] = []): T | undefined {
  const version = useDataVersion();
  const [data, setData] = useState<T | undefined>(undefined);
  const pathRef = useRef(path);

  useEffect(() => {
    const pathChanged = path !== pathRef.current;
    pathRef.current = path;
    if (!path) { setData(undefined); return; }
    if (pathChanged) setData(undefined);
    let cancelled = false;
    api.get(`/api/tailor${path}`).then(d => { if (!cancelled) setData(d); }).catch(() => {});
    return () => { cancelled = true; };
  }, [path, version, ...deps]);

  return data;
}

export function useApiLoading<T>(path: string | null, deps: unknown[] = []): { data: T | undefined; loading: boolean } {
  const version = useDataVersion();
  const [data, setData] = useState<T | undefined>(undefined);
  const [loading, setLoading] = useState(!!path);
  const pathRef = useRef(path);

  useEffect(() => {
    const pathChanged = path !== pathRef.current;
    pathRef.current = path;
    if (!path) { setData(undefined); setLoading(false); return; }
    let cancelled = false;
    // Only show loading spinner on initial load or path change, not on background revalidation
    if (!data || pathChanged) setLoading(true);
    api.get(`/api/tailor${path}`).then(d => { if (!cancelled) { setData(d); setLoading(false); } }).catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [path, version, ...deps]);

  return { data, loading };
}

interface PaginatedResponse<T> { data: T[]; total: number; page: number; hasMore: boolean }

export function usePaginatedApi<T>(basePath: string, deps: unknown[] = []): {
  data: T[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  total: number;
  loadMore: () => void;
} {
  const version = useDataVersion();
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const pageRef = useRef(1);
  const depsKey = JSON.stringify(deps);

  const prevBasePathRef = useRef(basePath);
  const prevDepsKeyRef = useRef(depsKey);

  useEffect(() => {
    pageRef.current = 1;
    let cancelled = false;
    const filtersChanged = basePath !== prevBasePathRef.current || depsKey !== prevDepsKeyRef.current;
    prevBasePathRef.current = basePath;
    prevDepsKeyRef.current = depsKey;
    // Only show full loading on initial load or filter changes, not background revalidation
    if (data.length === 0 || filtersChanged) {
      setLoading(true);
      setData([]);
    }
    const sep = basePath.includes('?') ? '&' : '?';
    api.get(`/api/tailor${basePath}${sep}page=1`).then((res: PaginatedResponse<T>) => {
      if (cancelled) return;
      setData(res.data);
      setTotal(res.total);
      setHasMore(res.hasMore);
      setLoading(false);
    }).catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [basePath, version, depsKey]);

  const loadMore = useCallback(() => {
    if (loadingMore || !hasMore) return;
    const nextPage = pageRef.current + 1;
    pageRef.current = nextPage;
    setLoadingMore(true);
    const sep = basePath.includes('?') ? '&' : '?';
    api.get(`/api/tailor${basePath}${sep}page=${nextPage}`).then((res: PaginatedResponse<T>) => {
      setData(prev => [...prev, ...res.data]);
      setTotal(res.total);
      setHasMore(res.hasMore);
      setLoadingMore(false);
    }).catch(() => { setLoadingMore(false); });
  }, [basePath, loadingMore, hasMore]);

  return { data, loading, loadingMore, hasMore, total, loadMore };
}

// ---- Read hooks ----

export function useCustomersPaginated(search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : '';
  return usePaginatedApi<Customer>(`/customers${q}`, [search]);
}

export function useOrdersPaginated(filters?: { status?: OrderStatus; search?: string; dateFrom?: string }) {
  const params = new URLSearchParams();
  if (filters?.status) params.set('status', filters.status);
  if (filters?.search) params.set('search', filters.search);
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom);
  const q = params.toString() ? `?${params}` : '';
  return usePaginatedApi<Order & { customer?: { id: number; name: string; phone: string }; familyMember?: { id: number; name: string; relation: string } | null }>(`/orders${q}`, [filters?.status, filters?.search, filters?.dateFrom]);
}

export function useCustomers(search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : '';
  return useApiQuery<Customer[]>(`/customers${q}`, [search]);
}

export function useCustomersLoading(search?: string) {
  const q = search ? `?search=${encodeURIComponent(search)}` : '';
  return useApiLoading<Customer[]>(`/customers${q}`, [search]);
}

export function useCustomer(id: number | undefined) {
  return useApiQuery<Customer & { familyMembers: FamilyMember[]; measurements: Measurement[]; orders: Order[] }>(
    id ? `/customers/${id}` : null,
  );
}

export function useCustomerLoading(id: number | undefined) {
  return useApiLoading<Customer & { familyMembers: FamilyMember[]; measurements: Measurement[]; orders: Order[] }>(
    id ? `/customers/${id}` : null,
  );
}

export function useFamilyMembers(customerId: number | undefined) {
  const customer = useCustomer(customerId);
  return customer?.familyMembers;
}

export function useFamilyMember(id: number | undefined) {
  const version = useDataVersion();
  const [data, setData] = useState<FamilyMember | undefined>(undefined);

  useEffect(() => {
    if (!id) { setData(undefined); return; }
    // No direct endpoint for single family member - search through customer data
    // For now, we don't have a direct route. Leave undefined.
    setData(undefined);
  }, [id, version]);

  return data;
}

export function useMeasurements(customerId: number | undefined) {
  const customer = useCustomer(customerId);
  return customer?.measurements;
}

export function useMeasurement(id: number | undefined) {
  return useApiQuery<Measurement>(id ? `/measurements/${id}` : null);
}

export function useMeasurementLoading(id: number | undefined) {
  return useApiLoading<Measurement>(id ? `/measurements/${id}` : null);
}

type OrderWithRelations = Order & { customer?: { id: number; name: string; phone: string }; familyMember?: { id: number; name: string; relation: string } | null };

export function useOrders(filters?: { status?: OrderStatus; customerId?: number }) {
  const q = filters?.status ? `?status=${filters.status}` : '';
  const allOrders = useApiQuery<OrderWithRelations[]>(`/orders${q}`);

  if (!allOrders) return undefined;
  if (filters?.customerId) {
    return allOrders.filter(o => o.customerId === filters.customerId);
  }
  return allOrders;
}

export function useOrdersLoading(filters?: { status?: OrderStatus; customerId?: number }) {
  const q = filters?.status ? `?status=${filters.status}` : '';
  const { data: allOrders, loading } = useApiLoading<OrderWithRelations[]>(`/orders${q}`);

  if (!allOrders) return { data: undefined, loading };
  if (filters?.customerId) {
    return { data: allOrders.filter(o => o.customerId === filters.customerId), loading };
  }
  return { data: allOrders, loading };
}

export function useOrder(id: string | number | undefined) {
  return useApiQuery<Order & {
    customer: Customer;
    familyMember: FamilyMember | null;
    measurement: Measurement | null;
    payments: import('../types').Payment[];
  }>(id ? `/orders/${id}` : null);
}

export function useOrderLoading(id: string | number | undefined) {
  return useApiLoading<Order & {
    customer: Customer;
    familyMember: FamilyMember | null;
    measurement: Measurement | null;
    payments: import('../types').Payment[];
  }>(id ? `/orders/${id}` : null);
}

export function usePayments(orderId: number | undefined) {
  const order = useOrder(orderId);
  return order?.payments;
}

type Stats = {
  totalCustomers: number;
  totalOrders: number;
  pendingOrders: number;
  readyOrders: number;
  pendingCount: number;
  cuttingCount: number;
  stitchingCount: number;
  pendingAmount: number;
  dueTodayCount: number;
  overdueCount: number;
  totalDelivered: number;
  totalRevenue: number;
  totalCollected: number;
  totalMeasurements: number;
  topGarment: { name: string; count: number } | null;
  topGarments: { name: string; count: number }[];
};

export type StatsPeriod = 'month' | 'year' | 'all';

export function useStats(period: StatsPeriod = 'all') {
  const path = period === 'all' ? '/stats' : `/stats?period=${period}`;
  return useApiQuery<Stats>(path, [period]);
}

export function useStatsLoading(period: StatsPeriod = 'all') {
  const path = period === 'all' ? '/stats' : `/stats?period=${period}`;
  return useApiLoading<Stats>(path, [period]);
}

type NotificationOrder = {
  id: number;
  orderNumber: string | null;
  garmentType: string;
  dueDate: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  customer: { id: number; name: string; phone: string };
};

type NotificationsData = {
  overdue: NotificationOrder[];
  dueToday: NotificationOrder[];
};

export function useNotifications() {
  return useApiLoading<NotificationsData>('/notifications');
}

export type MonthlyBucket = {
  key: string;
  label: string;
  orders: number;
  customers: number;
  revenue: number;
  collected: number;
};

export type MonthlyStats = {
  months: MonthlyBucket[];
  totalCustomers: number;
  totalOrders: number;
};

export function useMonthlyStats(months = 6) {
  return useApiLoading<MonthlyStats>(`/stats/monthly?months=${months}`, [months]);
}

export interface ApiGarment {
  id: number;
  name: string;
  imageUrl: string | null;
  fields: { key: string; label: string }[];
  sortOrder: number;
}

export function useGarments() {
  return useApiQuery<ApiGarment[]>('/garments');
}

export function useGarmentsLoading() {
  return useApiLoading<ApiGarment[]>('/garments');
}

export function useUpiId() {
  return useApiLoading<{ upiId: string | null }>('/upi');
}

// ---- Mutation functions ----

export async function uploadGarmentImage(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('image', file);
  const result = await api.upload('/api/tailor/upload/garment-image', fd);
  return result.path;
}

export async function addGarment(data: { name: string; imageUrl?: string; fields?: { key: string; label: string }[] }) {
  const result = await api.post('/api/tailor/garments', data);
  notify();
  return result;
}

export async function updateGarment(id: number, data: { name?: string; imageUrl?: string; fields?: { key: string; label: string }[] }) {
  const result = await api.put(`/api/tailor/garments/${id}`, data);
  notify();
  return result;
}

export async function deleteGarment(id: number) {
  await api.delete(`/api/tailor/garments/${id}`);
  notify();
}

export async function addCustomer(data: Omit<Customer, 'id' | 'createdAt'>) {
  const result = await api.post('/api/tailor/customers', data);
  notify();
  return result.id;
}

export async function updateCustomer(id: number, data: Partial<Customer>) {
  await api.put(`/api/tailor/customers/${id}`, data);
  notify();
}

export async function deleteCustomer(id: number) {
  await api.delete(`/api/tailor/customers/${id}`);
  notify();
}

export async function addFamilyMember(data: Omit<FamilyMember, 'id' | 'createdAt'>) {
  const result = await api.post(`/api/tailor/customers/${data.customerId}/family`, data);
  notify();
  return result.id;
}

export async function updateFamilyMember(id: number, data: Partial<FamilyMember>) {
  await api.put(`/api/tailor/family/${id}`, data);
  notify();
}

export async function deleteFamilyMember(id: number) {
  await api.delete(`/api/tailor/family/${id}`);
  notify();
}

export async function addMeasurement(data: Omit<Measurement, 'id' | 'createdAt' | 'updatedAt'>) {
  const result = await api.post('/api/tailor/measurements', data);
  notify();
  return result.id;
}

export async function updateMeasurement(id: number, data: Partial<Measurement>) {
  await api.put(`/api/tailor/measurements/${id}`, data);
  notify();
}

export async function deleteMeasurement(id: number) {
  await api.delete(`/api/tailor/measurements/${id}`);
  notify();
}

export async function addOrder(data: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) {
  const result = await api.post('/api/tailor/orders', data);
  notify();
  return result as { id: number; orderNumber: string };
}

export async function updateOrder(id: number, data: Partial<Order>) {
  await api.put(`/api/tailor/orders/${id}`, data);
  notify();
}

export async function updateOrderStatus(id: number, status: OrderStatus) {
  await api.patch(`/api/tailor/orders/${id}/status`, { status });
  notify();
}

export async function deleteOrder(id: number) {
  await api.delete(`/api/tailor/orders/${id}`);
  notify();
}

export async function uploadOrderPhoto(orderId: number, file: File): Promise<string> {
  const formData = new FormData();
  formData.append('photo', file);
  const result = await api.upload(`/api/tailor/orders/${orderId}/photo`, formData);
  notify();
  return result.finishedPhotoUrl;
}

export async function removeOrderPhoto(orderId: number) {
  await api.delete(`/api/tailor/orders/${orderId}/photo`);
  notify();
}

export async function uploadFabricPhoto(orderId: number, file: File): Promise<string> {
  const formData = new FormData();
  formData.append('photo', file);
  const result = await api.upload(`/api/tailor/orders/${orderId}/fabric-photo`, formData);
  notify();
  return result.fabricPhotoUrl;
}

export async function removeFabricPhoto(orderId: number) {
  await api.delete(`/api/tailor/orders/${orderId}/fabric-photo`);
  notify();
}

export async function saveUpiId(upiId: string | null) {
  await api.put('/api/tailor/upi', { upiId });
  notify();
}

export async function addPayment(data: { orderId: number; amount: number; date: Date; note: string }) {
  await api.post(`/api/tailor/orders/${data.orderId}/payments`, {
    amount: data.amount,
    note: data.note,
  });
  notify();
}

// ---- Voice notes (stored in MinIO via API) ----

export function useVoiceNote(entityType: VoiceNoteEntity, entityId: number | undefined) {
  const [data, setData] = useState<VoiceNote | undefined>(undefined);

  useEffect(() => {
    if (!entityId) { setData(undefined); return; }
    let cancelled = false;
    api.get(`/api/voice-notes/${entityType}/${entityId}`)
      .then((v: VoiceNote) => { if (!cancelled) setData(v); })
      .catch(() => { if (!cancelled) setData(undefined); });
    return () => { cancelled = true; };
  }, [entityType, entityId]);

  return data;
}

export async function addVoiceNote(data: { entityType: VoiceNoteEntity; entityId: number; audio: Blob; duration: number }) {
  const fd = new FormData();
  const ext = data.audio.type.includes('mp4') ? 'mp4' : data.audio.type.includes('aac') ? 'aac' : 'webm';
  fd.append('audio', data.audio, `recording.${ext}`);
  fd.append('duration', String(data.duration));
  return api.upload(`/api/voice-notes/${data.entityType}/${data.entityId}`, fd);
}

export async function deleteVoiceNotes(entityType: VoiceNoteEntity, entityId: number) {
  return api.delete(`/api/voice-notes/${entityType}/${entityId}`);
}

// ---- Studio / Team management ----

export interface StudioMember {
  id: number;
  userId: number;
  name: string;
  phone: string;
  pin?: string | null;
  role: 'OWNER' | 'KARIGAR';
  totalOrders: number;
  activeOrders: number;
}

export interface StudioInfo {
  id: number;
  name: string;
  members: StudioMember[];
}

export function useStudioMembers(enabled = true) {
  const version = useDataVersion();
  const [data, setData] = useState<StudioMember[]>([]);
  const [loading, setLoading] = useState(enabled);

  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  useEffect(() => {
    if (!enabledRef.current) { setData([]); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    api.get('/api/studio/members')
      .then((res: StudioMember[]) => { if (!cancelled) setData(res ?? []); })
      .catch(() => { if (!cancelled) setData([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  return { data, loading };
}

export async function addKarigar(data: { name: string; phone: string; pin: string }) {
  await api.post('/api/studio/members', data);
  notify();
}

export function useStudioMemberDetail(userId: number | undefined) {
  const version = useDataVersion();
  const [data, setData] = useState<any>(undefined);
  const [loading, setLoading] = useState(!!userId);

  useEffect(() => {
    if (!userId) { setData(undefined); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    api.get(`/api/studio/members/${userId}`)
      .then((res: any) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [userId, version]);

  return { data, loading };
}

export async function removeKarigar(userId: number) {
  await api.delete(`/api/studio/members/${userId}`);
  notify();
}

export async function assignOrder(orderId: number, karigarId: number | null) {
  await api.patch(`/api/studio/orders/${orderId}/assign`, { karigarId });
  notify();
}

// ---- Karigar (for logged-in karigars) ----

export interface KarigarStats {
  totalOrders: number;
  activeOrders: number;
  readyOrders: number;
  deliveredOrders: number;
}

export function useKarigarStats() {
  const version = useDataVersion();
  const [data, setData] = useState<KarigarStats | undefined>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get('/api/karigar/stats')
      .then((res: KarigarStats) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [version]);

  return { data, loading };
}

export interface KarigarOrder {
  id: number;
  garmentType: string;
  status: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  createdAt: string;
  customer: { id: number; name: string; phone: string };
  familyMember?: { id: number; name: string; relation: string } | null;
}

export function useKarigarOrders(status?: string) {
  const version = useDataVersion();
  const [data, setData] = useState<KarigarOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPage(1);
    const params = new URLSearchParams({ page: '1', limit: '20' });
    if (status) params.set('status', status);
    api.get(`/api/karigar/orders?${params}`)
      .then((res: any) => {
        if (cancelled) return;
        setData(res.orders ?? []);
        setTotal(res.total ?? 0);
        setHasMore((res.page ?? 1) < (res.totalPages ?? 1));
      })
      .catch(() => { if (!cancelled) { setData([]); setHasMore(false); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [version, status]);

  function loadMore() {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    const params = new URLSearchParams({ page: String(nextPage), limit: '20' });
    if (status) params.set('status', status);
    api.get(`/api/karigar/orders?${params}`)
      .then((res: any) => {
        setData(prev => [...prev, ...(res.orders ?? [])]);
        setPage(nextPage);
        setHasMore(nextPage < (res.totalPages ?? 1));
      })
      .catch(() => {})
      .finally(() => setLoadingMore(false));
  }

  return { data, loading, loadingMore, hasMore, total, loadMore };
}

export async function updateKarigarOrderStatus(orderId: number, status: string) {
  await api.patch(`/api/karigar/orders/${orderId}/status`, { status });
  notify();
}

export function useKarigarOrderDetail(orderId: number) {
  const version = useDataVersion();
  const [data, setData] = useState<any>(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.get(`/api/karigar/orders/${orderId}`)
      .then((res: any) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [orderId, version]);

  return { data, loading };
}

export function useKarigarCustomerDetail(customerId: number | undefined) {
  const version = useDataVersion();
  const [data, setData] = useState<any>(undefined);
  const [loading, setLoading] = useState(!!customerId);

  useEffect(() => {
    if (!customerId) { setData(undefined); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    api.get(`/api/karigar/customers/${customerId}`)
      .then((res: any) => { if (!cancelled) setData(res); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [customerId, version]);

  return { data, loading };
}

export function useKarigarGarments() {
  const [data, setData] = useState<any[]>([]);
  useEffect(() => {
    api.get('/api/karigar/garments').then(setData).catch(() => {});
  }, []);
  return data;
}

export async function karigarAddFamily(customerId: number, data: { name: string; relation: string; phone: string }) {
  await api.post(`/api/karigar/customers/${customerId}/family`, data);
  notify();
}

export async function karigarUpdateFamily(familyId: number, data: { name: string; relation: string; phone: string }) {
  await api.put(`/api/karigar/family/${familyId}`, data);
  notify();
}

export async function karigarAddMeasurement(data: { customerId: number; familyMemberId?: number | null; garmentType: string; values: Record<string, number>; notes: string }) {
  const id = await api.post('/api/karigar/measurements', data);
  notify();
  return id;
}

export async function karigarUpdateMeasurement(id: number, data: { garmentType: string; familyMemberId?: number | null; values: Record<string, number>; notes: string }) {
  await api.put(`/api/karigar/measurements/${id}`, data);
  notify();
}

export async function karigarUploadFinishedPhoto(orderId: number, file: File) {
  const formData = new FormData();
  formData.append('photo', file);
  await api.upload(`/api/karigar/orders/${orderId}/photo`, formData);
  notify();
}

export interface KarigarStudioInfo {
  studio: { id: number; name: string; owner: { name: string; shopName: string; phone: string } } | null;
  role: string;
  ownerHasAccess: boolean;
}

export function useKarigarStudioInfo() {
  const [data, setData] = useState<KarigarStudioInfo | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.get('/api/karigar/studio')
      .then(d => { if (!cancelled) { setData(d); setLoading(false); } })
      .catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);
  return { data, loading };
}
