-- Work calendar: public holidays + weekly days off.
-- Creates three NEW tables only; no existing table is changed.

-- Public holidays (one row per date).
CREATE TABLE IF NOT EXISTS `public_holidays` (
  `id`           INT(11)      NOT NULL AUTO_INCREMENT,
  `holiday_date` DATE         NOT NULL,
  `name`         VARCHAR(100) NOT NULL,
  `created_at`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_public_holidays_date` (`holiday_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Per-staff weekly schedule. Staff without a row use the company default (hr_settings).
-- Weekdays are comma-separated, 0 = Sunday … 6 = Saturday (e.g. '0' or '0,6').
-- rest_days: full days off ('' = none). half_days: half working days ('' = none).
-- A weekday must not appear in both.
CREATE TABLE IF NOT EXISTS `staff_rest_days` (
  `staff_id`   INT(11)     NOT NULL,
  `rest_days`  VARCHAR(20) NOT NULL DEFAULT '',
  `half_days`  VARCHAR(20) NOT NULL DEFAULT '',
  `updated_at` TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`staff_id`),
  CONSTRAINT `staff_rest_days_staff_fk` FOREIGN KEY (`staff_id`) REFERENCES `staff` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Simple key/value HR settings (company default rest days lives here).
CREATE TABLE IF NOT EXISTS `hr_settings` (
  `setting_key`   VARCHAR(100) NOT NULL,
  `setting_value` VARCHAR(500) NOT NULL DEFAULT '',
  `updated_at`    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Company default: Sunday off, Saturday a half day. Change it from the Work Calendar page.
INSERT IGNORE INTO `hr_settings` (`setting_key`, `setting_value`) VALUES
  ('default_rest_days', '0'),
  ('default_half_days', '6');
