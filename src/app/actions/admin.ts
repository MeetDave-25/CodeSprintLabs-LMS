"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireProgramAccess, requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { syncCompletion } from "@/lib/progress";

export type FormState = { error?: string; message?: string } | undefined;

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optional = (v: string) => (v === "" ? null : v);
const intOrNull = (v: string) => (v === "" ? null : Math.max(0, parseInt(v, 10) || 0));
const dateOrNull = (v: string) => (v ? new Date(`${v}T00:00:00`) : null);

// ───────────────────────── Programs ─────────────────────────

const ProgramSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters."),
  slug: z.string().regex(/^[a-z0-9-]*$/, "Slug can only use lowercase letters, numbers and dashes."),
  type: z.enum(["WORKSHOP", "FDP", "COURSE"]),
  audience: z.enum(["STUDENTS", "FACULTY", "ALL"]),
  mode: z.enum(["ONLINE", "OFFLINE", "HYBRID", "SELF_PACED"]),
  enrollMode: z.enum(["OPEN", "CODE", "APPROVAL"]),
});

export async function saveProgram(_: FormState, fd: FormData): Promise<FormState> {
  const id = s(fd, "id");
  const user = id ? (await requireProgramAccess(id)).user : await requireStaff();

  const parsed = ProgramSchema.safeParse({
    title: s(fd, "title"),
    slug: s(fd, "slug"),
    type: s(fd, "type"),
    audience: s(fd, "audience"),
    mode: s(fd, "mode"),
    enrollMode: s(fd, "enrollMode"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;

  const slug = d.slug || slugify(d.title);
  const clash = await db.program.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) return { error: `The URL slug "${slug}" is already used by another program.` };

  const accessCode = optional(s(fd, "accessCode").toUpperCase());
  if (d.enrollMode === "CODE" && !accessCode) return { error: "Set an access code, or choose another enrollment mode." };

  const data = {
    title: d.title,
    slug,
    type: d.type,
    audience: d.audience,
    mode: d.mode,
    enrollMode: d.enrollMode,
    accessCode,
    tagline: optional(s(fd, "tagline")),
    description: s(fd, "description"),
    level: optional(s(fd, "level")),
    durationText: optional(s(fd, "durationText")),
    startDate: dateOrNull(s(fd, "startDate")),
    endDate: dateOrNull(s(fd, "endDate")),
    certificateEnabled: fd.get("certificateEnabled") === "on",
    published: fd.get("published") === "on",
    // Only admins choose the instructor; instructors own what they create.
    instructorId: user.role === "ADMIN" ? optional(s(fd, "instructorId")) : user.id,
  };

  if (id) {
    await db.program.update({ where: { id }, data });
    revalidatePath("/admin/programs", "layout");
    revalidatePath(`/programs/${slug}`);
    return { message: "Saved." };
  }
  const created = await db.program.create({ data });
  redirect(`/admin/programs/${created.id}/content`);
}

export async function deleteProgram(fd: FormData) {
  await requireAdmin();
  await db.program.delete({ where: { id: s(fd, "id") } });
  revalidatePath("/admin/programs");
  redirect("/admin/programs");
}

export async function togglePublish(fd: FormData) {
  const { program } = await requireProgramAccess(s(fd, "id"));
  await db.program.update({ where: { id: program.id }, data: { published: !program.published } });
  revalidatePath("/admin", "layout");
}

// ───────────────────────── Modules & lessons ─────────────────────────

async function moduleAccess(moduleId: string) {
  const mod = await db.module.findUnique({ where: { id: moduleId } });
  if (!mod) throw new Error("Module not found");
  await requireProgramAccess(mod.programId);
  return mod;
}

async function lessonAccess(lessonId: string) {
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, include: { module: true } });
  if (!lesson) throw new Error("Lesson not found");
  await requireProgramAccess(lesson.module.programId);
  return lesson;
}

const contentPath = (programId: string) => `/admin/programs/${programId}/content`;

export async function addModule(fd: FormData) {
  const programId = s(fd, "programId");
  await requireProgramAccess(programId);
  const title = s(fd, "title") || "New module";
  const last = await db.module.findFirst({ where: { programId }, orderBy: { order: "desc" } });
  await db.module.create({ data: { programId, title, order: (last?.order ?? -1) + 1 } });
  revalidatePath(contentPath(programId));
}

export async function renameModule(fd: FormData) {
  const mod = await moduleAccess(s(fd, "id"));
  await db.module.update({ where: { id: mod.id }, data: { title: s(fd, "title") || mod.title } });
  revalidatePath(contentPath(mod.programId));
}

export async function deleteModule(fd: FormData) {
  const mod = await moduleAccess(s(fd, "id"));
  await db.module.delete({ where: { id: mod.id } });
  revalidatePath(contentPath(mod.programId));
}

export async function moveModule(fd: FormData) {
  const mod = await moduleAccess(s(fd, "id"));
  const siblings = await db.module.findMany({ where: { programId: mod.programId }, orderBy: { order: "asc" } });
  await reorder(siblings, mod.id, s(fd, "dir"), (id, order) => db.module.update({ where: { id }, data: { order } }));
  revalidatePath(contentPath(mod.programId));
}

async function reorder<T extends { id: string }>(
  items: T[],
  id: string,
  dir: string,
  write: (id: string, order: number) => Promise<unknown>,
) {
  const i = items.findIndex((x) => x.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= items.length) return;
  [items[i], items[j]] = [items[j], items[i]];
  await Promise.all(items.map((item, order) => write(item.id, order)));
}

const LessonSchema = z.object({
  title: z.string().min(1, "Give the lesson a title."),
  type: z.enum(["VIDEO", "PDF", "LINK", "TEXT", "CODE"]),
  url: z.union([z.literal(""), z.url("Enter a full link starting with https://")]),
});

export async function saveLesson(_: FormState, fd: FormData): Promise<FormState> {
  const id = s(fd, "id");
  const parsed = LessonSchema.safeParse({ title: s(fd, "title"), type: s(fd, "type"), url: s(fd, "url") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { title, type, url } = parsed.data;
  if ((type === "VIDEO" || type === "PDF" || type === "LINK") && !url) {
    return { error: "Add the link for this resource (YouTube, Google Drive, etc.)." };
  }
  const isCode = type === "CODE";
  const tests = isCode ? String(fd.get("tests") ?? "").replace(/\r\n/g, "\n").trim() : "";
  if (isCode && !tests) return { error: "Add at least one test for the coding challenge." };
  const data = {
    title, type, url: optional(url), body: s(fd, "body"), durationMin: intOrNull(s(fd, "durationMin")),
    language: isCode ? (s(fd, "language") === "python" ? "python" : "javascript") : null,
    starterCode: isCode ? String(fd.get("starterCode") ?? "").replace(/\r\n/g, "\n").slice(0, 20_000) : "",
    tests: tests.slice(0, 20_000),
  };

  if (id) {
    const lesson = await lessonAccess(id);
    await db.lesson.update({ where: { id }, data });
    revalidatePath(contentPath(lesson.module.programId));
    return { message: "Lesson saved." };
  }
  const mod = await moduleAccess(s(fd, "moduleId"));
  const last = await db.lesson.findFirst({ where: { moduleId: mod.id }, orderBy: { order: "desc" } });
  await db.lesson.create({ data: { ...data, moduleId: mod.id, order: (last?.order ?? -1) + 1 } });
  revalidatePath(contentPath(mod.programId));
  return { message: "Lesson added." };
}

export async function deleteLesson(fd: FormData) {
  const lesson = await lessonAccess(s(fd, "id"));
  await db.lesson.delete({ where: { id: lesson.id } });
  revalidatePath(contentPath(lesson.module.programId));
}

export async function moveLesson(fd: FormData) {
  const lesson = await lessonAccess(s(fd, "id"));
  const siblings = await db.lesson.findMany({ where: { moduleId: lesson.moduleId }, orderBy: { order: "asc" } });
  await reorder(siblings, lesson.id, s(fd, "dir"), (id, order) => db.lesson.update({ where: { id }, data: { order } }));
  revalidatePath(contentPath(lesson.module.programId));
}

// ───────────────────────── Quizzes ─────────────────────────

async function quizAccess(quizId: string) {
  const quiz = await db.quiz.findUnique({ where: { id: quizId } });
  if (!quiz) throw new Error("Quiz not found");
  await requireProgramAccess(quiz.programId);
  return quiz;
}

const quizPath = (programId: string, quizId?: string) =>
  `/admin/programs/${programId}/quizzes${quizId ? `/${quizId}` : ""}`;

export async function saveQuiz(_: FormState, fd: FormData): Promise<FormState> {
  const id = s(fd, "id");
  const title = s(fd, "title");
  if (title.length < 2) return { error: "Give the quiz a title." };
  const passPercent = Math.min(100, Math.max(0, parseInt(s(fd, "passPercent"), 10) || 0));
  const data = {
    title,
    description: s(fd, "description"),
    timeLimitMin: intOrNull(s(fd, "timeLimitMin")) || null,
    maxAttempts: Math.max(0, parseInt(s(fd, "maxAttempts"), 10) || 0),
    passPercent,
    shuffle: fd.get("shuffle") === "on",
    showAnswers: fd.get("showAnswers") === "on",
    published: fd.get("published") === "on",
  };

  if (id) {
    const quiz = await quizAccess(id);
    if (data.published) {
      const n = await db.question.count({ where: { quizId: id } });
      if (n === 0) return { error: "Add at least one question before publishing." };
    }
    await db.quiz.update({ where: { id }, data });
    revalidatePath(quizPath(quiz.programId), "layout");
    return { message: "Quiz settings saved." };
  }
  const programId = s(fd, "programId");
  await requireProgramAccess(programId);
  const last = await db.quiz.findFirst({ where: { programId }, orderBy: { order: "desc" } });
  const quiz = await db.quiz.create({
    data: { ...data, published: false, programId, order: (last?.order ?? -1) + 1 },
  });
  redirect(quizPath(programId, quiz.id));
}

export async function deleteQuiz(fd: FormData) {
  const quiz = await quizAccess(s(fd, "id"));
  await db.quiz.delete({ where: { id: quiz.id } });
  revalidatePath(quizPath(quiz.programId));
  redirect(quizPath(quiz.programId));
}

type DraftQuestion = {
  text: string;
  type: "SINGLE" | "MULTIPLE" | "TRUE_FALSE";
  points: number;
  explanation: string | null;
  options: { text: string; isCorrect: boolean }[];
};

function validateQuestion(q: DraftQuestion): string | null {
  if (!q.text) return "Question text is required.";
  if (q.options.length < 2) return "Add at least two options.";
  const correct = q.options.filter((o) => o.isCorrect).length;
  if (correct === 0) return "Mark the correct answer.";
  if (q.type !== "MULTIPLE" && correct > 1) return "Single-answer questions can have only one correct option.";
  return null;
}

export async function saveQuestion(_: FormState, fd: FormData): Promise<FormState> {
  const quiz = await quizAccess(s(fd, "quizId"));
  const id = s(fd, "id");
  const type = (["SINGLE", "MULTIPLE", "TRUE_FALSE"].includes(s(fd, "type")) ? s(fd, "type") : "SINGLE") as DraftQuestion["type"];
  const correct = new Set(fd.getAll("correct").map(String));

  let options: DraftQuestion["options"];
  if (type === "TRUE_FALSE") {
    options = [
      { text: "True", isCorrect: correct.has("0") },
      { text: "False", isCorrect: correct.has("1") },
    ];
  } else {
    options = fd
      .getAll("option")
      .map((v, i) => ({ text: String(v).trim(), isCorrect: correct.has(String(i)) }))
      .filter((o) => o.text !== "");
  }

  const draft: DraftQuestion = {
    text: s(fd, "text"),
    type,
    points: Math.max(1, parseInt(s(fd, "points"), 10) || 1),
    explanation: optional(s(fd, "explanation")),
    options,
  };
  const err = validateQuestion(draft);
  if (err) return { error: err };

  await db.$transaction(async (tx) => {
    const optionRows = draft.options.map((o, order) => ({ ...o, order }));
    if (id) {
      await tx.option.deleteMany({ where: { questionId: id } });
      await tx.question.update({
        where: { id, quizId: quiz.id },
        data: { text: draft.text, type, points: draft.points, explanation: draft.explanation, options: { create: optionRows } },
      });
    } else {
      const last = await tx.question.findFirst({ where: { quizId: quiz.id }, orderBy: { order: "desc" } });
      await tx.question.create({
        data: {
          quizId: quiz.id,
          text: draft.text,
          type,
          points: draft.points,
          explanation: draft.explanation,
          order: (last?.order ?? -1) + 1,
          options: { create: optionRows },
        },
      });
    }
  });
  revalidatePath(quizPath(quiz.programId, quiz.id));
  return { message: id ? "Question updated." : "Question added." };
}

export async function deleteQuestion(fd: FormData) {
  const quiz = await quizAccess(s(fd, "quizId"));
  await db.question.delete({ where: { id: s(fd, "id"), quizId: quiz.id } });
  revalidatePath(quizPath(quiz.programId, quiz.id));
}

/**
 * Bulk import. Format (blank line between questions):
 *   Q: Which keyword declares a constant in JS?
 *   - var
 *   * const        ← "*" marks a correct option (two or more "*" = multiple answer)
 *   - let
 *   E: const creates a read-only binding.   (optional explanation)
 *   P: 2                                      (optional points)
 */
export async function importQuestions(_: FormState, fd: FormData): Promise<FormState> {
  const quiz = await quizAccess(s(fd, "quizId"));
  const blocks = s(fd, "bulk").replace(/\r\n/g, "\n").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  if (blocks.length === 0) return { error: "Paste at least one question." };

  const drafts: DraftQuestion[] = [];
  for (const [i, block] of blocks.entries()) {
    const d: DraftQuestion = { text: "", type: "SINGLE", points: 1, explanation: null, options: [] };
    for (const line of block.split("\n").map((l) => l.trim())) {
      if (/^q[:.]/i.test(line)) d.text = line.slice(2).trim();
      else if (/^e[:.]/i.test(line)) d.explanation = line.slice(2).trim();
      else if (/^p[:.]/i.test(line)) d.points = Math.max(1, parseInt(line.slice(2), 10) || 1);
      else if (/^[*-]\s*/.test(line)) d.options.push({ text: line.replace(/^[*-]\s*/, ""), isCorrect: line.startsWith("*") });
      else if (!d.text) d.text = line;
    }
    const correct = d.options.filter((o) => o.isCorrect).length;
    if (correct > 1) d.type = "MULTIPLE";
    const tf = d.options.map((o) => o.text.toLowerCase()).join("|");
    if (tf === "true|false") d.type = "TRUE_FALSE";
    const err = validateQuestion(d);
    if (err) return { error: `Question ${i + 1}: ${err}` };
    drafts.push(d);
  }

  const last = await db.question.findFirst({ where: { quizId: quiz.id }, orderBy: { order: "desc" } });
  let order = (last?.order ?? -1) + 1;
  await db.$transaction(async (tx) => {
    for (const d of drafts) {
      await tx.question.create({
        data: {
          quizId: quiz.id,
          text: d.text,
          type: d.type,
          points: d.points,
          explanation: d.explanation,
          order: order++,
          options: { create: d.options.map((o, j) => ({ ...o, order: j })) },
        },
      });
    }
  });
  revalidatePath(quizPath(quiz.programId, quiz.id));
  return { message: `Imported ${drafts.length} question${drafts.length > 1 ? "s" : ""}.` };
}

// ───────────────────────── Enrollments ─────────────────────────

export async function setEnrollmentStatus(fd: FormData) {
  const enrollment = await db.enrollment.findUnique({ where: { id: s(fd, "id") } });
  if (!enrollment) return;
  await requireProgramAccess(enrollment.programId);
  const status = s(fd, "status");
  if (status === "REMOVE") {
    await db.enrollment.delete({ where: { id: enrollment.id } });
  } else if (status === "ACTIVE" || status === "REJECTED") {
    await db.enrollment.update({ where: { id: enrollment.id }, data: { status } });
    if (status === "ACTIVE") await syncCompletion(enrollment.userId, enrollment.programId);
  }
  revalidatePath("/admin", "layout");
}

export async function approveAllPending(fd: FormData) {
  const { program } = await requireProgramAccess(s(fd, "programId"));
  await db.enrollment.updateMany({ where: { programId: program.id, status: "PENDING" }, data: { status: "ACTIVE" } });
  revalidatePath("/admin", "layout");
}

export async function enrollByEmail(_: FormState, fd: FormData): Promise<FormState> {
  const { program } = await requireProgramAccess(s(fd, "programId"));
  const emails = [...new Set(s(fd, "emails").toLowerCase().split(/[\s,;]+/).filter(Boolean))];
  if (emails.length === 0) return { error: "Paste one or more email addresses." };
  const users = await db.user.findMany({ where: { email: { in: emails } }, select: { id: true, email: true } });
  for (const u of users) {
    await db.enrollment.upsert({
      where: { userId_programId: { userId: u.id, programId: program.id } },
      create: { userId: u.id, programId: program.id, status: "ACTIVE" },
      update: { status: "ACTIVE" },
    });
  }
  const found = new Set(users.map((u) => u.email));
  const missing = emails.filter((e) => !found.has(e));
  revalidatePath("/admin", "layout");
  return {
    message: `Enrolled ${users.length} learner${users.length === 1 ? "" : "s"}.` +
      (missing.length ? ` No account yet for: ${missing.join(", ")} (ask them to register first).` : ""),
  };
}

// ───────────────────────── Users ─────────────────────────

export async function setUserRole(fd: FormData) {
  const admin = await requireAdmin();
  const id = s(fd, "id");
  const role = s(fd, "role");
  if (id === admin.id) return; // can't change your own role (avoids locking everyone out)
  if (!["STUDENT", "FACULTY", "INSTRUCTOR", "COORDINATOR", "ADMIN"].includes(role)) return;
  const collegeId = s(fd, "collegeId");
  const college = collegeId ? await db.college.findUnique({ where: { id: collegeId } }) : null;
  if (role === "COORDINATOR" && !college) return; // a coordinator must belong to a college
  await db.user.update({
    where: { id },
    data: {
      role: role as "STUDENT",
      ...(fd.has("collegeId") && { collegeId: college?.id ?? null, ...(college && { institution: college.name }) }),
    },
  });
  revalidatePath("/admin/users");
}
