import { route as falRoute } from "@fal-ai/server-proxy/nextjs";
import { NextRequest, NextResponse } from "next/server";

const getErrorDetails = (err: unknown) => {
  const anyErr = err as { cause?: unknown; code?: unknown; hostname?: unknown };
  const cause = anyErr?.cause as { code?: unknown; hostname?: unknown } | undefined;
  return {
    code:
      (cause?.code ?? anyErr?.code) && typeof (cause?.code ?? anyErr?.code) === "string"
        ? ((cause?.code ?? anyErr?.code) as string)
        : undefined,
    hostname:
      (cause?.hostname ?? anyErr?.hostname) &&
      typeof (cause?.hostname ?? anyErr?.hostname) === "string"
        ? ((cause?.hostname ?? anyErr?.hostname) as string)
        : undefined,
  };
};

export const GET = falRoute.GET;
export const PUT = async (req: NextRequest) => {
  try {
    return await falRoute.PUT(req);
  } catch (err) {
    const { code, hostname } = getErrorDetails(err);
    if (code === "ENOTFOUND" && hostname) {
      return NextResponse.json(
        {
          error: `DNS lookup failed for ${hostname}. This is a network/DNS issue (not an API key issue).`,
          details: { code, hostname },
        },
        { status: 502 },
      );
    }
    return NextResponse.json(
      {
        error: "Failed to reach fal.ai from the server.",
        details: { code, hostname },
      },
      { status: 502 },
    );
  }
};
export const POST = async (req: NextRequest) => {
  try {
    return await falRoute.POST(req);
  } catch (err) {
    const { code, hostname } = getErrorDetails(err);
    if (code === "ENOTFOUND" && hostname) {
      return NextResponse.json(
        {
          error: `DNS lookup failed for ${hostname}. This is a network/DNS issue (not an API key issue).`,
          details: { code, hostname },
        },
        { status: 502 },
      );
    }
    return NextResponse.json(
      {
        error: "Failed to reach fal.ai from the server.",
        details: { code, hostname },
      },
      { status: 502 },
    );
  }
};
