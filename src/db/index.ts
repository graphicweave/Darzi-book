import Dexie, { type EntityTable } from 'dexie';
import type { Customer, FamilyMember, Measurement, Order, Payment, VoiceNote } from '../types';

const db = new Dexie('DarziBook') as Dexie & {
  customers: EntityTable<Customer, 'id'>;
  familyMembers: EntityTable<FamilyMember, 'id'>;
  measurements: EntityTable<Measurement, 'id'>;
  orders: EntityTable<Order, 'id'>;
  payments: EntityTable<Payment, 'id'>;
  voiceNotes: EntityTable<VoiceNote, 'id'>;
};

db.version(1).stores({
  customers: '++id, name, phone, createdAt',
  measurements: '++id, customerId, garmentType, createdAt',
  orders: '++id, customerId, garmentType, status, dueDate, createdAt',
  payments: '++id, orderId, date',
});

db.version(2).stores({
  customers: '++id, name, phone, createdAt',
  familyMembers: '++id, customerId, createdAt',
  measurements: '++id, customerId, familyMemberId, garmentType, createdAt',
  orders: '++id, customerId, familyMemberId, garmentType, status, dueDate, createdAt',
  payments: '++id, orderId, date',
}).upgrade(tx => {
  return tx.table('measurements').toCollection().modify(m => {
    if (m.familyMemberId === undefined) m.familyMemberId = null;
  }).then(() =>
    tx.table('orders').toCollection().modify(o => {
      if (o.familyMemberId === undefined) o.familyMemberId = null;
    })
  );
});

db.version(3).stores({
  customers: '++id, name, phone, createdAt',
  familyMembers: '++id, customerId, createdAt',
  measurements: '++id, customerId, familyMemberId, garmentType, createdAt',
  orders: '++id, customerId, familyMemberId, garmentType, status, dueDate, createdAt',
  payments: '++id, orderId, date',
  voiceNotes: '++id, orderId, createdAt',
});

db.version(4).stores({
  customers: '++id, name, phone, createdAt',
  familyMembers: '++id, customerId, createdAt',
  measurements: '++id, customerId, familyMemberId, garmentType, createdAt',
  orders: '++id, customerId, familyMemberId, garmentType, status, dueDate, createdAt',
  payments: '++id, orderId, date',
  voiceNotes: '++id, [entityType+entityId], createdAt',
}).upgrade(tx => {
  return tx.table('voiceNotes').toCollection().modify(v => {
    if (v.orderId !== undefined && v.entityType === undefined) {
      v.entityType = 'order';
      v.entityId = v.orderId;
      delete v.orderId;
    }
  });
});

export { db };
