USE noshow;

-- Bind a verified Para Auth (issuer, sub) to an existing local administrator.
CREATE TABLE IF NOT EXISTS admin_sso_identity (
    issuer VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    subject VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    admin_id BIGINT NOT NULL,
    PRIMARY KEY (issuer, subject),
    CONSTRAINT fk_admin_sso_identity_admin FOREIGN KEY (admin_id) REFERENCES admin_user (id)
);
