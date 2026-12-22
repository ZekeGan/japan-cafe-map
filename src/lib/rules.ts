// 前後端共用的輸入規則，只寫這一份。

export const isEmail = (value: string) =>
  value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

/** 至少 8 字元，含大寫、小寫，以及數字或特殊符號 */
export const isStrongPassword = (value: string) =>
  value.length >= 8 &&
  value.length <= 200 &&
  /[A-Z]/.test(value) &&
  /[a-z]/.test(value) &&
  /[0-9!@#$%^&*]/.test(value)

/** 舊網址使用的資料庫編號（24 個十六進位字元） */
export const isLegacyId = (value: string) => /^[a-f\d]{24}$/i.test(value)

/** Google 的店家編號 */
export const isPlaceId = (value: string) =>
  /^[\w-]{10,300}$/.test(value) && !isLegacyId(value)
