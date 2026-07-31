-- CreateTable
CREATE TABLE `Category` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `slug` VARCHAR(96) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Category_slug_key`(`slug`),
    INDEX `Category_name_idx`(`name`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Product` (
    `id` INTEGER NOT NULL,
    `sku` VARCHAR(64) NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `name` VARCHAR(240) NOT NULL,
    `description` TEXT NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL,
    `availability` ENUM('AVAILABLE', 'LIMITED', 'ON_REQUEST', 'UNAVAILABLE') NOT NULL,
    `featured` BOOLEAN NOT NULL DEFAULT false,
    `compareAtPriceCents` INTEGER NULL,
    `badge` VARCHAR(48) NULL,
    `sourceUpdatedAt` DATETIME(3) NOT NULL,
    `publishedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `categoryId` INTEGER NOT NULL,
    `publishedBySyncId` VARCHAR(30) NULL,

    UNIQUE INDEX `Product_sku_key`(`sku`),
    UNIQUE INDEX `Product_slug_key`(`slug`),
    INDEX `Product_categoryId_status_idx`(`categoryId`, `status`),
    INDEX `Product_status_sourceUpdatedAt_idx`(`status`, `sourceUpdatedAt`),
    INDEX `Product_featured_status_idx`(`featured`, `status`),
    FULLTEXT INDEX `Product_sku_name_description_idx`(`sku`, `name`, `description`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductVariant` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productId` INTEGER NOT NULL,
    `code` VARCHAR(64) NOT NULL,
    `label` VARCHAR(96) NOT NULL,
    `type` ENUM('SIZE', 'COLOR', 'OTHER') NOT NULL,
    `availability` ENUM('AVAILABLE', 'LIMITED', 'ON_REQUEST', 'UNAVAILABLE') NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,

    UNIQUE INDEX `ProductVariant_productId_code_key`(`productId`, `code`),
    INDEX `ProductVariant_productId_position_idx`(`productId`, `position`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PriceTier` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productId` INTEGER NOT NULL,
    `tier` ENUM('REGULAR', 'DUO', 'WHOLESALE') NOT NULL,
    `minQuantity` INTEGER NOT NULL,
    `unitPriceCents` INTEGER NOT NULL,

    UNIQUE INDEX `PriceTier_productId_tier_key`(`productId`, `tier`),
    INDEX `PriceTier_productId_minQuantity_idx`(`productId`, `minQuantity`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProductImage` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `productId` INTEGER NOT NULL,
    `url` VARCHAR(2048) NOT NULL,
    `altText` VARCHAR(240) NOT NULL,
    `width` INTEGER NOT NULL,
    `height` INTEGER NOT NULL,
    `format` ENUM('webp', 'avif') NOT NULL,
    `position` INTEGER NOT NULL DEFAULT 0,
    `contentHash` CHAR(64) NOT NULL,

    UNIQUE INDEX `ProductImage_productId_contentHash_width_format_key`(`productId`, `contentHash`, `width`, `format`),
    INDEX `ProductImage_productId_position_idx`(`productId`, `position`),
    INDEX `ProductImage_contentHash_idx`(`contentHash`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CatalogSyncRun` (
    `id` VARCHAR(30) NOT NULL,
    `clientRequestId` CHAR(36) NOT NULL,
    `mode` ENUM('FULL', 'INCREMENTAL') NOT NULL,
    `status` ENUM('RECEIVING', 'PUBLISHING', 'COMPLETED', 'FAILED', 'EXPIRED') NOT NULL DEFAULT 'RECEIVING',
    `schemaVersion` INTEGER NOT NULL,
    `expectedProductCount` INTEGER NOT NULL,
    `expectedChecksum` CHAR(64) NOT NULL,
    `sourceGeneratedAt` DATETIME(3) NOT NULL,
    `receivedProductCount` INTEGER NOT NULL DEFAULT 0,
    `receivedBatchCount` INTEGER NOT NULL DEFAULT 0,
    `publishedProductCount` INTEGER NULL,
    `errorCode` VARCHAR(64) NULL,
    `errorMessage` VARCHAR(1000) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `completedAt` DATETIME(3) NULL,

    UNIQUE INDEX `CatalogSyncRun_clientRequestId_key`(`clientRequestId`),
    INDEX `CatalogSyncRun_status_expiresAt_idx`(`status`, `expiresAt`),
    INDEX `CatalogSyncRun_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CatalogImportProduct` (
    `syncRunId` VARCHAR(30) NOT NULL,
    `sourceId` INTEGER NOT NULL,
    `batchNumber` INTEGER NOT NULL,
    `sku` VARCHAR(64) NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `payload` JSON NOT NULL,
    `payloadChecksum` CHAR(64) NOT NULL,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CatalogImportProduct_syncRunId_batchNumber_idx`(`syncRunId`, `batchNumber`),
    PRIMARY KEY (`syncRunId`, `sourceId`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CatalogImportBatch` (
    `syncRunId` VARCHAR(30) NOT NULL,
    `batchNumber` INTEGER NOT NULL,
    `checksum` CHAR(64) NOT NULL,
    `itemCount` INTEGER NOT NULL,
    `receivedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`syncRunId`, `batchNumber`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SyncRequestNonce` (
    `nonce` VARCHAR(64) NOT NULL,
    `requestPath` VARCHAR(255) NOT NULL,
    `usedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `expiresAt` DATETIME(3) NOT NULL,

    INDEX `SyncRequestNonce_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`nonce`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_publishedBySyncId_fkey` FOREIGN KEY (`publishedBySyncId`) REFERENCES `CatalogSyncRun`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductVariant` ADD CONSTRAINT `ProductVariant_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PriceTier` ADD CONSTRAINT `PriceTier_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductImage` ADD CONSTRAINT `ProductImage_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CatalogImportProduct` ADD CONSTRAINT `CatalogImportProduct_syncRunId_fkey` FOREIGN KEY (`syncRunId`) REFERENCES `CatalogSyncRun`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CatalogImportBatch` ADD CONSTRAINT `CatalogImportBatch_syncRunId_fkey` FOREIGN KEY (`syncRunId`) REFERENCES `CatalogSyncRun`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
