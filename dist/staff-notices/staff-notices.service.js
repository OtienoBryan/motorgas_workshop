"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var StaffNoticesService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaffNoticesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const luxon_1 = require("luxon");
const hr_access_1 = require("../auth/hr-access");
const nowNairobi = () => luxon_1.DateTime.now().setZone('Africa/Nairobi').toFormat('yyyy-MM-dd HH:mm:ss');
const todayNairobi = () => luxon_1.DateTime.now().setZone('Africa/Nairobi').toFormat('yyyy-MM-dd');
const NOTICE_COLUMNS = `
  n.id, n.title, n.body, n.priority, n.station_id, n.pinned, n.is_active,
  DATE_FORMAT(n.expires_on, '%Y-%m-%d') AS expires_on,
  DATE_FORMAT(n.created_at, '%Y-%m-%d %H:%i:%s') AS created_at,
  DATE_FORMAT(n.updated_at, '%Y-%m-%d %H:%i:%s') AS updated_at`;
const shape = (r) => ({ ...r, pinned: Number(r.pinned) === 1, is_active: Number(r.is_active) === 1 });
let StaffNoticesService = StaffNoticesService_1 = class StaffNoticesService {
    ds;
    log = new common_1.Logger(StaffNoticesService_1.name);
    constructor(ds) {
        this.ds = ds;
    }
    canManage(user) {
        return (0, hr_access_1.canViewHrRecords)(user);
    }
    assertManage(user) {
        if (!this.canManage(user))
            throw new common_1.ForbiddenException('Only HR and admins can manage the notice board');
    }
    async assertStation(stationId) {
        if (stationId == null)
            return;
        const rows = await this.ds.query('SELECT id FROM stations WHERE id = ? LIMIT 1', [stationId]);
        if (!rows.length)
            throw new common_1.BadRequestException('Selected station was not found');
    }
    async list(user) {
        this.assertManage(user);
        const rows = await this.ds.query(`SELECT ${NOTICE_COLUMNS},
              st.name AS station_name,
              TRIM(s.name) AS created_by_name,
              (SELECT COUNT(*) FROM staff_notice_reads r WHERE r.notice_id = n.id) AS read_count
         FROM staff_notices n
         LEFT JOIN stations st ON st.id = n.station_id
         LEFT JOIN staff s ON s.id = n.created_by
        ORDER BY n.pinned DESC, n.created_at DESC
        LIMIT 500`);
        const counts = await this.ds.query('SELECT station_id, COUNT(*) AS n FROM staff WHERE is_active = 1 GROUP BY station_id');
        const total = counts.reduce((a, c) => a + Number(c.n), 0);
        const byStation = new Map(counts.map((c) => [Number(c.station_id), Number(c.n)]));
        return rows.map((r) => ({
            ...shape(r),
            read_count: Number(r.read_count),
            audience_count: r.station_id == null ? total : byStation.get(Number(r.station_id)) ?? 0,
        }));
    }
    async create(dto, user) {
        this.assertManage(user);
        await this.assertStation(dto.station_id);
        const now = nowNairobi();
        const res = await this.ds.query(`INSERT INTO staff_notices (title, body, priority, station_id, pinned, expires_on, is_active, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            dto.title.trim(), dto.body.trim(), dto.priority ?? 'normal', dto.station_id ?? null,
            dto.pinned ? 1 : 0, dto.expires_on || null, dto.is_active === false ? 0 : 1,
            user?.sub ?? user?.id ?? null, now, now,
        ]);
        return { id: res.insertId };
    }
    async update(id, dto, user) {
        this.assertManage(user);
        const exists = await this.ds.query('SELECT id FROM staff_notices WHERE id = ?', [id]);
        if (!exists.length)
            throw new common_1.NotFoundException('Notice not found');
        if (dto.station_id !== undefined)
            await this.assertStation(dto.station_id);
        const sets = [];
        const vals = [];
        const put = (col, v) => { sets.push(`${col} = ?`); vals.push(v); };
        if (dto.title !== undefined)
            put('title', dto.title.trim());
        if (dto.body !== undefined)
            put('body', dto.body.trim());
        if (dto.priority !== undefined)
            put('priority', dto.priority);
        if (dto.station_id !== undefined)
            put('station_id', dto.station_id);
        if (dto.pinned !== undefined)
            put('pinned', dto.pinned ? 1 : 0);
        if (dto.expires_on !== undefined)
            put('expires_on', dto.expires_on || null);
        if (dto.is_active !== undefined)
            put('is_active', dto.is_active ? 1 : 0);
        if (!sets.length)
            return { id };
        put('updated_at', nowNairobi());
        await this.ds.query(`UPDATE staff_notices SET ${sets.join(', ')} WHERE id = ?`, [...vals, id]);
        return { id };
    }
    async remove(id, user) {
        this.assertManage(user);
        const res = await this.ds.query('DELETE FROM staff_notices WHERE id = ?', [id]);
        if (!res.affectedRows)
            throw new common_1.NotFoundException('Notice not found');
        await this.ds.query('DELETE FROM staff_notice_reads WHERE notice_id = ?', [id]);
    }
    visibleWhere = `n.is_active = 1
      AND (n.station_id IS NULL OR n.station_id = ?)
      AND (n.expires_on IS NULL OR n.expires_on >= ?)`;
    async forStaff(staffId, stationId) {
        const rows = await this.ds.query(`SELECT ${NOTICE_COLUMNS}, (r.staff_id IS NOT NULL) AS is_read
         FROM staff_notices n
         LEFT JOIN staff_notice_reads r ON r.notice_id = n.id AND r.staff_id = ?
        WHERE ${this.visibleWhere}
        ORDER BY n.pinned DESC, n.created_at DESC
        LIMIT 100`, [staffId, stationId ?? 0, todayNairobi()]);
        const notices = rows.map((r) => {
            const { is_active, station_id, ...rest } = shape(r);
            return { ...rest, for_station: station_id != null, is_read: Number(r.is_read) === 1 };
        });
        return { unread: notices.filter((n) => !n.is_read).length, notices };
    }
    async unreadCount(staffId, stationId) {
        try {
            const [row] = await this.ds.query(`SELECT COUNT(*) AS n
           FROM staff_notices n
           LEFT JOIN staff_notice_reads r ON r.notice_id = n.id AND r.staff_id = ?
          WHERE ${this.visibleWhere} AND r.staff_id IS NULL`, [staffId, stationId ?? 0, todayNairobi()]);
            return Number(row?.n ?? 0);
        }
        catch (e) {
            this.log.warn(`Notice count unavailable: ${e.message}`);
            return 0;
        }
    }
    async markAllRead(staffId, stationId) {
        await this.ds.query(`INSERT IGNORE INTO staff_notice_reads (notice_id, staff_id, read_at)
       SELECT n.id, ?, ? FROM staff_notices n WHERE ${this.visibleWhere}`, [staffId, nowNairobi(), stationId ?? 0, todayNairobi()]);
        return { unread: 0 };
    }
};
exports.StaffNoticesService = StaffNoticesService;
exports.StaffNoticesService = StaffNoticesService = StaffNoticesService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], StaffNoticesService);
//# sourceMappingURL=staff-notices.service.js.map