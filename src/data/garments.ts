import type { GarmentType, MeasurementField } from '../types';

export interface GarmentDef {
  type: GarmentType;
  icon: string;
  fields: MeasurementField[];
}

export const GARMENTS: Record<GarmentType, GarmentDef> = {
  phiran: {
    type: 'phiran',
    icon: '🧥',
    fields: [
      { key: 'length', label: 'length' },
      { key: 'chest', label: 'chest' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'sleeve_width', label: 'sleeve_width' },
      { key: 'neck', label: 'neck' },
      { key: 'bottom_width', label: 'bottom_width' },
    ],
  },
  sherwani: {
    type: 'sherwani',
    icon: '👔',
    fields: [
      { key: 'length', label: 'length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'hip', label: 'hip' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'sleeve_width', label: 'sleeve_width' },
      { key: 'neck', label: 'neck' },
      { key: 'armhole', label: 'armhole' },
      { key: 'front_open', label: 'front_open' },
    ],
  },
  salwar_kameez: {
    type: 'salwar_kameez',
    icon: '👘',
    fields: [
      { key: 'kameez_length', label: 'kameez_length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'hip', label: 'hip' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'neck', label: 'neck' },
      { key: 'salwar_length', label: 'salwar_length' },
      { key: 'salwar_waist', label: 'salwar_waist' },
      { key: 'salwar_hip', label: 'salwar_hip' },
      { key: 'salwar_bottom', label: 'salwar_bottom' },
    ],
  },
  kurta_pajama: {
    type: 'kurta_pajama',
    icon: '🥻',
    fields: [
      { key: 'kurta_length', label: 'kurta_length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'neck', label: 'neck' },
      { key: 'pajama_length', label: 'pajama_length' },
      { key: 'pajama_waist', label: 'pajama_waist' },
      { key: 'pajama_hip', label: 'pajama_hip' },
      { key: 'pajama_bottom', label: 'pajama_bottom' },
    ],
  },
  pant_shirt: {
    type: 'pant_shirt',
    icon: '👕',
    fields: [
      { key: 'shirt_length', label: 'shirt_length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'collar', label: 'collar' },
      { key: 'cuff', label: 'cuff' },
      { key: 'pant_length', label: 'pant_length' },
      { key: 'pant_waist', label: 'pant_waist' },
      { key: 'pant_hip', label: 'pant_hip' },
      { key: 'thigh', label: 'thigh' },
      { key: 'knee', label: 'knee' },
      { key: 'bottom', label: 'bottom' },
    ],
  },
  suit_2piece: {
    type: 'suit_2piece',
    icon: '🤵',
    fields: [
      { key: 'coat_length', label: 'coat_length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'collar', label: 'collar' },
      { key: 'pant_length', label: 'pant_length' },
      { key: 'pant_waist', label: 'pant_waist' },
      { key: 'pant_hip', label: 'pant_hip' },
      { key: 'thigh', label: 'thigh' },
      { key: 'knee', label: 'knee' },
      { key: 'bottom', label: 'bottom' },
    ],
  },
  suit_3piece: {
    type: 'suit_3piece',
    icon: '🎩',
    fields: [
      { key: 'coat_length', label: 'coat_length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'collar', label: 'collar' },
      { key: 'vest_length', label: 'vest_length' },
      { key: 'vest_chest', label: 'vest_chest' },
      { key: 'pant_length', label: 'pant_length' },
      { key: 'pant_waist', label: 'pant_waist' },
      { key: 'pant_hip', label: 'pant_hip' },
      { key: 'thigh', label: 'thigh' },
      { key: 'knee', label: 'knee' },
      { key: 'bottom', label: 'bottom' },
    ],
  },
  waistcoat: {
    type: 'waistcoat',
    icon: '🦺',
    fields: [
      { key: 'length', label: 'length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'neck', label: 'neck' },
    ],
  },
  pathan_suit: {
    type: 'pathan_suit',
    icon: '🧣',
    fields: [
      { key: 'kameez_length', label: 'kameez_length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'neck', label: 'neck' },
      { key: 'shalwar_length', label: 'shalwar_length' },
      { key: 'shalwar_waist', label: 'shalwar_waist' },
      { key: 'shalwar_bottom', label: 'shalwar_bottom' },
    ],
  },
  jacket: {
    type: 'jacket',
    icon: '🧥',
    fields: [
      { key: 'length', label: 'length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'collar', label: 'collar' },
    ],
  },
  ladies_suit: {
    type: 'ladies_suit',
    icon: '👗',
    fields: [
      { key: 'kameez_length', label: 'kameez_length' },
      { key: 'chest', label: 'chest' },
      { key: 'waist', label: 'waist' },
      { key: 'hip', label: 'hip' },
      { key: 'shoulder', label: 'shoulder' },
      { key: 'sleeve_length', label: 'sleeve_length' },
      { key: 'armhole', label: 'armhole' },
      { key: 'neck_front', label: 'neck_front' },
      { key: 'neck_back', label: 'neck_back' },
      { key: 'salwar_length', label: 'salwar_length' },
      { key: 'salwar_waist', label: 'salwar_waist' },
      { key: 'salwar_hip', label: 'salwar_hip' },
      { key: 'salwar_bottom', label: 'salwar_bottom' },
    ],
  },
};

export const GARMENT_LIST = Object.values(GARMENTS);

export const ORDER_STATUS_KEYS = ['pending', 'cutting', 'stitching', 'ready', 'delivered'] as const;

export function getStatusStyle(status: string) {
  switch (status) {
    case 'pending': return { color: 'text-amber-600', bg: 'bg-amber-50' };
    case 'cutting': return { color: 'text-blue-600', bg: 'bg-blue-50' };
    case 'stitching': return { color: 'text-primary-600', bg: 'bg-primary-100' };
    case 'ready': return { color: 'text-primary-700', bg: 'bg-primary-200' };
    case 'delivered': return { color: 'text-slate-500', bg: 'bg-slate-100' };
    default: return { color: 'text-slate-500', bg: 'bg-slate-100' };
  }
}
