import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { site } from "@/content/site";

const PAGES = [
  { label: "Work", href: "/#work" },
  { label: "Research lab", href: "/lab" },
] as const;

/**
 * Site-wide footer: one quiet row of pages and profiles. The homepage's Contact section directly above holds the large
 * email and copy button, so the footer lists email as a plain link instead of repeating it at display size.
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-rule py-10 lg:py-12">
      <Container className="gap-y-4">
        <nav aria-label="Footer" className="grid-main">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {PAGES.map(({ label, href }) => <li key={href}><Link href={href} roll>{label}</Link></li>)}
            {site.email && <li><Link href={`mailto:${site.email}`} roll>Email</Link></li>}
            {site.links.map(({ label, href }) => <li key={href}><Link href={href} external roll>{label}</Link></li>)}
            <li><Link href="#main" roll>Back to top</Link></li>
          </ul>
        </nav>
        <p className="grid-main font-mono text-meta text-text-2">{site.name}</p>
      </Container>
    </footer>
  );
}
