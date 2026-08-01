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
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    width INT NOT NULL,
    height INT NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    uploaded_by BIGINT NOT NULL,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_gallery_image_storage_key (storage_key),
    KEY idx_gallery_image_uploaded_at (uploaded_at),
    CONSTRAINT fk_gallery_image_uploaded_by
        FOREIGN KEY (uploaded_by) REFERENCES admin_user (id)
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
    markdown_content LONGTEXT NOT NULL,
    main_action_type VARCHAR(20) NOT NULL,
    main_external_url VARCHAR(500) NULL,
    main_file_id BIGINT NULL,
    main_link_label VARCHAR(100) NOT NULL,
    secondary_action_type VARCHAR(50) NULL,
    secondary_external_url VARCHAR(500) NULL,
    secondary_file_id BIGINT NULL,
    secondary_link_label VARCHAR(100) NULL,
    download_url VARCHAR(500) NULL,
    download_label VARCHAR(100) NULL,
    web_version_url VARCHAR(500) NULL,
    web_version_label VARCHAR(100) NULL,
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
    CONSTRAINT chk_guide_project_status CHECK (status IN ('DRAFT', 'PUBLISHED')),
    CONSTRAINT fk_guide_project_created_by
        FOREIGN KEY (created_by) REFERENCES admin_user (id),
    CONSTRAINT fk_guide_project_updated_by
        FOREIGN KEY (updated_by) REFERENCES admin_user (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
