import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "csv-parse/sync";
import { ImageResponse } from "next/og";
import { imageSize, previewForPath, tagline } from "../../../lib/public/share-image";

// Read local assets once. This route sits outside the page proxy and never
// needs a public_jobs or companies query, even on a cold cache.
const csv = readFileSync(join(process.cwd(), "data/companies.csv"), "utf8");
const rows: { slug: string; name: string }[] = parse(csv, { columns: true, skip_empty_lines: true, trim: true });
const companies = new Map(rows.map(({ slug, name }) => [slug, name]));
const icon = readFileSync(join(process.cwd(), "app/icon.svg"), "base64");

function drawPreview(lines: string[]) {
  return new ImageResponse(
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      width: "100%", height: "100%", padding: "58px 76px",
      backgroundImage: "linear-gradient(155deg, #9db8ba 0%, #eef2ef 55%, #f3ead8 100%)",
      color: "#0f4b52",
    }}>
      <div style={{ display: "flex", alignItems: "center", fontSize: 53, letterSpacing: -1.2, WebkitTextStroke: "1.8px #0f4b52" }}>
        {/* ImageResponse needs a plain, embedded image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;base64,${icon}`} width={68} height={68} style={{ marginRight: 16 }} alt="" />
        rolesnipe
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        {lines.map((line, i) => {
          const color = i === lines.length - 1 ? "#0f4b52" : "#0e2a2e";
          // Allow extra room for wide letters in the bundled Geist font.
          const length = line.length + (line.match(/[WMwm]/g)?.length ?? 0)
            + (line.match(/[A-Z]/g)?.length ?? 0) * 0.4;
          const fontSize = Math.min(lines.length === 3 ? 84 : 112, Math.floor(2100 / length));
          return (
            <div key={i} style={{
              fontSize, lineHeight: 1.1, letterSpacing: "-0.02em", color,
              WebkitTextStroke: `${fontSize * 0.03}px ${color}`,
            }}>
              {line}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", color: "#0e2a2e", fontSize: 32, letterSpacing: -0.5 }}>
        <div style={{ width: 48, height: 8, borderRadius: 4, backgroundColor: "#f08a1c", marginRight: 18 }} />
        {tagline}
      </div>
    </div>,
    {
      ...imageSize,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" },
    },
  );
}

export async function GET(_request: Request, { params }: RouteContext<"/share/[...path]">) {
  const preview = previewForPath((await params).path, companies);
  return preview ? drawPreview(preview.lines) : new Response(null, { status: 404 });
}
