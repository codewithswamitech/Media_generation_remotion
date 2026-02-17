import { findCompanyById } from "@/lib/company-profiles";
import { NextRequest, NextResponse } from "next/server";

export const GET = (_req: NextRequest, ctx: { params: { id: string } }) => {
  const company = findCompanyById(ctx.params.id);
  if (!company) {
    return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }
  return NextResponse.json(company);
};
