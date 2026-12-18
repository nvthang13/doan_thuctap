import { canTransition, findCapacityError } from '../src/utils/bookingRules';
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
