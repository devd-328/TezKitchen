/**
 * The sales day an order belongs to, such as "2026-12-23". It runs from 5 am to 5 am in Pakistan.
 * Pakistan is 5 hours ahead of UTC all year, so 5 am there is exactly midnight UTC, and the
 * sales day is simply the UTC date.
 */
export const salesDay = (time: Date) => time.toISOString().slice(0, 10);

export const salesDayStart = (time: Date) => new Date(salesDay(time));
