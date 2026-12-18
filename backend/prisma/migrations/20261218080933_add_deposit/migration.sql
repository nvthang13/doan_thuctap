-- AlterTable
ALTER TABLE `Booking` ADD COLUMN `depositAmount` DECIMAL(12, 0) NOT NULL DEFAULT 0,
    ADD COLUMN `depositPaidAt` DATETIME(3) NULL,
    ADD COLUMN `paidAt` DATETIME(3) NULL,
    ADD COLUMN `paymentStatus` ENUM('UNPAID', 'DEPOSITED', 'PAID', 'REFUNDED') NOT NULL DEFAULT 'UNPAID',
    ADD COLUMN `refundedAt` DATETIME(3) NULL;

-- Phần viết tay: đơn cũ đã hoàn tất nghĩa là khách đã trả đủ tiền từ trước khi có tính năng cọc.
-- Các đơn cũ khác giữ tiền cọc = 0, nên không bị bắt cọc theo luật mới.
UPDATE `Booking` SET `paymentStatus` = 'PAID' WHERE `status` = 'COMPLETED';
