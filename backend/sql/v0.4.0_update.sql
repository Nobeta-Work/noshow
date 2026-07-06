-- v0.4.0: 对齐生产数据库结构
-- 在 01_schema.sql 和 02_seed_admin.sql 基础上执行

USE faramita;

-- ============================================================
-- 1. gallery_image 变更
-- ============================================================

-- 1a. width/height 设为 NOT NULL（先填充 NULL 值）
UPDATE gallery_image SET width = 0 WHERE width IS NULL;
UPDATE gallery_image SET height = 0 WHERE height IS NULL;
ALTER TABLE gallery_image
    MODIFY COLUMN width INT NOT NULL,
    MODIFY COLUMN height INT NOT NULL;

-- 1b. display_name 改为 nullable
ALTER TABLE gallery_image
    MODIFY COLUMN display_name VARCHAR(255) NULL;

-- 1c. content_type 扩到 120
ALTER TABLE gallery_image
    MODIFY COLUMN content_type VARCHAR(120) NOT NULL;

-- 1d. storage_key 加唯一索引
ALTER TABLE gallery_image
    ADD UNIQUE KEY uk_gallery_image_storage_key (storage_key);

-- 1e. uploaded_at 加索引
ALTER TABLE gallery_image
    ADD KEY idx_gallery_image_uploaded_at (uploaded_at);

-- ============================================================
-- 2. stored_file 变更
-- ============================================================

-- 2a. extension 设为 NOT NULL（先填充 NULL 值）
UPDATE stored_file SET extension = '' WHERE extension IS NULL;
ALTER TABLE stored_file
    MODIFY COLUMN extension VARCHAR(20) NOT NULL;

-- 2b. content_type 扩到 120
ALTER TABLE stored_file
    MODIFY COLUMN content_type VARCHAR(120) NOT NULL;

-- 2c. storage_key 加唯一索引
ALTER TABLE stored_file
    ADD UNIQUE KEY uk_stored_file_storage_key (storage_key);

-- 2d. uploaded_at 加索引
ALTER TABLE stored_file
    ADD KEY idx_stored_file_uploaded_at (uploaded_at);

-- ============================================================
-- 3. guide_project 变更
-- ============================================================

-- 3a. main_action_type 缩为 20 且 NOT NULL
ALTER TABLE guide_project
    MODIFY COLUMN main_action_type VARCHAR(20) NOT NULL;

-- 3b. main_link_label 改为 NOT NULL
ALTER TABLE guide_project
    MODIFY COLUMN main_link_label VARCHAR(100) NOT NULL;

-- 3c. created_by 加索引
ALTER TABLE guide_project
    ADD KEY idx_guide_project_created_by (created_by);

-- 3d. updated_by 加索引
ALTER TABLE guide_project
    ADD KEY idx_guide_project_updated_by (updated_by);

-- ============================================================
-- 4. admin_user — 已对齐，无需变更
-- ============================================================