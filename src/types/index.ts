export type GarmentType =
  | 'phiran'
  | 'sherwani'
  | 'salwar_kameez'
  | 'kurta_pajama'
  | 'pant_shirt'
  | 'suit_2piece'
  | 'suit_3piece'
  | 'waistcoat'
  | 'pathan_suit'
  | 'jacket'
  | 'ladies_suit';

export type OrderStatus = 'pending' | 'cutting' | 'stitching' | 'ready' | 'delivered';

export type Relation = 'self' | 'wife' | 'husband' | 'son' | 'daughter' | 'father' | 'mother' | 'brother' | 'sister' | 'other';

export interface Customer {
  id?: number;
  name: string;
  phone: string;
  address: string;
  notes: string;
  createdAt: Date;
}

export interface FamilyMember {
  id?: number;
  customerId: number;
  name: string;
  relation: Relation;
  phone: string;
  addedBy?: { name: string; role: string } | null;
  addedByRole?: string;
  createdAt: Date;
}

export interface Measurement {
  id?: number;
  customerId: number;
  familyMemberId: number | null;
  garmentType: string;
  values: Record<string, number>;
  notes: string;
  createdBy?: { name: string; role: string } | null;
  updatedBy?: { name: string; role: string } | null;
  createdByRole?: string;
  updatedByRole?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Order {
  id?: number;
  orderNumber?: string | null;
  customerId: number;
  familyMemberId: number | null;
  garmentType: string;
  measurementId: number | null;
  fabricDetails: string;
  designNotes: string;
  dueDate: string;
  status: OrderStatus;
  totalAmount: number;
  paidAmount: number;
  fabricPhotoUrl: string | null;
  finishedPhotoUrl: string | null;
  assignedTo?: { id: number; name: string } | null;
  assignedToId?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id?: number;
  orderId: number;
  amount: number;
  date: Date;
  note: string;
}

export type VoiceNoteEntity = 'customer' | 'measurement' | 'order';

export interface VoiceNote {
  id?: number;
  entityType: VoiceNoteEntity;
  entityId: number;
  audioUrl: string;
  duration: number;
  createdAt: string;
}

export interface MeasurementField {
  key: string;
  label: string;
}

export interface GarmentConfig {
  type: GarmentType;
  label: string;
  icon: string;
  fields: MeasurementField[];
}
