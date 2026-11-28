import type { Certification } from "../lib/types.ts";

/** Display order. Owner-confirmed 2026-11-27: all earned August 2026. No verification links or badge images are
 * recorded, so none are shown. */
const earned = (issuer: string, names: readonly string[]): Certification[] => names.map((name) => ({ name, issuer, issued: "2026-08" }));

export const certifications: readonly Certification[] = [
  ...earned("IBM", ["AI Fundamentals: Foundations for Understanding AI", "AI Fundamentals: Language and Vision in AI"]),
  ...earned("Cisco", ["Introduction to Cybersecurity", "Python Essentials 1"]),
  ...earned("Anthropic", [
    "Introduction to Model Context Protocol",
    "Claude Platform 101",
    "Building with the Claude API",
    "AI Fluency for Builders",
    "Claude Code 101",
    "Claude 101",
  ]),
];
