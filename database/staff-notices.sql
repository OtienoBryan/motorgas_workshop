-- Staff notice board (shown in the staff check-in app; posted by HR / admins).
CREATE TABLE IF NOT EXISTS staff_notices (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(150) NOT NULL,
  body        TEXT NOT NULL,
  priority    ENUM('normal','important') NOT NULL DEFAULT 'normal',
  station_id  INT NULL COMMENT 'NULL = all staff',
  pinned      TINYINT(1) NOT NULL DEFAULT 0,
  expires_on  DATE NULL COMMENT 'hidden from staff after this day',
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_by  INT NULL,
  created_at  DATETIME NOT NULL,
  updated_at  DATETIME NOT NULL,
  KEY idx_staff_notices_visible (is_active, station_id)
);

CREATE TABLE IF NOT EXISTS staff_notice_reads (
  notice_id INT NOT NULL,
  staff_id  INT NOT NULL,
  read_at   DATETIME NOT NULL,
  PRIMARY KEY (notice_id, staff_id),
  KEY idx_staff_notice_reads_staff (staff_id)
);
