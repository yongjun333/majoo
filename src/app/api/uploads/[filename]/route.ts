import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  const { env } = await getCloudflareContext({ async: true });
  const obj = await env.UPLOADS.get(filename);

  if (!obj) {
    return NextResponse.json({ error: "파일을 찾을 수 없어요." }, { status: 404 });
  }

  return new NextResponse(obj.body as ReadableStream, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType || "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
