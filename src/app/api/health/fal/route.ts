import { NextResponse } from "next/server";
import dns from "node:dns/promises";

export const GET = async () => {
  const hasFalKey = Boolean(process.env.FAL_KEY);

  let dnsAddress: string | undefined;
  let dnsFamily: number | undefined;
  let dnsError: string | undefined;

  try {
    const res = await dns.lookup("queue.fal.run");
    dnsAddress = res.address;
    dnsFamily = res.family;
  } catch (err) {
    const anyErr = err as { code?: unknown; message?: unknown };
    dnsError =
      typeof anyErr?.code === "string"
        ? anyErr.code
        : typeof anyErr?.message === "string"
          ? anyErr.message
          : "Unknown DNS error";
  }

  let fetchStatus: number | undefined;
  let fetchOk: boolean | undefined;
  let fetchError: string | undefined;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch("https://queue.fal.run/", {
      method: "HEAD",
      signal: controller.signal,
    });
    clearTimeout(timeout);
    fetchStatus = res.status;
    fetchOk = res.ok;
  } catch (err) {
    const anyErr = err as { code?: unknown; message?: unknown; cause?: unknown };
    const cause = anyErr?.cause as { code?: unknown; message?: unknown } | undefined;
    fetchError =
      typeof cause?.code === "string"
        ? cause.code
        : typeof anyErr?.code === "string"
          ? anyErr.code
          : typeof cause?.message === "string"
            ? cause.message
            : typeof anyErr?.message === "string"
              ? anyErr.message
              : "Unknown fetch error";
  }

  return NextResponse.json({
    hasFalKey,
    dns: { address: dnsAddress, family: dnsFamily, error: dnsError },
    fetch: { ok: fetchOk, status: fetchStatus, error: fetchError },
  });
};
