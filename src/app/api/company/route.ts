import { findCompanyById, searchCompanies } from "@/lib/company-profiles";
import { NextRequest, NextResponse } from "next/server";

export const GET = (req: NextRequest) => {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? url.searchParams.get("query");
  const id = url.searchParams.get("id");
  const isin = url.searchParams.get("isin");

  if (id) {
    const company = findCompanyById(id);
    if (!company) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }
    return NextResponse.json(company);
  }

  if (isin) {
    const results = searchCompanies(isin);
    if (results.length === 0) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }
    if (results.length === 1) return NextResponse.json(results[0]);
    return NextResponse.json({ matches: results });
  }

  if (q) {
    return NextResponse.json({ matches: searchCompanies(q) });
  }

  return NextResponse.json(
    { error: "Provide ?q=, ?id=, or ?isin=" },
    { status: 400 },
  );
};
