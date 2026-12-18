-- AlterTable
ALTER TABLE `Booking` ADD COLUMN `adults` INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN `children` INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE `RoomType` ADD COLUMN `maxAdults` INTEGER NOT NULL DEFAULT 2;

-- Phần viết tay: dữ liệu cũ chỉ có tổng số khách, nên coi tất cả đều là người lớn.
-- Không có 2 câu này thì loại phòng nào cũng thành tối đa 2 người lớn, đơn nào cũng thành 1 người lớn.
UPDATE `RoomType` SET `maxAdults` = `capacity`;
UPDATE `Booking` SET `adults` = `guests`;
