USE noshow;

-- GUIDE v0.5.0 field consolidation.
-- PUBLISH keeps the former PUBLISHED behavior.
-- REDIRECT is public but opens main_url directly from the list page.

ALTER TABLE guide_project
    ADD COLUMN main_url VARCHAR(500) NULL AFTER logo_url,
    ADD COLUMN main_label VARCHAR(100) NULL AFTER main_url,
    ADD COLUMN sub_url VARCHAR(500) NULL AFTER main_label,
    ADD COLUMN sub_label VARCHAR(100) NULL AFTER sub_url;

ALTER TABLE guide_project
    DROP CHECK chk_guide_project_status;

UPDATE guide_project
SET
    main_url = COALESCE(NULLIF(TRIM(main_external_url), ''), NULLIF(TRIM(download_url), '')),
    main_label = COALESCE(NULLIF(TRIM(main_link_label), ''), NULLIF(TRIM(download_label), '')),
    sub_url = COALESCE(NULLIF(TRIM(secondary_external_url), ''), NULLIF(TRIM(web_version_url), '')),
    sub_label = COALESCE(NULLIF(TRIM(secondary_link_label), ''), NULLIF(TRIM(web_version_label), '')),
    status = CASE WHEN status = 'PUBLISHED' THEN 'PUBLISH' ELSE status END;

ALTER TABLE guide_project
    MODIFY COLUMN markdown_content LONGTEXT NULL,
    DROP COLUMN main_action_type,
    DROP COLUMN main_external_url,
    DROP COLUMN main_file_id,
    DROP COLUMN main_link_label,
    DROP COLUMN secondary_action_type,
    DROP COLUMN secondary_external_url,
    DROP COLUMN secondary_file_id,
    DROP COLUMN secondary_link_label,
    DROP COLUMN download_url,
    DROP COLUMN download_label,
    DROP COLUMN web_version_url,
    DROP COLUMN web_version_label,
    ADD CONSTRAINT chk_guide_project_status CHECK (status IN ('DRAFT', 'PUBLISH', 'REDIRECT'));
