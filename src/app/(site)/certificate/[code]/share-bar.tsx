"use client";
import { useState } from "react";
import { Check, Download, Link2, MessageCircle } from "lucide-react";

/** LinkedIn's official "Add license or certification" deep link. */
function linkedInUrl(p: { name: string; issued: Date; url: string; code: string }) {
  const q = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: p.name,
    organizationName: "CodeSprint Labs",
    issueYear: String(p.issued.getFullYear()),
    issueMonth: String(p.issued.getMonth() + 1),
    certUrl: p.url,
    certId: p.code,
  });
  return `https://www.linkedin.com/profile/add?${q.toString()}`;
}

export function ShareBar({ url, code, program, issuedAt, owner }: { url: string; code: string; program: string; issuedAt: string; owner: boolean }) {
  const [copied, setCopied] = useState(false);
  const text = `I just earned my "${program}" certificate from CodeSprint Labs 🎓 Verify it here: ${url}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {owner && (
        <a href={linkedInUrl({ name: program, issued: new Date(issuedAt), url, code })} target="_blank" rel="noopener noreferrer"
          className="btn bg-[#0a66c2] text-white hover:bg-[#004182]">
          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" /></svg>
          Add to LinkedIn
        </a>
      )}
      {owner && (
        <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="btn-ghost">
          <MessageCircle className="size-4" />WhatsApp
        </a>
      )}
      <button className="btn-ghost" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }}>
        {copied ? <><Check className="size-4" />Copied</> : <><Link2 className="size-4" />Copy link</>}
      </button>
      <button className="btn-primary" onClick={() => window.print()}><Download className="size-4" />Save as PDF</button>
    </div>
  );
}
