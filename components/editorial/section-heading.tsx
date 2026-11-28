import { DecryptedText } from "@/components/ui/decrypted-text";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";

type SectionHeadingProps = {
  id?: string;
  index: string;
  children: ReactNode;
};

/**
 * Place at the section's full width. The index sits inline before the heading on the main content column, and the
 * datum line under them spans that column to the content's right edge, so number, heading, rule and the content
 * below share one left edge (2026-11-28; the index used to hang in the rail and the line ran to the viewport edge).
 */
export function SectionHeading({ id, index, children }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <Container>
        <div className="section-heading-row grid-figure flex min-w-0 items-baseline gap-3">
          <span aria-hidden="true" className="shrink-0 font-mono text-index text-text-2 tabular-nums lg:text-meta">
            <DecryptedText text={String(index)} />
          </span>
          <h2 id={id} className="min-w-0 scroll-mt-8 text-h2">
            {children}
          </h2>
        </div>
      </Container>
    </div>
  );
}
