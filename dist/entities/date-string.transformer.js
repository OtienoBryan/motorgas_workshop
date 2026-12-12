"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dateString = void 0;
const pad = (n) => String(n).padStart(2, '0');
exports.dateString = {
    to: (v) => v ?? null,
    from: (v) => v == null
        ? null
        : v instanceof Date
            ? `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`
            : String(v).slice(0, 10),
};
//# sourceMappingURL=date-string.transformer.js.map