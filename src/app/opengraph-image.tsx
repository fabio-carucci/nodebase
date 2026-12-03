import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Nodebase: workflow automation with AI nodes. A Lab project by Fabio Carucci.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TEAL = "#275e6d";
const LIGHT = "#e2edf3";
const PEACH = "#efc59a";
const BROWN = "#7a4e43";

const FLOW = [
  { label: "Trigger", fill: "#ffffff" },
  { label: "HTTP request", fill: "#ffffff" },
  { label: "AI model", fill: PEACH },
];

export default async function OpengraphImage() {
  // Satori reads only TTF, OTF and WOFF: the next/font files are WOFF2.
  const [headline, text, logo] = await Promise.all([
    readFile(join(process.cwd(), "src/app/fonts/MozillaHeadline-SemiBold.ttf")),
    readFile(join(process.cwd(), "src/app/fonts/MozillaText-Regular.ttf")),
    readFile(join(process.cwd(), "public/logo.svg")),
  ]);
  const logoSrc = `data:image/svg+xml;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: LIGHT,
        color: TEAL,
        fontFamily: "Mozilla Text",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          {/* biome-ignore lint/performance/noImgElement: Satori renders plain img only */}
          <img src={logoSrc} width={72} height={72} alt="" />
          <span style={{ fontFamily: "Mozilla Headline", fontSize: 44 }}>
            Nodebase
          </span>
        </div>
        <span style={{ fontSize: 26, color: BROWN }}>
          A Lab project by Fabio Carucci
        </span>
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Mozilla Headline",
          fontSize: 68,
          lineHeight: 1.08,
          maxWidth: 940,
        }}
      >
        Automate work with triggers, HTTP calls and AI models
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        {FLOW.map((node, i) => (
          <div
            key={node.label}
            style={{ display: "flex", alignItems: "center" }}
          >
            {i > 0 && (
              <div style={{ width: 56, height: 3, background: TEAL }} />
            )}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "14px 22px",
                borderRadius: 14,
                border: `3px solid ${TEAL}`,
                background: node.fill,
                fontSize: 26,
              }}
            >
              {node.label}
            </div>
          </div>
        ))}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Mozilla Headline", data: headline, weight: 600 },
        { name: "Mozilla Text", data: text, weight: 400 },
      ],
    },
  );
}
