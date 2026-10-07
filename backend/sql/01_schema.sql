CREATE DATABASE IF NOT EXISTS noshow
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE noshow;

CREATE TABLE IF NOT EXISTS admin_user (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(64) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_admin_user_username (username)
);

CREATE TABLE IF NOT EXISTS gallery_image (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    original_filename VARCHAR(255) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    width INT,
    height INT,
    storage_key VARCHAR(500) NOT NULL,
    uploaded_by BIGINT NOT NULL,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_gallery_image_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES admin_user (id)
);

CREATE TABLE IF NOT EXISTS stored_file (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    original_filename VARCHAR(255) NOT NULL,
    extension VARCHAR(20),
    content_type VARCHAR(100) NOT NULL,
    file_size BIGINT NOT NULL,
    storage_key VARCHAR(500) NOT NULL,
    uploaded_by BIGINT NOT NULL,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_stored_file_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES admin_user (id)
);

CREATE TABLE IF NOT EXISTS guide_project (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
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
    UNIQUE KEY uk_guide_project_slug (slug),
    KEY idx_guide_project_status_sort_order (status, sort_order, updated_at),
    CONSTRAINT chk_guide_project_status CHECK (status IN ('DRAFT', 'PUBLISH', 'REDIRECT')),
    CONSTRAINT fk_guide_project_created_by FOREIGN KEY (created_by) REFERENCES admin_user (id),
    CONSTRAINT fk_guide_project_updated_by FOREIGN KEY (updated_by) REFERENCES admin_user (id)
);

-- Bind a verified Para Auth (issuer, sub) to an existing local administrator.
CREATE TABLE IF NOT EXISTS admin_sso_identity (
    issuer VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    subject VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    admin_id BIGINT NOT NULL,
    PRIMARY KEY (issuer, subject),
    CONSTRAINT fk_admin_sso_identity_admin FOREIGN KEY (admin_id) REFERENCES admin_user (id)
);
