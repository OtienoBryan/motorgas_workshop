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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var SalesReportMailerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalesReportMailerService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const luxon_1 = require("luxon");
const sale_entity_1 = require("../entities/sale.entity");
const station_entity_1 = require("../entities/station.entity");
const TIMEZONE = 'Africa/Nairobi';
const emptyRow = (stationName) => ({
    stationName, cash: 0, card: 0, mpesa: 0, credit: 0, other: 0, quantity: 0, total: 0, saleCount: 0,
});
const money = (n) => n.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let SalesReportMailerService = SalesReportMailerService_1 = class SalesReportMailerService {
    saleRepo;
    stationRepo;
    logger = new common_1.Logger(SalesReportMailerService_1.name);
    constructor(saleRepo, stationRepo) {
        this.saleRepo = saleRepo;
        this.stationRepo = stationRepo;
    }
    async handleDailyCron() {
        if (process.env.SALES_REPORT_CRON_ENABLED === 'false') {
            this.logger.log('Daily sales summary email skipped (SALES_REPORT_CRON_ENABLED=false)');
            return;
        }
        try {
            const result = await this.sendSummaryEmail();
            this.logger.log(`Daily sales summary email sent to ${result.recipients.join(', ')}`);
        }
        catch (err) {
            this.logger.error(`Daily sales summary email failed: ${err.message}`, err.stack);
        }
    }
    async sendSummaryEmail() {
        const recipients = (process.env.SALES_REPORT_RECIPIENTS || '')
            .split(',')
            .map((r) => r.trim())
            .filter(Boolean);
        if (recipients.length === 0) {
            throw new Error('SALES_REPORT_RECIPIENTS is not set');
        }
        const now = luxon_1.DateTime.now().setZone(TIMEZONE);
        const today = now.startOf('day');
        const yesterday = today.minus({ days: 1 });
        const dayStart = yesterday.set({ hour: 7 });
        const nightStart = yesterday.set({ hour: 19 });
        const dayEnd = today.set({ hour: 7 });
        const fmt = (d) => d.toFormat('d LLL, h:mm a');
        const stations = await this.stationRepo.find({ order: { name: 'ASC' } });
        const shift1 = await this.summarise(stations, dayStart, nightStart, `Shift 1 (Day) — ${fmt(dayStart)} to ${fmt(nightStart)}`);
        const shift2 = await this.summarise(stations, nightStart, dayEnd, `Shift 2 (Night) — ${fmt(nightStart)} to ${fmt(dayEnd)}`);
        const fullDay = await this.summarise(stations, dayStart, dayEnd, `Full day total — ${fmt(dayStart)} to ${fmt(dayEnd)}`);
        const subject = `Sales Summary Report — ${yesterday.toFormat('cccc, d LLL yyyy')}`;
        const html = this.renderHtml(subject, [shift1, shift2, fullDay], now);
        await this.sendEmail(recipients, subject, html);
        return { recipients, subject };
    }
    async summarise(stations, start, endExclusive, label) {
        const raw = await this.saleRepo
            .createQueryBuilder('s')
            .select('s.station_id', 'stationId')
            .addSelect('s.payment_method', 'paymentMethod')
            .addSelect('COALESCE(SUM(s.quantity), 0)', 'quantity')
            .addSelect('COALESCE(SUM(s.total_amount), 0)', 'total')
            .addSelect('COUNT(*)', 'saleCount')
            .where('s.sale_date >= :start AND s.sale_date < :end', {
            start: start.toFormat('yyyy-LL-dd HH:mm:ss'),
            end: endExclusive.toFormat('yyyy-LL-dd HH:mm:ss'),
        })
            .groupBy('s.station_id')
            .addGroupBy('s.payment_method')
            .getRawMany();
        const byStation = new Map();
        for (const st of stations)
            byStation.set(st.id, emptyRow(st.name));
        for (const r of raw) {
            const id = Number(r.stationId);
            const row = byStation.get(id) ?? emptyRow(`Station #${id}`);
            const amount = Number(r.total);
            switch (r.paymentMethod) {
                case 'CASH':
                    row.cash += amount;
                    break;
                case 'CARD':
                    row.card += amount;
                    break;
                case 'MPESA':
                    row.mpesa += amount;
                    break;
                case 'CREDIT':
                    row.credit += amount;
                    break;
                default:
                    row.other += amount;
                    break;
            }
            row.quantity += Number(r.quantity);
            row.total += amount;
            row.saleCount += Number(r.saleCount);
            byStation.set(id, row);
        }
        const rows = Array.from(byStation.values()).sort((a, b) => b.total - a.total || a.stationName.localeCompare(b.stationName));
        const totals = rows.reduce((acc, r) => {
            acc.cash += r.cash;
            acc.card += r.card;
            acc.mpesa += r.mpesa;
            acc.credit += r.credit;
            acc.other += r.other;
            acc.quantity += r.quantity;
            acc.total += r.total;
            acc.saleCount += r.saleCount;
            return acc;
        }, emptyRow('TOTAL'));
        return { label, rows, totals };
    }
    renderHtml(title, periods, generatedAt) {
        const th = 'padding:6px 8px;border-bottom:2px solid #d1d5db;font-size:12px;color:#374151;';
        const td = 'padding:6px 8px;border-bottom:1px solid #e5e7eb;font-size:12px;';
        const num = 'text-align:right;white-space:nowrap;';
        const table = (p) => {
            const row = (r, bold = false) => `
        <tr style="${bold ? 'font-weight:bold;background:#f0fdf4;' : ''}">
          <td style="${td}">${escapeHtml(r.stationName)}</td>
          <td style="${td}${num}">${money(r.cash)}</td>
          <td style="${td}${num}">${money(r.card)}</td>
          <td style="${td}${num}">${money(r.mpesa)}</td>
          <td style="${td}${num}">${money(r.credit)}</td>
          <td style="${td}${num}">${money(r.other)}</td>
          <td style="${td}${num}">${money(r.quantity)}</td>
          <td style="${td}${num}">${money(r.total)}</td>
          <td style="${td}${num}">${r.saleCount}</td>
        </tr>`;
            return `
        <h3 style="font-size:14px;color:#166534;margin:24px 0 8px;">${escapeHtml(p.label)}</h3>
        <p style="font-size:13px;margin:0 0 8px;">
          Total sales: <strong>KES ${money(p.totals.total)}</strong> &nbsp;·&nbsp;
          Quantity: <strong>${money(p.totals.quantity)} L</strong> &nbsp;·&nbsp;
          Transactions: <strong>${p.totals.saleCount}</strong>
        </p>
        <table cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;">
          <thead><tr style="background:#f9fafb;">
            <th style="${th}text-align:left;">Station</th>
            <th style="${th}${num}">Cash</th>
            <th style="${th}${num}">Card</th>
            <th style="${th}${num}">Mpesa</th>
            <th style="${th}${num}">Credit</th>
            <th style="${th}${num}">Other</th>
            <th style="${th}${num}">Qty (L)</th>
            <th style="${th}${num}">Sales Value</th>
            <th style="${th}${num}">Sales</th>
          </tr></thead>
          <tbody>${p.rows.map((r) => row(r)).join('')}${row(p.totals, true)}</tbody>
        </table>`;
        };
        return `<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;color:#111827;max-width:900px;margin:0 auto;padding:16px;">
  <h2 style="color:#166534;margin:0 0 4px;">${escapeHtml(title)}</h2>
  <p style="font-size:12px;color:#6b7280;margin:0;">MotorGas Africa · generated ${generatedAt.toFormat('d LLL yyyy, HH:mm')} EAT</p>
  ${periods.map(table).join('')}
</body></html>`;
    }
    async sendEmail(to, subject, html) {
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey) {
            throw new Error('RESEND_API_KEY must be set to send email');
        }
        const from = process.env.MAIL_FROM || 'MotorGas Reports <onboarding@resend.dev>';
        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from, to, subject, html }),
        });
        if (!res.ok) {
            const body = await res.text().catch(() => '');
            throw new Error(`Resend API error ${res.status}: ${body}`);
        }
    }
};
exports.SalesReportMailerService = SalesReportMailerService;
__decorate([
    (0, schedule_1.Cron)('0 10 * * *', { name: 'daily-sales-summary-email', timeZone: TIMEZONE }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SalesReportMailerService.prototype, "handleDailyCron", null);
exports.SalesReportMailerService = SalesReportMailerService = SalesReportMailerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(sale_entity_1.Sale)),
    __param(1, (0, typeorm_1.InjectRepository)(station_entity_1.Station)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository])
], SalesReportMailerService);
//# sourceMappingURL=sales-report-mailer.service.js.map