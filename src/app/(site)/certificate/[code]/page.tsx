import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { formatDate, PROGRAM_TYPE_LABEL } from "@/lib/utils";
import QRCode from "qrcode";
import { Award, BadgeCheck } from "lucide-react";
import { LogoMark } from "@/components/logo";
import { getUser } from "@/lib/auth";
import { ShareBar } from "./share-bar";

const findCert = (code: string) =>
  db.certificate.findUnique({
    where: { code: decodeURIComponent(code).toUpperCase() },
    include: {
      user: { select: { name: true, institution: true } },
      program: { select: { title: true, type: true, durationText: true, startDate: true, endDate: true, instructor: { select: { name: true } } } },
    },
  });

export async function generateMetadata(props: PageProps<"/certificate/[code]">): Promise<Metadata> {
  const cert = await findCert((await props.params).code);
  if (!cert) return { title: "Certificate" };
  const title = `${cert.user.name} · ${cert.program.title}`;
  const description = `Verified certificate of completion issued by CodeSprint Labs (ID ${cert.code}).`;
  return { title, description, openGraph: { title, description, type: "website" }, twitter: { card: "summary_large_image", title, description } };
}

export default async function CertificatePage(props: PageProps<"/certificate/[code]">) {
  const { code } = await props.params;
  const [cert, viewer] = await Promise.all([findCert(code), getUser()]);
  if (!cert) redirect(`/verify?invalid=${encodeURIComponent(code)}`);
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  const certUrl = `${appUrl}/certificate/${cert.code}`;
  const qrSvg = await QRCode.toString(certUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#050505", light: "#00000000" } });

  return (
    <div className="container-x py-10">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 rounded-full border border-ok/20 bg-ok-soft px-4 py-2 text-sm font-semibold text-ok"><BadgeCheck className="size-4" />Verified: this certificate was issued by CodeSprint Labs</p>
        <ShareBar url={certUrl} code={cert.code} program={cert.program.title} issuedAt={cert.issuedAt.toISOString()} owner={viewer?.id === cert.userId} />
      </div>
      <article className="relative mx-auto aspect-[1.414] w-full max-w-4xl overflow-hidden rounded-2xl bg-card p-[6%] text-center shadow-[var(--shadow-lift)] ring-1 ring-black/10 print:shadow-none">
        <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-ink" />
        <div className="pointer-events-none absolute inset-5 rounded-lg border border-dashed border-ink/25" />
        <div className="pointer-events-none absolute inset-x-[30%] top-3 h-1.5 rounded-b-full bg-lime" />
        <div className="relative flex h-full flex-col items-center justify-between">
          <div>
            <p className="flex items-center justify-center gap-2.5 text-sm font-bold tracking-[-0.01em]"><LogoMark className="size-7" />CodeSprint Labs</p>
            <h1 className="mt-4 text-[clamp(1.5rem,4vw,2.75rem)] leading-none font-bold tracking-[-0.035em]">Certificate of <span className="serif-italic font-normal">Completion</span></h1>
          </div>
          <div>
            <p className="text-ink-soft">This is to certify that</p>
            <p className="serif-italic mt-2 border-b-2 border-ink/20 px-8 pb-1 text-[clamp(1.8rem,5.5vw,3.6rem)] leading-tight">{cert.user.name}</p>
            {cert.user.institution && <p className="mt-2 text-sm text-ink-soft">{cert.user.institution}</p>}
            <p className="mt-4 text-ink-soft">has successfully completed the {PROGRAM_TYPE_LABEL[cert.program.type]}</p>
            <p className="mt-1 text-[clamp(1.1rem,2.5vw,1.6rem)] font-semibold">{cert.program.title}</p>
            {cert.program.durationText && <p className="mt-1 text-sm text-muted">{cert.program.durationText}</p>}
          </div>
          <div className="flex w-full items-end justify-between text-left text-xs text-ink-soft">
            <div className="flex items-end gap-3">
              <div className="size-[clamp(2.75rem,8vw,4.75rem)] shrink-0 [&_svg]:size-full" title="Scan to verify" dangerouslySetInnerHTML={{ __html: qrSvg }} />
              <div>
                <p>Issued {formatDate(cert.issuedAt)}</p>
                <p className="mt-1 font-mono">ID: {cert.code}</p>
                <p className="mt-1">Scan or visit {appUrl.replace(/^https?:\/\//, "")}/verify</p>
              </div>
            </div>
            <div className="hidden flex-col items-center sm:flex">
              <span className="grid size-[clamp(3rem,8vw,5rem)] place-items-center rounded-full bg-lime text-ink ring-4 ring-ink">
                <Award className="size-1/2" />
              </span>
            </div>
            <div className="text-right">
              <p className="border-t border-ink/60 pt-1 font-semibold text-ink">{cert.program.instructor?.name ?? "CodeSprint Labs"}</p>
              <p>{cert.program.instructor ? "Instructor" : "Program team"}</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
