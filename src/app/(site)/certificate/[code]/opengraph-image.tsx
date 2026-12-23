import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { PROGRAM_TYPE_LABEL } from "@/lib/utils";

export const alt = "CodeSprint Labs certificate of completion";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview shown when a learner shares their certificate link (LinkedIn, WhatsApp, X). */
export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  await connection(); // always render from live data, never at build time
  const { code } = await params;
  const cert = await db.certificate.findUnique({
    where: { code: decodeURIComponent(code).toUpperCase() },
    select: { code: true, user: { select: { name: true } }, program: { select: { title: true, type: true } } },
  });
  const name = cert?.user.name ?? "Certificate not found";
  const program = cert?.program.title ?? "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#050505", padding: 36 }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#f4f2eb", borderRadius: 28, padding: "56px 64px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: "#050505", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                  <path d="M9 7l-5 5 5 5" stroke="#c6ff2e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M13 8h7M13 12h5M13 16h3" stroke="#c6ff2e" strokeWidth="2.6" strokeLinecap="round" />
                </svg>
              </div>
              <span style={{ fontSize: 30, fontWeight: 700, color: "#050505" }}>CodeSprint Labs</span>
            </div>
            <span style={{ fontSize: 22, letterSpacing: 4, color: "#6b6a63", textTransform: "uppercase" }}>
              {cert ? `Verified ${PROGRAM_TYPE_LABEL[cert.program.type]}` : ""}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 30, color: "#6b6a63" }}>Certificate of completion awarded to</span>
            <span style={{ fontSize: 84, fontWeight: 800, letterSpacing: -3, color: "#050505", lineHeight: 1.05, marginTop: 8 }}>{name}</span>
            <div style={{ display: "flex", marginTop: 22 }}>
              <span style={{ fontSize: 36, fontWeight: 600, background: "#c6ff2e", color: "#050505", padding: "6px 18px", borderRadius: 12 }}>{program}</span>
            </div>
          </div>
          <span style={{ fontSize: 22, color: "#6b6a63", letterSpacing: 3 }}>ID {cert?.code ?? code}</span>
        </div>
      </div>
    ),
    size,
  );
}
