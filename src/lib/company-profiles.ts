export type CompanyProfile = {
  id: string;
  name: string;
  aliases: string[];
  country: string;
  headquarters?: string;
  website?: string;
  description?: string;
  sector?: string;
  industry?: string;
  isin?: string;
  nseSymbol?: string;
  bseCode?: string;
};

export const COMPANY_PROFILES: CompanyProfile[] = [
  {
    id: "samvardhana-motherson-international",
    name: "Samvardhana Motherson International Limited",
    aliases: [
      "Samvardhana Motherson International Ltd",
      "SMIL",
      "Motherson",
      "Motherson Sumi Systems Limited",
      "Motherson Sumi Systems Ltd",
      "MSSL",
      "Samvardhana Motherson",
    ],
    country: "India",
    headquarters: "Noida, Uttar Pradesh, India",
    website: "https://www.motherson.com/",
    sector: "Consumer Discretionary",
    industry: "Auto Parts",
    isin: "INE775A01035",
    nseSymbol: "MOTHERSON",
  },
];

const normalize = (value: string) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const findCompanyById = (id: string) => {
  const normalizedId = normalize(id).replace(/\s+/g, "-");
  return (
    COMPANY_PROFILES.find((c) => c.id === id) ??
    COMPANY_PROFILES.find((c) => c.id === normalizedId)
  );
};

export const searchCompanies = (query: string) => {
  const q = normalize(query);
  if (!q) return [];
  return COMPANY_PROFILES.filter((c) => {
    const haystack = [c.name, c.id, c.isin, c.nseSymbol, c.bseCode, ...c.aliases]
      .filter(Boolean)
      .join(" ");
    return normalize(haystack).includes(q);
  });
};
