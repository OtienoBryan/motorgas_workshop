-- Two-step leave approval: a leave is approved only after BOTH
--   1. an HR user (role = 'hr'), and
--   2. a management approver (staff id in LEAVE_APPROVER_IDS, default 30)
-- have approved it. Either can reject.
--
-- Adds nullable columns only; existing rows and the existing `approved_by` column are untouched.

ALTER TABLE `staff_leaves`
  ADD COLUMN `hr_approved_by`   INT(11)  NULL DEFAULT NULL AFTER `approved_by`,
  ADD COLUMN `hr_approved_at`   DATETIME NULL DEFAULT NULL AFTER `hr_approved_by`,
  ADD COLUMN `mgmt_approved_by` INT(11)  NULL DEFAULT NULL AFTER `hr_approved_at`,
  ADD COLUMN `mgmt_approved_at` DATETIME NULL DEFAULT NULL AFTER `mgmt_approved_by`,
  ADD CONSTRAINT `staff_leaves_hr_approver_fk`   FOREIGN KEY (`hr_approved_by`)   REFERENCES `staff` (`id`),
  ADD CONSTRAINT `staff_leaves_mgmt_approver_fk` FOREIGN KEY (`mgmt_approved_by`) REFERENCES `staff` (`id`);
