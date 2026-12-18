import { BookingPaymentStatus, BookingStatus } from '@prisma/client';
import {
  canChangePayment,
  canTransition,
  findCapacityError,
  findPaymentBlock,
} from '../src/utils/bookingRules';
import { countNights, getToday, isValidDateOnly, parseDateOnly } from '../src/utils/date';

// Unit test: chỉ test hàm thuần, không cần database

describe('Hàm xử lý ngày', () => {
  it('tính đúng số đêm, kể cả khi qua tháng và qua năm', () => {
    expect(countNights(parseDateOnly('2026-12-10'), parseDateOnly('2026-12-12'))).toBe(2);
    expect(countNights(parseDateOnly('2026-12-31'), parseDateOnly('2027-01-02'))).toBe(2);
  });

  it('từ chối ngày không tồn tại hoặc sai định dạng', () => {
    expect(isValidDateOnly('2026-12-10')).toBe(true);
    expect(isValidDateOnly('2026-02-30')).toBe(false);
    expect(isValidDateOnly('10/12/2026')).toBe(false);
    expect(isValidDateOnly('2026-13-01')).toBe(false);
  });

  it('lấy "hôm nay" theo giờ Việt Nam chứ không theo UTC', () => {
    // 18:00 UTC ngày 10 = 01:00 sáng ngày 11 ở Việt Nam
    expect(getToday(new Date('2026-12-10T18:00:00Z'))).toBe('2026-12-11');
    expect(getToday(new Date('2026-12-10T16:59:00Z'))).toBe('2026-12-10');
  });
});

describe('Luồng trạng thái đơn', () => {
  it('cho phép đi đúng thứ tự', () => {
    expect(canTransition('PENDING', 'CONFIRMED')).toBe(true);
    expect(canTransition('CONFIRMED', 'CHECKED_IN')).toBe(true);
    expect(canTransition('CHECKED_IN', 'COMPLETED')).toBe(true);
    expect(canTransition('PENDING', 'CANCELLED')).toBe(true);
    expect(canTransition('CONFIRMED', 'CANCELLED')).toBe(true);
  });

  it('không cho nhảy cóc, đi lùi hoặc hủy khi đã nhận phòng', () => {
    expect(canTransition('PENDING', 'CHECKED_IN')).toBe(false);
    expect(canTransition('PENDING', 'COMPLETED')).toBe(false);
    expect(canTransition('CONFIRMED', 'PENDING')).toBe(false);
    expect(canTransition('CHECKED_IN', 'CANCELLED')).toBe(false);
    expect(canTransition('CANCELLED', 'PENDING')).toBe(false);
    expect(canTransition('COMPLETED', 'CANCELLED')).toBe(false);
  });
});

describe('Trạng thái tiền', () => {
  it('R1: mỗi thao tác tiền chỉ làm được ở đúng một bước của đơn', () => {
    // Thử MỌI tổ hợp trạng thái đơn x trạng thái tiền x thao tác, gom lại những cái được phép
    const allowed: string[] = [];
    for (const status of Object.values(BookingStatus)) {
      for (const paymentStatus of Object.values(BookingPaymentStatus)) {
        for (const to of Object.values(BookingPaymentStatus)) {
          if (canChangePayment({ status, paymentStatus, depositAmount: 100000 }, to)) {
            allowed.push(`${status}, ${paymentStatus} -> ${to}`);
          }
        }
      }
    }
    expect(allowed.sort()).toEqual([
      'CANCELLED, DEPOSITED -> REFUNDED',
      'CHECKED_IN, DEPOSITED -> PAID',
      'CHECKED_IN, UNPAID -> PAID', // chỉ gặp ở đơn không cần cọc
      'PENDING, UNPAID -> DEPOSITED',
    ]);

    // Đơn không cần cọc thì không có cọc để nhận
    const noDeposit = { status: 'PENDING', paymentStatus: 'UNPAID', depositAmount: 0 } as const;
    expect(canChangePayment(noDeposit, 'DEPOSITED')).toBe(false);
  });

  // R2: [chuyển đơn sang, trạng thái tiền, tiền cọc, có bị chặn không]
  it.each<[BookingStatus, BookingPaymentStatus, number, boolean]>([
    ['CONFIRMED', 'UNPAID', 300000, true],
    ['CONFIRMED', 'DEPOSITED', 300000, false],
    ['CONFIRMED', 'UNPAID', 0, false], // đơn không cần cọc
    ['CHECKED_IN', 'DEPOSITED', 300000, false],
    ['COMPLETED', 'DEPOSITED', 300000, true],
    ['COMPLETED', 'UNPAID', 0, true],
    ['COMPLETED', 'PAID', 300000, false],
    ['CANCELLED', 'DEPOSITED', 300000, false], // hủy thì lúc nào cũng được
  ])('R2: sang %s khi tiền %s, cọc %i => chặn: %s', (to, paymentStatus, depositAmount, blocked) => {
    const reason = findPaymentBlock({ status: 'PENDING', paymentStatus, depositAmount }, to);
    expect(reason !== null).toBe(blocked);
  });
});

describe('Sức chứa', () => {
  // R3: phòng 3 khách, tối đa 2 người lớn. null nghĩa là ở được, còn lại là ô bị báo lỗi
  it.each([
    [1, 0, null],
    [2, 1, null],
    [1, 2, null],
    [3, 0, 'adults'],
    [2, 2, 'children'],
    [1, 3, 'children'],
  ])('%i người lớn + %i trẻ em => %s', (adults, children, expectedField) => {
    const error = findCapacityError({ capacity: 3, maxAdults: 2 }, adults, children);
    expect(error?.field ?? null).toBe(expectedField);
  });
});
