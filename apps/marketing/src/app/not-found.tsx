import type { Metadata } from "next";
import { ButtonLink, PageHeader, Section } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <>
      <PageHeader
        eyebrow="404"
        title="This page does not exist."
        description="The address may have changed, or the link is out of date. The pages below cover everything on this site."
      />
      <Section>
        <div className="flex flex-wrap gap-stack-md">
          <ButtonLink href="/">Back to home</ButtonLink>
          <ButtonLink href="/product" variant="secondary">
            Product
          </ButtonLink>
          <ButtonLink href="/sample-analysis" variant="secondary">
            Sample analysis
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}
