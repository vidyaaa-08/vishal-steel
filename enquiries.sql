CREATE DATABASE IF NOT EXISTS chameza_contact_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE chameza_contact_db;

CREATE TABLE IF NOT EXISTS enquiries (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    submission_token CHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    phone VARCHAR(10) NOT NULL,
    company VARCHAR(150) NULL,
    subject VARCHAR(200) NOT NULL,
    services TEXT NOT NULL,
    message TEXT NOT NULL,
    submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_enquiries_submission_token (submission_token),
    KEY idx_enquiries_submitted_at (submitted_at)
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
