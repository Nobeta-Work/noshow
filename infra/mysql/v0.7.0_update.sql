-- Noshow 0.6.0 -> 0.7.0 · run once on an existing database.
USE noshow;

-- Existing images were all publicly listed. Keep that state during migration.
ALTER TABLE gallery_image
    ADD COLUMN shown TINYINT(1) NOT NULL DEFAULT 1 AFTER display_name,
    ADD INDEX idx_gallery_image_shown_id (shown, id);

-- Only future uploads start outside the gallery. Direct /i/ links are unchanged.
ALTER TABLE gallery_image ALTER COLUMN shown SET DEFAULT 0;

CREATE TABLE gallery_image_tag (
    image_id BIGINT NOT NULL,
    tag VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    sort_order SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (image_id, tag),
    KEY idx_gallery_image_tag_lookup (tag, image_id),
    CONSTRAINT fk_gallery_image_tag_image
        FOREIGN KEY (image_id) REFERENCES gallery_image (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
