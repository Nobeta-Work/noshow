-- Noshow 0.7.0 · fresh installation
CREATE DATABASE IF NOT EXISTS noshow
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE noshow;

CREATE TABLE admin_user (
    id BIGINT NOT NULL AUTO_INCREMENT,
    username VARCHAR(64) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_admin_user_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE gallery_image (
    id BIGINT NOT NULL AUTO_INCREMENT,
    original_filename VARCHAR(255) NOT NULL,
    display_name VARCHAR(255) NULL,
    shown TINYINT(1) NOT NULL DEFAULT 0,
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    width INT NOT NULL,
    height INT NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    uploaded_by BIGINT NOT NULL,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_gallery_image_storage_key (storage_key),
    KEY idx_gallery_image_shown_id (shown, id),
    KEY idx_gallery_image_uploaded_at (uploaded_at),
    CONSTRAINT fk_gallery_image_uploaded_by
        FOREIGN KEY (uploaded_by) REFERENCES admin_user (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE gallery_image_tag (
    image_id BIGINT NOT NULL,
    tag VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    sort_order SMALLINT UNSIGNED NOT NULL,
    PRIMARY KEY (image_id, tag),
    KEY idx_gallery_image_tag_lookup (tag, image_id),
    CONSTRAINT fk_gallery_image_tag_image
        FOREIGN KEY (image_id) REFERENCES gallery_image (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stored_file (
    id BIGINT NOT NULL AUTO_INCREMENT,
    original_filename VARCHAR(255) NOT NULL,
    extension VARCHAR(20) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    uploaded_by BIGINT NOT NULL,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_stored_file_storage_key (storage_key),
    KEY idx_stored_file_uploaded_at (uploaded_at),
    CONSTRAINT fk_stored_file_uploaded_by
        FOREIGN KEY (uploaded_by) REFERENCES admin_user (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE guide_project (
    id BIGINT NOT NULL AUTO_INCREMENT,
    slug VARCHAR(64) NOT NULL,
    title VARCHAR(100) NOT NULL,
    subtitle VARCHAR(120) NULL,
    description VARCHAR(300) NOT NULL,
    logo_url VARCHAR(500) NULL,
    main_url VARCHAR(500) NULL,
    main_label VARCHAR(100) NULL,
    sub_url VARCHAR(500) NULL,
    sub_label VARCHAR(100) NULL,
    markdown_content LONGTEXT NULL,
    status VARCHAR(20) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    created_by BIGINT NOT NULL,
    updated_by BIGINT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_guide_project_slug (slug),
    KEY idx_guide_project_status_sort_order (status, sort_order, updated_at),
    KEY idx_guide_project_created_by (created_by),
    KEY idx_guide_project_updated_by (updated_by),
    CONSTRAINT chk_guide_project_status CHECK (status IN ('DRAFT', 'PUBLISH', 'REDIRECT')),
    CONSTRAINT fk_guide_project_created_by
        FOREIGN KEY (created_by) REFERENCES admin_user (id),
    CONSTRAINT fk_guide_project_updated_by
        FOREIGN KEY (updated_by) REFERENCES admin_user (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bind a verified Para Auth (issuer, sub) to an existing local administrator.
CREATE TABLE IF NOT EXISTS admin_sso_identity (
    issuer VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    subject VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    admin_id BIGINT NOT NULL,
    PRIMARY KEY (issuer, subject),
    CONSTRAINT fk_admin_sso_identity_admin FOREIGN KEY (admin_id) REFERENCES admin_user (id)
);
