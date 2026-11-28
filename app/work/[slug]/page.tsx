import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArchitectureDiagram } from "@/components/editorial/architecture-diagram";
import { FullSizeTrigger } from "@/components/editorial/full-size";
import { ScreenViewer } from "@/components/editorial/screen-viewer";
import { SectionHeading } from "@/components/editorial/section-heading";
import { StatusMark } from "@/components/editorial/status-mark";
import { ReadingProgress } from "@/components/site/reading-progress";
import { SectionNavigation } from "@/components/site/section-navigation";
import { Container } from "@/components/ui/container";
import { Link } from "@/components/ui/link";
import { DecryptedText } from "@/components/ui/decrypted-text";
import Magnet from "@/components/reactbits/magnet";
import { workAccents, workScreens } from "@/content/gallery";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import { stack } from "@/content/stack";
import { findBySlug, projectTitleTransition } from "@/lib/content";
import type { Figure, Project } from "@/lib/types";

// Every real case study is prerendered, so blocking on params only affects unlisted slugs, which call notFound().
export const instant = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">) {
  const project = findBySlug(projects, (await params).slug);
  if (!project) notFound();
  return { title: `${project.title} · ${site.name}`, description: project.summary };
}

type Section = { id: string; label: string; content: ReactNode };

const prose = (text: string) => <Container><p className="grid-main max-w-prose">{text}</p></Container>;

type Screen = Omit<Figure, "caption"> & { caption?: string };

/** A screenshot that opens at full resolution. `sizes` is the width it renders at, so the right variant downloads. */
function Shot({ screen, sizes, eager = false }: { screen: Screen; sizes: string; eager?: boolean }) {
  return (
    <FullSizeTrigger image={screen}>
      <Image
        src={screen.src}
        width={screen.width}
        height={screen.height}
        alt={screen.alt}
        sizes={sizes}
        quality={90}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        className="h-auto w-full rounded-sm border border-rule-strong"
      />
    </FullSizeTrigger>
  );
}

/** The screens a case study opens with: its Selected work set, else its first figure, else its gallery. */
function leadScreens(project: Project): readonly Screen[] {
  const work = workScreens[project.slug] ?? [];
  if (work.length) return work;
  const figure = project.caseStudy?.figures[0];
  if (figure) return [figure];
  return project.gallery?.images.slice(0, 1) ?? [];
}

/**
 * The case study's own screenshot, early, across the content width. A landscape lead shows alone with its description
 * as the caption; phone screens stand three in a row so a single tall screen never fills the viewport.
 */
function HeroMedia({ screens }: { screens: readonly Screen[] }) {
  const [lead] = screens;
  if (!lead) return null;
  if (lead.height > lead.width) {
    const phones = screens.filter(({ height, width }) => height > width).slice(0, 3);
    return (
      <div className="case-hero-media grid-figure grid grid-cols-3 items-start gap-3 sm:gap-6 lg:max-w-[46rem]">
        {phones.map((screen, index) => <Shot key={screen.src} screen={screen} eager={index === 0} sizes="(min-width: 64rem) 15rem, 30vw" />)}
      </div>
    );
  }
  return (
    // Never wider than the source at 2x pixel density, so a 1x capture is not shown upscaled on a high-density screen.
    <figure className="case-hero-media grid-figure min-w-0" style={{ maxInlineSize: `min(100%, ${lead.width / 2}px)` }}>
      <Shot screen={lead} eager sizes="(min-width: 64rem) min(68vw, 62rem), 100vw" />
      <figcaption className="mt-3 max-w-prose text-small text-text-2">{lead.caption ?? lead.alt}</figcaption>
    </figure>
  );
}

/** Only sections with content are listed, so an unfinished case study never shows an empty heading. */
function caseStudySections(project: Project): Section[] {
  const study = project.caseStudy;
  const sections: Section[] = [];
  if (study?.problem) sections.push({ id: "problem", label: "Problem", content: prose(study.problem) });
  if (study?.solution) {
    // Figures already shown in the hero are not repeated.
    const shown = new Set(leadScreens(project).map(({ src }) => src));
    const figures = study.figures.filter(({ src }) => !shown.has(src));
    sections.push({ id: "solution", label: "Solution", content: (
      <Container>
        {figures.length ? (
          // Editorial split from 1280 px: the explanation beside the screen it describes (5 : 7 of the content width).
          <div className="grid-figure grid gap-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:items-start">
            <p className="max-w-prose">{study.solution}</p>
            <div className="grid gap-8">
              {figures.map((figure, index) => (
                <figure key={figure.src} className="min-w-0">
                  <Shot screen={figure} sizes="(min-width: 80rem) 36rem, (min-width: 64rem) min(68vw, 62rem), 100vw" />
                  <figcaption className="mt-3 text-small text-text-2">
                    <span className="font-mono text-meta">Fig. {index + 1}</span> — {figure.caption}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        ) : <p className="grid-main max-w-prose">{study.solution}</p>}
      </Container>
    ) });
  }
  if (study?.architecture.length) sections.push({ id: "architecture", label: "Architecture", content: (
    <Container>
      {study.flows.length > 0 && <div className="grid-figure mb-8"><ArchitectureDiagram flows={study.flows} components={study.architecture.map(({ name }) => name)} /></div>}
      {/* Two columns from 1024 px: each component is a short, independent entry, so they read as a set. */}
      <dl className="grid-figure grid gap-x-10 lg:grid-cols-2">
        {study.architecture.map(({ name, detail }) => (
          <div key={name} className="min-w-0 border-t border-rule py-4">
            <dt className="font-mono text-meta">{name}</dt>
            <dd className="mt-1 max-w-prose text-text-2">{detail}</dd>
          </div>
        ))}
      </dl>
    </Container>
  ) });
  if (study?.complexity.length) sections.push({ id: "complexity", label: "Technical complexity", content: (
    <Container>
      <ol className="grid-figure grid gap-x-10 lg:grid-cols-2">
        {study.complexity.map((point, index) => (
          <li key={point} className="flex min-w-0 gap-4 border-t border-rule py-4">
            <span aria-hidden="true" className="shrink-0 font-mono text-meta leading-6 text-text-2">{String(index + 1).padStart(2, "0")}</span>
            <span>{point}</span>
          </li>
        ))}
      </ol>
    </Container>
  ) });
  if (study?.decisions.length) sections.push({ id: "decisions", label: "Engineering decisions", content: (
    <Container>
      <dl className="grid-figure grid gap-x-10 lg:grid-cols-2">
        {study.decisions.map(({ decision, reason }) => (
          <div key={decision} className="min-w-0 border-t border-rule py-4">
            <dt className="text-h3">{decision}</dt>
            <dd className="mt-1 text-text-2">{reason}</dd>
          </div>
        ))}
      </dl>
    </Container>
  ) });
  // The project's own gallery, or else its Selected work screens when there are at least two to switch between.
  const screens = project.gallery?.images ?? ((workScreens[project.slug]?.length ?? 0) > 1 ? workScreens[project.slug] : undefined);
  if (screens?.length) sections.push({ id: "screens", label: "Screens", content: (
    <Container>
      <div className="grid-figure min-w-0">
        <ScreenViewer screens={screens} label={`${project.title} screens`} accent={workAccents[project.slug]} />
        {project.gallery?.caption && <p className="mt-4 max-w-prose text-small text-text-2">{project.gallery.caption}</p>}
      </div>
    </Container>
  ) });
  if (project.outcomes.length) sections.push({ id: "outcomes", label: "Verified outcomes", content: (
    <Container>
      {/* Centred rows of up to three, so two or four outcomes stay balanced rather than filling the left columns. */}
      <dl className="grid-figure flex flex-wrap justify-center gap-x-12 gap-y-10 text-center">
        {project.outcomes.map(({ label, value, source }) => (
          <div key={label} className="flex min-w-0 basis-full flex-col items-center sm:basis-[calc(50%-1.5rem)] xl:basis-[calc((100%-6rem)/3)]">
            <dt className="order-2 mt-2 font-mono text-meta text-text-2">{label}</dt>
            <dd className="order-1 text-metric">{value}</dd>
            <dd className="order-3 mt-2 text-small text-text-2">Source: {source}</dd>
          </div>
        ))}
      </dl>
    </Container>
  ) });
  return sections;
}

/**
 * Status, role, year and links on one wrapping row, the stack as tags beneath. Repository facts (licence, commit
 * dates, when they were checked) sit in a disclosure, so secondary detail never sets the height of the introduction.
 */
function Metadata({ project }: { project: Project }) {
  const repo = project.repository;
  return (
    <div className="grid-figure grid gap-4 border-t border-rule pt-4">
      <dl className="case-meta flex flex-wrap gap-x-10 gap-y-3 font-mono text-meta">
        <div><dt className="text-text-2"><DecryptedText text="Status" replayOn /></dt><dd className="mt-1"><StatusMark status={project.status} /></dd></div>
        <div><dt className="text-text-2"><DecryptedText text="Role" replayOn /></dt><dd className="mt-1">{project.role}</dd></div>
        <div><dt className="text-text-2"><DecryptedText text="Year" replayOn /></dt><dd className="mt-1"><time dateTime={String(project.year)}>{project.year}</time></dd></div>
        {project.links.length > 0 && (
          <div>
            <dt className="text-text-2"><DecryptedText text="Links" replayOn /></dt>
            <dd className="mt-1">
              <ul className="flex flex-wrap gap-x-5 gap-y-1">
                {project.links.map(({ href, label }) => (
                  <li key={href}><Magnet><Link href={href} external={href.startsWith("https://")} roll>{label}</Link></Magnet></li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
      <ul aria-label="Technologies" className="flex flex-wrap gap-1.5">
        {project.stack.map((id) => <li key={id} className="case-tag">{stack[id].label}</li>)}
      </ul>
      {repo && (
        <details className="case-repo font-mono text-meta">
          <summary>Repository details</summary>
          <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1 text-text-2">
            <dt>Visibility</dt><dd className="text-text">{repo.visibility === "public" ? "Public" : "Private"} · {repo.language}</dd>
            <dt>License</dt><dd className="text-text">{repo.license ?? "No license file"}</dd>
            <dt>First commit</dt><dd className="text-text"><time dateTime={repo.firstCommit}>{repo.firstCommit}</time></dd>
            <dt>Last push</dt><dd className="text-text"><time dateTime={repo.lastPush}>{repo.lastPush}</time></dd>
            <dt>Checked</dt><dd className="text-text"><time dateTime={repo.checked}>{repo.checked}</time></dd>
          </dl>
        </details>
      )}
    </div>
  );
}

export default async function ProjectPage({ params }: PageProps<"/work/[slug]">) {
  const project = findBySlug(projects, (await params).slug);
  if (!project) notFound();
  const sections = caseStudySections(project);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
      {/* The project's accent (sampled from its own interface) tints its tags, as on the homepage panels. */}
      <main id="main" tabIndex={-1} className="pb-section-sm lg:pb-section" style={workAccents[project.slug] ? ({ "--accent": workAccents[project.slug] } as CSSProperties) : undefined}>
        <section aria-labelledby="overview">
          <Container className="gap-y-5 pt-20 lg:gap-y-6 lg:pt-24">
            <h1 id="overview" className="grid-figure scroll-mt-8 hero-datum pb-5 text-display text-[length:clamp(2.75rem,1rem+5vw,5.5rem)] lg:row-start-1 lg:pb-6"><span className="inline-block" style={{ viewTransitionName: projectTitleTransition(project.slug) }}>{project.title}</span></h1>
            <SectionNavigation label="Case study sections" sections={[{ id: "overview", label: "Overview" }, ...sections.map(({ id, label }) => ({ id, label }))]}>
              <Link href="/#work" className="mb-4 inline-flex min-h-6 items-center font-mono text-meta" roll>Back to selected work</Link>
            </SectionNavigation>
            <p className="grid-main max-w-prose text-lead lg:row-start-2">{project.summary}</p>
            <Metadata project={project} />
            <HeroMedia screens={leadScreens(project)} />
            <p className="grid-main max-w-prose text-text-2">{project.statusNote}</p>
          </Container>
        </section>
        {sections.map(({ id, label, content }, index) => (
          <section key={id} aria-labelledby={id}>
            <SectionHeading id={id} index={String(index + 1).padStart(2, "0")}>{label}</SectionHeading>
            {content}
          </section>
        ))}
        <ReadingProgress />
      </main>
    </>
  );
}
