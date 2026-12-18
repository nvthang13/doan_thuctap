import { parseDateOnly } from '../src/utils/date';
import { buildQuote, countDiscountedNights, PromotionRule } from '../src/utils/pricing';

// Unit test cho phần tính tiền: chỉ test hàm thuần, không cần database

const quote = (
  pricePerNight: number,
  checkIn: string,
  checkOut: string,
  promotions: PromotionRule[] = [],
) => buildQuote(pricePerNight, parseDateOnly(checkIn), parseDateOnly(checkOut), promotions);

// Viết tắt để tạo chương trình khuyến mãi: giảm theo % hoặc giảm số tiền cố định
let nextId = 1;
const promotion = (
  discountType: 'PERCENT' | 'FIXED',
  discountValue: number,
  startDate: string,
  endDate: string,
  maxDiscount: number | null = null,
): PromotionRule => ({
  id: nextId++,
  name: `${discountType} ${discountValue}`,
  discountType,
  discountValue,
  maxDiscount,
  startDate: parseDateOnly(startDate),
  endDate: parseDateOnly(endDate),
});

describe('Báo giá', () => {
  it('P1: không khuyến mãi thì tổng = giá x số đêm, cọc 30%, còn lại 70%', () => {
    expect(quote(500000, '2026-12-10', '2026-12-13')).toEqual({
      nights: 3,
      subtotal: 1500000,
      discountAmount: 0,
      promotionId: null,
      promotionName: null,
      totalPrice: 1500000,
      depositPercent: 30,
      depositAmount: 450000,
      remainingAmount: 1050000,
    });
  });

  it('P2: trùng nhiều dịp lễ thì chỉ lấy 1 cái giảm nhiều tiền nhất, không cộng dồn', () => {
    // Ở 4 đêm: 30, 31/12 và 1, 2/1
    const yearEnd = promotion('PERCENT', 10, '2026-12-20', '2026-12-31'); // 2 đêm => 200.000
    const newYear = promotion('PERCENT', 25, '2026-12-31', '2027-01-01'); // 2 đêm => 500.000

    const result = quote(1000000, '2026-12-30', '2027-01-03', [yearEnd, newYear]);
    expect(result).toMatchObject({
      subtotal: 4000000,
      discountAmount: 500000,
      promotionId: newYear.id,
      promotionName: newYear.name,
      totalPrice: 3500000,
      depositAmount: 1050000, // 30% của số tiền SAU khi giảm
    });
    // Thứ tự danh sách không được làm đổi kết quả
    expect(quote(1000000, '2026-12-30', '2027-01-03', [newYear, yearEnd])).toEqual(result);
  });

  it('hai chương trình giảm bằng nhau thì luôn lấy cái đứng trước', () => {
    const first = promotion('PERCENT', 20, '2026-12-01', '2026-12-31');
    const second = promotion('FIXED', 200000, '2026-12-01', '2026-12-31');
    const result = quote(1000000, '2026-12-10', '2026-12-11', [first, second]);
    expect(result).toMatchObject({ discountAmount: 200000, promotionId: first.id });
  });

  // P3: khách ở 3 đêm 20, 21, 22 (trả phòng ngày 23). Đếm số đêm rơi vào dịp lễ.
  it.each([
    ['kết thúc đúng đêm đầu tiên', '2026-12-10', '2026-12-20', 1],
    ['bắt đầu đúng ngày trả phòng', '2026-12-23', '2026-12-30', 0],
    ['vừa hết hạn trước khi khách tới', '2026-12-10', '2026-12-19', 0],
    ['đã hết hạn từ lâu', '2026-09-01', '2026-09-03', 0],
    ['chỉ 1 đêm ở giữa', '2026-12-21', '2026-12-21', 1],
    ['bao trùm cả kỳ nghỉ', '2026-12-01', '2026-12-31', 3],
  ])('P3: dịp lễ %s (%s đến %s) => giảm %i đêm', (_name, startDate, endDate, nights) => {
    const rule = promotion('PERCENT', 10, startDate, endDate);
    const [checkIn, checkOut] = [parseDateOnly('2026-12-20'), parseDateOnly('2026-12-23')];
    expect(countDiscountedNights(rule, checkIn, checkOut)).toBe(nights);

    const result = buildQuote(1000000, checkIn, checkOut, [rule]);
    expect(result.discountAmount).toBe(nights * 100000);
    // Không giảm đồng nào thì đơn không được ghi là có dùng chương trình
    expect(result.promotionId).toBe(nights > 0 ? rule.id : null);
  });

  it('P4: giảm theo % thì không vượt mức giảm tối đa', () => {
    const rule = promotion('PERCENT', 20, '2026-12-01', '2026-12-31', 300000);
    // 20% của 4.000.000 là 800.000, nhưng tối đa 300.000
    expect(quote(1000000, '2026-12-10', '2026-12-14', [rule]).discountAmount).toBe(300000);
    // 20% của 1.000.000 là 200.000, chưa tới mức tối đa
    expect(quote(1000000, '2026-12-10', '2026-12-11', [rule]).discountAmount).toBe(200000);
  });

  it('P5: giảm số tiền cố định lớn hơn tiền phòng thì tổng là 0, không bao giờ âm', () => {
    const rule = promotion('FIXED', 1000000, '2026-12-01', '2026-12-31');
    expect(quote(550000, '2026-12-10', '2026-12-11', [rule])).toMatchObject({
      discountAmount: 550000,
      totalPrice: 0,
      depositAmount: 0,
      remainingAmount: 0,
    });
    // Ở nhiều đêm vẫn chỉ trừ 1 lần cho cả đơn
    expect(quote(550000, '2026-12-10', '2026-12-14', [rule]).discountAmount).toBe(1000000);
  });

  it('P6: tiền lẻ vẫn ra số nguyên, và cọc + còn lại luôn đúng bằng tổng', () => {
    const rule = promotion('PERCENT', 10, '2026-12-01', '2026-12-31');
    const discounted = quote(333333, '2026-12-10', '2026-12-11', [rule]);
    expect(discounted.discountAmount).toBe(33333); // 10% là 33.333,3: làm tròn xuống
    expect(discounted.totalPrice).toBe(300000);

    // 30% của 333.333 là 99.999,9
    const { depositAmount, remainingAmount } = quote(333333, '2026-12-10', '2026-12-11');
    expect(depositAmount).toBe(100000);
    expect(remainingAmount).toBe(233333);
  });
});
