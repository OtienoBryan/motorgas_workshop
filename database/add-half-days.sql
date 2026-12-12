-- For databases where work-calendar-tables.sql was run before half days were added.
-- Adds the half_days column and the company default (Saturday = half day).

ALTER TABLE `staff_rest_days`
  ADD COLUMN `half_days` VARCHAR(20) NOT NULL DEFAULT '' AFTER `rest_days`;

INSERT IGNORE INTO `hr_settings` (`setting_key`, `setting_value`) VALUES ('default_half_days', '6');
