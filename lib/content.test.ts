import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { certifications } from "../content/certifications.ts";
import { journal } from "../content/journal.ts";
import { leadership } from "../content/leadership.ts";
import { site } from "../content/site.ts";
import { projects } from "../content/projects.ts";
import { research } from "../content/research.ts";
import { duplicateSlugs, findBySlug, projectHref, projectTitleTransition, projectsByStack } from "./content.ts";
import type { Project, StackEntry, StackId } from "./types.ts";

const project = (slug: string, stack: string[]): Project => ({
  slug,
  title: slug,
  summary: "",
  role: "",
  year: 2026,
  status: "in-development",
  statusNote: "",
  stack: stack as StackId[],
  outcomes: [],
  links: [],
  featured: false,
});

test("registries have unique slugs", () => {
  assert.deepEqual(duplicateSlugs(projects), []);
  assert.deepEqual(duplicateSlugs(research), []);
});

test("duplicateSlugs reports each repeated slug once", () => {
  assert.deepEqual(duplicateSlugs([{ slug: "a" }, { slug: "b" }, { slug: "a" }, { slug: "a" }]), ["a"]);
});

test("findBySlug returns the match or undefined", () => {
  const items = [project("a", []), project("b", [])];
  assert.equal(findBySlug(items, "b"), items[1]);
  assert.equal(findBySlug(items, "c"), undefined);
});

test("projectsByStack keeps registry order", () => {
  const items = [project("a", ["x"]), project("b", ["y"]), project("c", ["x", "y"])];
  assert.deepEqual(
    projectsByStack(items, "x" as StackId).map((p) => p.slug),
    ["a", "c"],
  );
});

test("every project states its status and sources every outcome", () => {
  for (const { slug, status, statusNote, outcomes } of projects) {
    assert.ok(["completed", "in-development"].includes(status), slug);
    assert.ok(statusNote.trim(), `${slug} needs a status note`);
    for (const { value, source } of outcomes) assert.ok(source.trim(), `${slug}: ${value} has no source`);
  }
});

test("case-study figures point at real files in public/", () => {
  for (const { slug, caseStudy } of projects) {
    for (const { src, alt, caption } of caseStudy?.figures ?? []) {
      assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), `${slug}: ${src} is missing`);
      assert.ok(alt.trim() && caption.trim(), `${slug}: ${src} needs alt text and a caption`);
    }
  }
});


test("leadership and certification links are https", () => {
  for (const { verifyUrl } of certifications) if (verifyUrl) assert.match(verifyUrl, /^https:\/\//);
  for (const { link } of leadership) if (link) assert.match(link.href, /^https:\/\//);
});

test("journal entries have unique slugs, ISO dates, and real figure files", () => {
  assert.deepEqual(duplicateSlugs(journal), []);
  for (const { slug, published, body } of journal) {
    assert.match(published, /^\d{4}-\d{2}-\d{2}$/, slug);
    for (const block of body) {
      if (block.type === "figure") assert.ok(existsSync(new URL(`../public${block.figure.src}`, import.meta.url)), `${slug}: ${block.figure.src}`);
    }
  }
});

test("contact details are well formed and the résumé file exists when listed", () => {
  if (site.email) assert.match(site.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  for (const { href } of site.links) assert.match(href, /^https:\/\//);
  if (site.resume) assert.ok(existsSync(new URL(`../public${site.resume.href}`, import.meta.url)), site.resume.href);
});

test("project title transition names are valid CSS identifiers and unique per project", () => {
  assert.equal(projectTitleTransition("accessforge"), "project-accessforge");
  assert.equal(projectTitleTransition("Risk Lens.v2"), "project-risk-lens-v2");
  const names = projects.map(({ slug }) => projectTitleTransition(slug));
  assert.equal(new Set(names).size, names.length);
});

test("projectHref builds the case-study route and encodes the slug", () => {
  assert.equal(projectHref("risklens"), "/work/risklens");
  assert.equal(projectHref("a b/c"), "/work/a%20b%2Fc");
});

test("featured stack logos exist and reference known stack entries", async () => {
  const { featuredStack, stack } = await import("../content/stack.ts");
  assert.equal(featuredStack.length, 9);
  for (const { label, logo, stackId } of featuredStack) {
    assert.ok(existsSync(new URL(`../public${logo}`, import.meta.url)), `${label}: ${logo} is missing`);
    if (stackId) assert.ok(stackId in stack, `${label}: unknown stack id ${stackId}`);
  }
});

test("every stack logo exists locally and only colour logos carry an accent", async () => {
  const { stack } = await import("../content/stack.ts");
  for (const { label, logo, accent, mono } of Object.values(stack) as StackEntry[]) {
    if (logo) assert.ok(existsSync(new URL(`../public${logo}`, import.meta.url)), `${label}: ${logo} is missing`);
    if (accent) assert.match(accent, /^#[0-9a-f]{6}$/, `${label}: accent`);
    assert.ok(!(mono && accent), `${label}: a mono logo has no brand colour`);
    if (!logo) assert.equal(accent, undefined, `${label}: an accent without a logo`);
  }
});

test("the stack inventory keeps every owner-confirmed technology", async () => {
  const { stack } = await import("../content/stack.ts");
  const labels = new Set<string>(Object.values(stack).map(({ label }) => label));
  const confirmed = [
    "Python", "JavaScript", "C++", "CSS", "HTML", "TypeScript", "Java",
    "Expo", "Motion", "Next.js", "React Native", "React", "FastAPI", "Node.js",
    "MongoDB", "Supabase", "PostgreSQL",
    "pandas", "PyTorch", "Claude API", "Hugging Face", "Monte Carlo simulation", "Statistical modeling", "OpenAI API", "scikit-learn", "NumPy",
    "Git", "GitHub Actions", "Vercel", "Google Cloud", "Figma", "VS Code", "GitHub", "Arduino",
  ];
  assert.equal(confirmed.length, 34);
  assert.deepEqual(confirmed.filter((label) => !labels.has(label)), []);
});

test("certifications keep the owner-confirmed titles exactly, issued August 2026, with no invented links", () => {
  const confirmed: Record<string, string[]> = {
    IBM: ["AI Fundamentals: Foundations for Understanding AI", "AI Fundamentals: Language and Vision in AI"],
    Cisco: ["Introduction to Cybersecurity", "Python Essentials 1"],
    Anthropic: ["Introduction to Model Context Protocol", "Claude Platform 101", "Building with the Claude API", "AI Fluency for Builders", "Claude Code 101", "Claude 101"],
  };
  assert.deepEqual(certifications.map(({ issuer, name }) => `${issuer}: ${name}`), Object.entries(confirmed).flatMap(([issuer, names]) => names.map((name) => `${issuer}: ${name}`)));
  for (const { issued, verifyUrl } of certifications) {
    assert.equal(issued, "2026-08");
    assert.equal(verifyUrl, undefined);
  }
});

