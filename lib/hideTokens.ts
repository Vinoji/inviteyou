/** An owner's secret edit token in an address or link — also inside a
 * WhatsApp or SMS link, where the "=" is percent-encoded. */
const TOKEN = /((?:edit)?token(?:=|%(?:25)*3D))[\w-]+/gi;

/** The same value with every owner token in it hidden, for anything that
 * leaves for another service (components/analytics/Analytics.tsx). */
export function hideTokens<T>(value: T): T {
  return value && JSON.parse(JSON.stringify(value).replace(TOKEN, "$1hidden"));
}
