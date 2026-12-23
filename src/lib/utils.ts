export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function formatDate(d?: Date | string | null) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function toDateInput(d?: Date | null) {
  if (!d) return "";
  return new Date(d).toISOString().slice(0, 10);
}

export function certificateCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `CSL-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

export const PROGRAM_TYPE_LABEL = { WORKSHOP: "Workshop", FDP: "FDP", COURSE: "Course" } as const;
export const AUDIENCE_LABEL = { STUDENTS: "For students", FACULTY: "For faculty", ALL: "Students & faculty" } as const;
export const AUDIENCE_SHORT = { STUDENTS: "Students", FACULTY: "Faculty", ALL: "Students & faculty" } as const;
export const MODE_LABEL = { ONLINE: "Online", OFFLINE: "In person", HYBRID: "Hybrid", SELF_PACED: "Self-paced" } as const;
export const ROLE_LABEL = { STUDENT: "Student", FACULTY: "Faculty", INSTRUCTOR: "Instructor",
  COORDINATOR: "College coordinator", ADMIN: "Admin" } as const;

/** Turns a YouTube / Vimeo / Drive link into an embeddable URL, or null. */
export function embedUrl(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v") ?? u.pathname.split("/").pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname === "youtu.be") return `https://www.youtube-nocookie.com/embed${u.pathname}`;
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    if (u.hostname === "drive.google.com") {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      return m ? `https://drive.google.com/file/d/${m[1]}/preview` : null;
    }
    if (/\.pdf$/i.test(u.pathname) || /\.mp4$/i.test(u.pathname)) return url;
    return null;
  } catch {
    return null;
  }
}

export function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? "" : word.endsWith("z") ? "zes" : "s"}`;
}
