import { Container } from "./container";
import { UnderlineLink } from "./underline-link";

export function SectionHeading({
  title,
  href,
  linkLabel = "Shop All",
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <Container className="flex items-center justify-between gap-4 py-1.5">
      <h2 className="text-xl leading-6">{title}</h2>
      {href ? <UnderlineLink href={href}>{linkLabel}</UnderlineLink> : null}
    </Container>
  );
}
