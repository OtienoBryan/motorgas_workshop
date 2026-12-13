import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DateTime } from 'luxon';
import { canViewHrRecords, HrAuthUser } from '../auth/hr-access';
import { CreateStaffNoticeDto, UpdateStaffNoticeDto } from './staff-notices.dto';

const nowNairobi = () => DateTime.now().setZone('Africa/Nairobi').toFormat('yyyy-MM-dd HH:mm:ss');
const todayNairobi = () => DateTime.now().setZone('Africa/Nairobi').toFormat('yyyy-MM-dd');

/** Columns every list returns (dates as wall-clock strings, no timezone shifting). */
const NOTICE_COLUMNS = `
  n.id, n.title, n.body, n.priority, n.station_id, n.pinned, n.is_active,
  DATE_FORMAT(n.expires_on, '%Y-%m-%d') AS expires_on,
  DATE_FORMAT(n.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
  DATE_FORMAT(n.updated_at, '%Y-%m-%d %H:%i:%s') AS updated_at`;

type Row = Record<string, any>;
const shape = (r: Row): Row => ({ ...r, pinned: Number(r.pinned) === 1, is_active: Number(r.is_active) === 1 });

@Injectable()
export class StaffNoticesService {
  private readonly log = new Logger(StaffNoticesService.name);
  constructor(private readonly ds: DataSource) {}

  canManage(user?: HrAuthUser) {
    return canViewHrRecords(user);
  }

  private assertManage(user?: HrAuthUser) {
    if (!this.canManage(user)) throw new ForbiddenException('Only HR and admins can manage the notice board');
  }

  private async assertStation(stationId?: number | null) {
    if (stationId == null) return;
    const rows = await this.ds.query('SELECT id FROM stations WHERE id = ? LIMIT 1', [stationId]);
    if (!rows.length) throw new BadRequestException('Selected station was not found');
  }

  /* ── admin ── */

  async list(user: HrAuthUser) {
    this.assertManage(user);
    const rows: Row[] = await this.ds.query(
      `SELECT ${NOTICE_COLUMNS},
              st.name AS station_name,
              TRIM(s.name) AS created_by_name,
              (SELECT COUNT(*) FROM staff_notice_reads r WHERE r.notice_id = n.id) AS read_count
         FROM staff_notices n
         LEFT JOIN stations st ON st.id = n.station_id
         LEFT JOIN staff s ON s.id = n.created_by
        ORDER BY n.pinned DESC, n.created_at DESC
        LIMIT 500`,
    );
    // How many active staff each notice is meant for (all staff, or one station).
    const counts: Row[] = await this.ds.query(
      'SELECT station_id, COUNT(*) AS n FROM staff WHERE is_active = 1 GROUP BY station_id',
    );
    const total = counts.reduce((a, c) => a + Number(c.n), 0);
    const byStation = new Map(counts.map((c) => [Number(c.station_id), Number(c.n)]));
    return rows.map((r) => ({
      ...shape(r),
      read_count: Number(r.read_count),
      audience_count: r.station_id == null ? total : byStation.get(Number(r.station_id)) ?? 0,
    }));
  }

  async create(dto: CreateStaffNoticeDto, user: HrAuthUser & { sub?: number; id?: number }) {
    this.assertManage(user);
    await this.assertStation(dto.station_id);
    const now = nowNairobi();
    const res = await this.ds.query(
      `INSERT INTO staff_notices (title, body, priority, station_id, pinned, expires_on, is_active, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        dto.title.trim(), dto.body.trim(), dto.priority ?? 'normal', dto.station_id ?? null,
        dto.pinned ? 1 : 0, dto.expires_on || null, dto.is_active === false ? 0 : 1,
        user?.sub ?? user?.id ?? null, now, now,
      ],
    );
    return { id: res.insertId };
  }

  async update(id: number, dto: UpdateStaffNoticeDto, user: HrAuthUser) {
    this.assertManage(user);
    const exists = await this.ds.query('SELECT id FROM staff_notices WHERE id = ?', [id]);
    if (!exists.length) throw new NotFoundException('Notice not found');
    if (dto.station_id !== undefined) await this.assertStation(dto.station_id);

    const sets: string[] = [];
    const vals: unknown[] = [];
    const put = (col: string, v: unknown) => { sets.push(`${col} = ?`); vals.push(v); };
    if (dto.title !== undefined) put('title', dto.title.trim());
    if (dto.body !== undefined) put('body', dto.body.trim());
    if (dto.priority !== undefined) put('priority', dto.priority);
    if (dto.station_id !== undefined) put('station_id', dto.station_id);
    if (dto.pinned !== undefined) put('pinned', dto.pinned ? 1 : 0);
    if (dto.expires_on !== undefined) put('expires_on', dto.expires_on || null);
    if (dto.is_active !== undefined) put('is_active', dto.is_active ? 1 : 0);
    if (!sets.length) return { id };
    put('updated_at', nowNairobi());
    await this.ds.query(`UPDATE staff_notices SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]);
    return { id };
  }

  async remove(id: number, user: HrAuthUser) {
    this.assertManage(user);
    const res = await this.ds.query('DELETE FROM staff_notices WHERE id = ?', [id]);
    if (!res.affectedRows) throw new NotFoundException('Notice not found');
    await this.ds.query('DELETE FROM staff_notice_reads WHERE notice_id = ?', [id]);
  }

  /* ── staff (portal) ── */

  private visibleWhere = `n.is_active = 1
      AND (n.station_id IS NULL OR n.station_id = ?)
      AND (n.expires_on IS NULL OR n.expires_on >= ?)`;

  /** Notices this person can see, newest first (pinned on top), with a read flag. */
  async forStaff(staffId: number, stationId: number | null) {
    const rows: Row[] = await this.ds.query(
      `SELECT ${NOTICE_COLUMNS}, (r.staff_id IS NOT NULL) AS is_read
         FROM staff_notices n
         LEFT JOIN staff_notice_reads r ON r.notice_id = n.id AND r.staff_id = ?
        WHERE ${this.visibleWhere}
        ORDER BY n.pinned DESC, n.created_at DESC
        LIMIT 100`,
      [staffId, stationId ?? 0, todayNairobi()],
    );
    const notices = rows.map((r) => {
      const { is_active, station_id, ...rest } = shape(r);
      return { ...rest, for_station: station_id != null, is_read: Number(r.is_read) === 1 };
    });
    return { unread: notices.filter((n) => !n.is_read).length, notices };
  }

  /** Unread count for the home screen badge. 0 if the tables aren't there yet. */
  async unreadCount(staffId: number, stationId: number | null) {
    try {
      const [row] = await this.ds.query(
        `SELECT COUNT(*) AS n
           FROM staff_notices n
           LEFT JOIN staff_notice_reads r ON r.notice_id = n.id AND r.staff_id = ?
          WHERE ${this.visibleWhere} AND r.staff_id IS NULL`,
        [staffId, stationId ?? 0, todayNairobi()],
      );
      return Number(row?.n ?? 0);
    } catch (e) {
      this.log.warn(`Notice count unavailable: ${(e as Error).message}`);
      return 0;
    }
  }

  /** Mark everything this person can currently see as read. */
  async markAllRead(staffId: number, stationId: number | null) {
    await this.ds.query(
      `INSERT IGNORE INTO staff_notice_reads (notice_id, staff_id, read_at)
       SELECT n.id, ?, ? FROM staff_notices n WHERE ${this.visibleWhere}`,
      [staffId, nowNairobi(), stationId ?? 0, todayNairobi()],
    );
    return { unread: 0 };
  }
}
