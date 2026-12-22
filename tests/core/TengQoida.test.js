// Asosiy qoidalar hamma davlat uchun bir xil: birorta davlatga yangi istisno qo'shilmasligini tekshiradi.
import { describe, it, expect } from 'vitest';
import { UNLIMITED_MONEY, UNLIMITED_UNITS, UNLOCK_ALL } from '../../src/sim/core/constants.js';

// Mavjud yagona istisno (o'qituvchi qarori). Ro'yxatni kamaytirish mumkin, yangi davlat qo'shilmaydi.
const MAVJUD_ISTISNO = ['germany'];

describe('teng qoidalar', () => {
  it.each([
    ['cheksiz pul', UNLIMITED_MONEY],
    ['cheksiz birlik', UNLIMITED_UNITS],
    ['hammasi ochiq', UNLOCK_ALL],
  ])('%s: yangi davlat qo\'shilmagan', (_nom, qoida) => {
    expect(qoida.countries.filter((id) => !MAVJUD_ISTISNO.includes(id))).toEqual([]);
  });
});
