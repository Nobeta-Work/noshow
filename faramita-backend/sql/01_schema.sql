CREATE DATABASE IF NOT EXISTS faramita
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE faramita;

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

CREATE TABLE IF NOT EXISTS guide_project (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    slug VARCHAR(64) NOT NULL,
    title VARCHAR(100) NOT NULL,
    subtitle VARCHAR(120) NULL,
    description VARCHAR(300) NOT NULL,
    logo_url VARCHAR(500) NULL,
    markdown_content LONGTEXT NOT NULL,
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
    UNIQUE KEY uk_guide_project_slug (slug),
    KEY idx_guide_project_status_sort_order (status, sort_order, updated_at),
    CONSTRAINT chk_guide_project_status CHECK (status IN ('DRAFT', 'PUBLISHED')),
    CONSTRAINT fk_guide_project_created_by FOREIGN KEY (created_by) REFERENCES admin_user (id),
    CONSTRAINT fk_guide_project_updated_by FOREIGN KEY (updated_by) REFERENCES admin_user (id)
);
