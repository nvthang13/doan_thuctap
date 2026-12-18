import { parseDateOnly } from '../src/utils/date';
import { buildQuote } from '../src/utils/pricing';

// Unit test cho phần tính tiền: chỉ test hàm thuần, không cần database

const quote = (pricePerNight: number, checkIn: string, checkOut: string) =>
  buildQuote(pricePerNight, parseDateOnly(checkIn), parseDateOnly(checkOut));

describe('Báo giá', () => {
  it('P1: tổng = giá x số đêm, cọc 30%, còn lại 70%', () => {
    expect(quote(500000, '2026-12-10', '2026-12-13')).toMatchObject({
      nights: 3,
      subtotal: 1500000,
      totalPrice: 1500000,
      depositPercent: 30,
      depositAmount: 450000,
      remainingAmount: 1050000,
    });
  });

  it('tiền lẻ vẫn ra số nguyên, và cọc + còn lại luôn đúng bằng tổng', () => {
    // 30% của 333.333 là 99.999,9
    const { depositAmount, remainingAmount } = quote(333333, '2026-12-10', '2026-12-11');
    expect(depositAmount).toBe(100000);
    expect(remainingAmount).toBe(233333);
  });
});
