-- Audit any intentional full-catalog reduction that bypasses the size guard.
ALTER TABLE `CatalogSyncRun`
ADD COLUMN `allowLargeCatalogDrop` BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN `largeCatalogDropReason` VARCHAR(240) NULL;
