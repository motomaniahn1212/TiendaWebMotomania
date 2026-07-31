-- A singleton row is the database-backed serialization point for catalog sync.
CREATE TABLE `CatalogSyncLock` (
    `id` INTEGER NOT NULL,
    `activeSyncRunId` VARCHAR(30) NULL,
    `acquiredAt` DATETIME(3) NULL,
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `CatalogSyncLock_activeSyncRunId_key`(`activeSyncRunId`),
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `CatalogSyncLock` (`id`, `updatedAt`)
VALUES (1, CURRENT_TIMESTAMP(3));

CREATE INDEX `CatalogSyncRun_status_sourceGeneratedAt_idx`
ON `CatalogSyncRun`(`status`, `sourceGeneratedAt`);

ALTER TABLE `CatalogSyncLock`
ADD CONSTRAINT `CatalogSyncLock_activeSyncRunId_fkey`
FOREIGN KEY (`activeSyncRunId`) REFERENCES `CatalogSyncRun`(`id`)
ON DELETE SET NULL ON UPDATE CASCADE;
