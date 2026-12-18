-- AlterTable
ALTER TABLE `Booking` ADD COLUMN `discountAmount` DECIMAL(12, 0) NOT NULL DEFAULT 0,
    ADD COLUMN `promotionId` INTEGER NULL,
    ADD COLUMN `promotionName` VARCHAR(255) NULL;

-- CreateTable
CREATE TABLE `Promotion` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `name` VARCHAR(255) NOT NULL,
    `discountType` ENUM('PERCENT', 'FIXED') NOT NULL,
    `discountValue` DECIMAL(12, 0) NOT NULL,
    `maxDiscount` DECIMAL(12, 0) NULL,
    `startDate` DATE NOT NULL,
    `endDate` DATE NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `appliesToAll` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_PromotionToRoomType` (
    `A` INTEGER NOT NULL,
    `B` INTEGER NOT NULL,

    UNIQUE INDEX `_PromotionToRoomType_AB_unique`(`A`, `B`),
    INDEX `_PromotionToRoomType_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Booking_promotionId_idx` ON `Booking`(`promotionId`);

-- AddForeignKey
ALTER TABLE `Booking` ADD CONSTRAINT `Booking_promotionId_fkey` FOREIGN KEY (`promotionId`) REFERENCES `Promotion`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_PromotionToRoomType` ADD CONSTRAINT `_PromotionToRoomType_A_fkey` FOREIGN KEY (`A`) REFERENCES `Promotion`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_PromotionToRoomType` ADD CONSTRAINT `_PromotionToRoomType_B_fkey` FOREIGN KEY (`B`) REFERENCES `RoomType`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
