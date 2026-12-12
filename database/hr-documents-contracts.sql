-- Employee documents + contracts & probation tracking.
-- Creates two NEW tables only; no existing table is changed.

-- Files (ID copies, certificates, signed contracts, …). The file itself lives in Cloudinary as a
-- private ("authenticated") raw upload; it can only be opened through a short-lived signed link.
CREATE TABLE IF NOT EXISTS `employee_documents` (
  `id`            INT(11)      NOT NULL AUTO_INCREMENT,
  `staff_id`      INT(11)      NOT NULL,
  `doc_type`      VARCHAR(50)  NOT NULL,           -- national_id, kra_pin, sha, nssf, cv, certificate, contract, offer_letter, licence, medical, other
  `title`         VARCHAR(150) NOT NULL,
  `file_name`     VARCHAR(255) NOT NULL,           -- original file name
  `mime_type`     VARCHAR(100) NOT NULL,
  `size_bytes`    INT(11)      NOT NULL DEFAULT 0,
  `storage_id`    VARCHAR(255) NOT NULL,           -- Cloudinary public_id
  `expiry_date`   DATE         NULL,               -- e.g. driving licence, medical certificate
  `notes`         VARCHAR(500) NULL,
  `uploaded_by`   INT(11)      NULL,
  `created_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_employee_documents_staff` (`staff_id`),
  KEY `idx_employee_documents_expiry` (`expiry_date`),
  CONSTRAINT `employee_documents_staff_fk` FOREIGN KEY (`staff_id`) REFERENCES `staff` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Employment contracts (history kept: renewing adds a new row and marks the old one 'renewed').
CREATE TABLE IF NOT EXISTS `staff_contracts` (
  `id`                 INT(11)      NOT NULL AUTO_INCREMENT,
  `staff_id`           INT(11)      NOT NULL,
  `contract_type`      VARCHAR(30)  NOT NULL,          -- permanent, fixed_term, casual, internship
  `start_date`         DATE         NOT NULL,
  `end_date`           DATE         NULL,              -- NULL = open-ended (permanent)
  `probation_end_date` DATE         NULL,              -- NULL = no probation
  `probation_status`   VARCHAR(20)  NOT NULL DEFAULT 'none', -- none, in_progress, extended, confirmed, failed
  `status`             VARCHAR(20)  NOT NULL DEFAULT 'active', -- active, renewed, ended, terminated
  `notes`              VARCHAR(1000) NULL,
  `document_id`        INT(11)      NULL,              -- signed contract file, optional
  `created_by`         INT(11)      NULL,
  `created_at`         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`         TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_staff_contracts_staff` (`staff_id`),
  KEY `idx_staff_contracts_end` (`end_date`),
  CONSTRAINT `staff_contracts_staff_fk` FOREIGN KEY (`staff_id`) REFERENCES `staff` (`id`) ON DELETE CASCADE,
  CONSTRAINT `staff_contracts_document_fk` FOREIGN KEY (`document_id`) REFERENCES `employee_documents` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
