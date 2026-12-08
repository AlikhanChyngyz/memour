import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";

export type Country = { code: CountryCode; name: string; dial: string; flag: string };

/** A country's flag emoji, built from its two-letter code. */
const flagOf = (code: string) =>
  String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));

const names = new Intl.DisplayNames(["en"], { type: "region" });

export const COUNTRIES: Country[] = getCountries()
  .map((code) => ({
    code,
    name: names.of(code) ?? code,
    dial: `+${getCountryCallingCode(code)}`,
    flag: flagOf(code),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

/** The country from the browser's language setting (en-GB -> GB), if it's a known one. */
export function guessCountry(): CountryCode | undefined {
  for (const lang of navigator.languages ?? [navigator.language]) {
    const region = new Intl.Locale(lang).maximize().region;
    if (region && COUNTRIES.some((c) => c.code === region)) return region as CountryCode;
  }
}
