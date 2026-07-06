USE faramita;

INSERT INTO admin_user (
    username,
    password_hash,
    display_name,
    enabled
)
SELECT
    '377877931',
    '$2a$10$rs.Q3/VHo8UIutZMqUL.Xe7cKlrfUXIMqBVSG8U1WO80EGrJ5uPyS',
    'Chief Administrator',
    1
WHERE NOT EXISTS (
    SELECT 1
    FROM admin_user
    WHERE username = '377877931'
);
