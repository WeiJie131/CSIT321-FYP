// Small flag pictures for the leaderboard. The country names are the ones
// users can pick on the Register page.

const COUNTRY_CODES = {
    Singapore: "sg",
    Australia: "au",
    Brunei: "bn",
    Cambodia: "kh",
    Canada: "ca",
    China: "cn",
    France: "fr",
    Germany: "de",
    India: "in",
    Indonesia: "id",
    Japan: "jp",
    Laos: "la",
    Malaysia: "my",
    Myanmar: "mm",
    "New Zealand": "nz",
    Philippines: "ph",
    "South Korea": "kr",
    Thailand: "th",
    "United Kingdom": "gb",
    "United States": "us",
    Vietnam: "vn"
};

const LOWERCASE_CODES = Object.fromEntries(
    Object.entries(COUNTRY_CODES).map(([name, code]) => [
        name.toLowerCase(),
        code
    ])
);

// "Singapore" -> flag picture URL. Returns null for "Other" or unknown.
export function getFlagUrl(country) {
    // Ignore extra spaces and capital letters, e.g. " singapore "
    const key = String(country || "").trim().toLowerCase();
    const code = LOWERCASE_CODES[key];

    return code ? `https://flagcdn.com/w40/${code}.png` : null;
}
