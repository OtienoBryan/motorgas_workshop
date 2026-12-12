import { ValueTransformer } from 'typeorm';

const pad = (n: number) => String(n).padStart(2, '0');

/** Keeps DATE columns as plain 'YYYY-MM-DD' strings (no timezone shifting). */
export const dateString: ValueTransformer = {
  to: (v?: string | null) => v ?? null,
  from: (v: string | Date | null) =>
    v == null
      ? null
      : v instanceof Date
        ? `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`
        : String(v).slice(0, 10),
};
