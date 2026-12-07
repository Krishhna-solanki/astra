import { Breadcrumbs, type Crumb } from "@/components/news/Breadcrumbs";
import { Container } from "@/components/ui/Container";

/** Title band at the top of listing pages (Latest, categories). */
export function ListingHeader({
  title,
  intro,
  count,
  crumbs,
  breadcrumbLabel,
}: {
  title: string;
  intro?: string;
  count?: string;
  crumbs: Crumb[];
  breadcrumbLabel: string;
}) {
  return (
    <div className="border-b border-silver-200 bg-paper-warm">
      <Container className="flex flex-col gap-3 py-6 sm:py-8">
        <Breadcrumbs items={crumbs} label={breadcrumbLabel} />
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h1 className="font-headline relative pl-4 text-3xl text-navy-900 before:absolute before:inset-y-1 before:left-0 before:w-1.5 before:rounded-full before:bg-linear-to-b before:from-flame-600 before:to-blaze-500 sm:text-4xl">
            {title}
          </h1>
          {count && <p className="text-sm font-semibold text-silver-600">{count}</p>}
        </div>
        {intro && <p className="max-w-2xl text-silver-600">{intro}</p>}
      </Container>
    </div>
  );
}
