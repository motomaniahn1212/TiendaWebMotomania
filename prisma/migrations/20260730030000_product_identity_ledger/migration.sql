-- Keep public identities even after a product leaves the active catalog.
CREATE TABLE `ProductIdentity` (
    `productId` INTEGER NOT NULL,
    `sku` VARCHAR(64) NOT NULL,
    `slug` VARCHAR(160) NOT NULL,
    `firstSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `lastSeenAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ProductIdentity_sku_key`(`sku`),
    UNIQUE INDEX `ProductIdentity_slug_key`(`slug`),
    PRIMARY KEY (`productId`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `ProductIdentity` (`productId`, `sku`, `slug`, `firstSeenAt`, `lastSeenAt`)
SELECT `id`, `sku`, `slug`, CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3)
FROM `Product`;
