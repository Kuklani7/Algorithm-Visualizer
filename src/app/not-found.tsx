import { SiteShell } from "@/components/layout/site-shell";
import { ButtonLink } from "@/components/ui/button-link";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="py-24">
        <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-3 mb-8 text-muted">There is nothing at this address.</p>
        <ButtonLink href="/">Go to the home page</ButtonLink>
      </div>
    </SiteShell>
  );
}
