// پیامک امتیاز با نام و نام خانوادگی کارمند شروع می‌شود، پس هر دو لازم‌اند
export const normalizeFullName = (value: string) =>
  value.trim().replace(/\s+/g, " ");

export const isCompleteName = (value: string) =>
  normalizeFullName(value).split(" ").length >= 2;

export const FULL_NAME_ERROR = "نام و نام خانوادگی را کامل وارد کنید";
export const FULL_NAME_HINT = "پیامک امتیاز با همین نام شروع می‌شود.";
