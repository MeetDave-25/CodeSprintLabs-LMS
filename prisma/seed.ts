// Demo data: npm run db:seed  (safe to re-run; it skips if data exists)
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function adapter() {
  const url = new URL(process.env.DIRECT_URL || process.env.DATABASE_URL || "");
  const isLocal = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("pgbouncer");
  return new PrismaPg({ connectionString: url.toString(), ssl: isLocal ? false : { rejectUnauthorized: false } });
}
const db = new PrismaClient({ adapter: adapter() });

async function main() {
  if (await db.program.count()) {
    console.log("Database already has programs. Skipping seed.");
    return;
  }
  const hash = await bcrypt.hash("password123", 10);
  const admin = await db.user.upsert({
    where: { email: "admin@codesprintlabs.com" },
    update: {},
    create: { name: "CodeSprint Admin", email: "admin@codesprintlabs.com", role: "ADMIN", passwordHash: hash },
  });
  const instructor = await db.user.upsert({
    where: { email: "instructor@codesprintlabs.com" },
    update: {},
    create: { name: "Riya Mehta", email: "instructor@codesprintlabs.com", role: "INSTRUCTOR", passwordHash: hash },
  });
  await db.user.upsert({
    where: { email: "student@example.com" },
    update: {},
    create: { name: "Aarav Patel", email: "student@example.com", role: "STUDENT", institution: "Demo Engineering College", passwordHash: hash },
  });
  await db.user.upsert({
    where: { email: "faculty@example.com" },
    update: {},
    create: { name: "Dr. Neha Shah", email: "faculty@example.com", role: "FACULTY", institution: "Demo Institute of Technology", passwordHash: hash },
  });

  await db.program.create({
    data: {
      slug: "web-dev-bootcamp-workshop",
      title: "2-Day Web Development Workshop",
      tagline: "Build and deploy your first responsive website with HTML, CSS and JavaScript.",
      description: "## What you'll learn\n- How the web works\n- Semantic HTML and modern CSS (Flexbox, Grid)\n- JavaScript basics and the DOM\n- Deploying a site for free\n\n**Who is this for?** Students with no prior web experience.",
      type: "WORKSHOP", audience: "STUDENTS", mode: "OFFLINE", level: "Beginner",
      durationText: "2 days · 6 hrs/day", startDate: new Date("2026-12-10"), endDate: new Date("2026-12-11"),
      enrollMode: "CODE", accessCode: "WEB-2026", published: true, instructorId: instructor.id,
      modules: {
        create: [
          {
            title: "Day 1: HTML & CSS", order: 0,
            lessons: {
              create: [
                { order: 0, title: "Session recording: How the web works", type: "VIDEO", url: "https://www.youtube.com/watch?v=hJHvdBlSxug", durationMin: 25 },
                { order: 1, title: "Slides: HTML fundamentals", type: "LINK", url: "https://developer.mozilla.org/en-US/docs/Learn/HTML", durationMin: 10 },
                { order: 2, title: "Notes: Flexbox cheat sheet", type: "TEXT", durationMin: 8,
                  body: "## Flexbox in 60 seconds\n- `display: flex` on the parent\n- `justify-content` aligns on the main axis\n- `align-items` aligns on the cross axis\n\n```css\n.row {\n  display: flex;\n  gap: 1rem;\n  justify-content: space-between;\n}\n```" },
              ],
            },
          },
          {
            title: "Day 2: JavaScript & deploy", order: 1,
            lessons: {
              create: [
                { order: 0, title: "JavaScript basics", type: "TEXT", durationMin: 15,
                  body: "## Variables\nUse `const` by default and `let` when you need to reassign.\n\n```js\nconst name = 'CodeSprint';\nlet count = 0;\ncount++;\n```" },
                { order: 1, title: "Starter project on GitHub", type: "LINK", url: "https://github.com/", durationMin: 5 },
                { order: 2, title: "Challenge: add up a shopping cart", type: "CODE", language: "javascript", durationMin: 10,
                  body: "Write `cartTotal(prices)` that returns the sum of all prices in the array. An empty cart costs `0`.\n\nTip: try `reduce`, or a simple `for` loop.",
                  starterCode: "function cartTotal(prices) {\n  // your code here\n}\n",
                  tests: "expect(cartTotal([10, 20, 30])).toBe(60)\nexpect(cartTotal([])).toBe(0)\nexpect(cartTotal([99])).toBe(99)\nexpect(cartTotal([0.1, 0.2])).toBeCloseTo(0.3)" },
              ],
            },
          },
        ],
      },
      quizzes: {
        create: {
          title: "Web basics check", description: "10 minutes. You need 60% to pass.", timeLimitMin: 10, maxAttempts: 2, passPercent: 60, published: true,
          questions: {
            create: [
              { order: 0, text: "What does HTML stand for?", options: { create: [
                { order: 0, text: "Hyper Text Markup Language", isCorrect: true },
                { order: 1, text: "High Transfer Machine Language" },
                { order: 2, text: "Hyperlink and Text Management Language" },
              ] }, explanation: "HTML = HyperText Markup Language." },
              { order: 1, text: "Which CSS property makes a flex container?", options: { create: [
                { order: 0, text: "position: flex" },
                { order: 1, text: "display: flex", isCorrect: true },
                { order: 2, text: "flex: container" },
              ] } },
              { order: 2, type: "MULTIPLE", text: "Which of these are valid ways to declare a variable in JavaScript?", points: 2, options: { create: [
                { order: 0, text: "const", isCorrect: true },
                { order: 1, text: "let", isCorrect: true },
                { order: 2, text: "define" },
                { order: 3, text: "var", isCorrect: true },
              ] } },
              { order: 3, type: "TRUE_FALSE", text: "CSS is used to add structure (headings, paragraphs) to a page.", options: { create: [
                { order: 0, text: "True" }, { order: 1, text: "False", isCorrect: true },
              ] }, explanation: "HTML gives structure; CSS handles presentation." },
            ],
          },
        },
      },
    },
  });

  await db.program.create({
    data: {
      slug: "fdp-generative-ai-for-educators",
      title: "5-Day FDP on Generative AI for Educators",
      tagline: "Use ChatGPT, Claude and other AI tools to design courses, assessments and research workflows.",
      description: "## Program outcomes\n- Understand how large language models work\n- Write effective prompts for teaching tasks\n- Design AI-aware assessments\n- Use AI responsibly in research",
      type: "FDP", audience: "FACULTY", mode: "ONLINE", level: "Intermediate",
      durationText: "5 days · 2 hrs/day", startDate: new Date("2027-01-12"), endDate: new Date("2027-01-16"),
      enrollMode: "APPROVAL", published: true, instructorId: admin.id,
      modules: {
        create: [
          { title: "Day 1: How LLMs work", order: 0, lessons: { create: [
            { order: 0, title: "Live session recording", type: "VIDEO", url: "https://www.youtube.com/watch?v=zjkBMFhNj_g", durationMin: 60 },
            { order: 1, title: "Reading: Prompting guide", type: "LINK", url: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview" },
          ] } },
          { title: "Day 2: AI for course design", order: 1, lessons: { create: [
            { order: 0, title: "Prompt templates for lesson plans", type: "TEXT",
              body: "## Template\n**Role:** You are an experienced professor of {subject}.\n\n**Task:** Draft a 50-minute lesson plan on {topic} for {year} students.\n\n**Include:** learning outcomes, activities, and a 5-question exit quiz." },
          ] } },
        ],
      },
      quizzes: { create: { title: "FDP final assessment", passPercent: 50, maxAttempts: 3, published: true, questions: { create: [
        { order: 0, text: "What is a 'prompt' in the context of LLMs?", options: { create: [
          { order: 0, text: "The input instructions given to the model", isCorrect: true },
          { order: 1, text: "The model's training dataset" },
          { order: 2, text: "A type of GPU" },
        ] } },
        { order: 1, type: "TRUE_FALSE", text: "AI-generated content should always be verified before use in teaching.", options: { create: [
          { order: 0, text: "True", isCorrect: true }, { order: 1, text: "False" },
        ] } },
      ] } } },
    },
  });

  await db.program.create({
    data: {
      slug: "python-essentials",
      title: "Python Essentials",
      tagline: "A self-paced course covering Python from variables to functions and files.",
      type: "COURSE", audience: "ALL", mode: "SELF_PACED", level: "Beginner", durationText: "Self-paced · ~6 hrs",
      enrollMode: "OPEN", published: true,
      modules: { create: [{ title: "Getting started", order: 0, lessons: { create: [
        { order: 0, title: "Installing Python", type: "LINK", url: "https://www.python.org/downloads/" },
        { order: 1, title: "Your first program", type: "TEXT", body: "```python\nprint('Hello, CodeSprint!')\n```" },
        { order: 2, title: "Challenge: even or odd?", type: "CODE", language: "python", durationMin: 10,
          body: "Write `is_even(n)` that returns `True` when `n` is even and `False` when it is odd.\n\nTip: the `%` operator gives the remainder of a division.",
          starterCode: "def is_even(n):\n    # your code here\n    pass\n",
          tests: "assert is_even(4) == True\nassert is_even(7) == False\nassert is_even(0) == True\nassert is_even(-3) == False" },
      ] } }] },
    },
  });

  console.log("Seeded demo data. Accounts (password: password123):");
  console.log("  admin@codesprintlabs.com · instructor@codesprintlabs.com · student@example.com · faculty@example.com");
}

main().finally(() => db.$disconnect());
