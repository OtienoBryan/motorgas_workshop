-- Check-out photo for staff self check-in (the check-in photo already uses shifts.imageUrl).
-- Adds one nullable column; existing rows and the mobile app are unaffected.
ALTER TABLE `shifts`
  ADD COLUMN `checkoutImageUrl` VARCHAR(255) NULL DEFAULT NULL AFTER `checkoutLongitude`;
