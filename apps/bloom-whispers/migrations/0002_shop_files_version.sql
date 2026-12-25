-- Keep pre-version orders on their original delivery, including writes from
-- the previous application during rollout (a NULL version uses sample_files).
ALTER TABLE shop_orders ADD COLUMN files_version TEXT
    CHECK (files_version IN ('sample', 'v1', 'v2'));

UPDATE shop_orders SET files_version = CASE WHEN sample_files = 0 THEN 'v1' ELSE 'sample' END
WHERE files_version IS NULL;
