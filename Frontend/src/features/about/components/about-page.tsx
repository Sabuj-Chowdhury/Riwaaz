import Image from "next/image";
import { Container } from "@/components/shared/container";
import { UnderlineLink } from "@/components/shared/underline-link";

const values = [
  {
    title: "Craft",
    body: "Hand-finished construction and cloth chosen for the way it ages, not the way it photographs.",
  },
  {
    title: "Culture",
    body: "Silhouettes drawn from the subcontinent's ceremonial wardrobe and worn with an ease that belongs to today.",
  },
  {
    title: "Considered",
    body: "Limited runs, honest materials and nothing made in excess. Every detail earns its place.",
  },
] as const;

export function AboutPage() {
  return (
    <article>
      <section
        aria-labelledby="about-hero-title"
        className="relative flex min-h-108 items-center justify-center overflow-hidden bg-ink text-white lg:min-h-217"
      >
        <Image
          src="/images/about/hero.jpg"
          alt="A model wearing Riwaaz menswear in a room lined with handwoven rugs"
          fill
          preload
          sizes="100vw"
          className="object-cover object-[60%_55%]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/45 to-black/65"
        />
        <h1
          id="about-hero-title"
          className="relative z-10 px-4 text-center text-3xl leading-tight tracking-wide lg:text-7xl"
        >
          Know about RIWAAZ
        </h1>
      </section>

      <section aria-labelledby="about-intro-title" className="py-16 lg:py-24">
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-body">The House</p>
            <h2
              id="about-intro-title"
              className="mt-3 text-4xl leading-tight sm:text-5xl"
            >
              About Us
            </h2>
            <p className="mt-6 text-xl leading-7 text-body">
              Riwaaz began with a simple observation: the most memorable menswear
              does not announce itself. It settles into the wearer — in the weight
              of the cloth, the fall of a collar, the quiet confidence of a piece
              made slowly and worn often. We design for men who value presence
              over noise.
            </p>
          </div>
        </Container>
      </section>

      <Container>
        <div className="border-t border-line" />
      </Container>

      <section aria-labelledby="about-story-title" className="py-16 lg:py-24">
        <Container className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-16 xl:gap-24">
          <div className="max-w-xl">
            <p className="text-xs uppercase tracking-[0.3em] text-body">
              Our Story
            </p>
            <h2
              id="about-story-title"
              className="mt-3 text-3xl leading-tight sm:text-4xl"
            >
              Rooted in ritual, made for today.
            </h2>
            <div className="mt-6 space-y-5 text-xl leading-7 text-body">
              <p>
                Every Riwaaz piece begins with the hand. We work with karigars
                whose knowledge has passed through generations — tracing
                patterns, setting stitches and finishing edges that machines
                rarely get right. Their patience is the rhythm of the house.
              </p>
              <p>
                Our cultural roots run through the wardrobe of the subcontinent.
                The ease of the panjabi, the ceremony of the bandhgala and the
                restraint of considered tailoring are referenced without turning
                tradition into costume.
              </p>
              <p>
                Collections stay deliberately small. Fabrics are chosen for how
                they age, cuts for how they move, and hand-finished detail for
                the pleasure of the wearer. The result is limited production
                menswear that feels familiar from the first wear — composed,
                tactile and quietly distinct.
              </p>
            </div>
          </div>

          <div className="relative mt-12 lg:mt-0 lg:pl-6">
            <div className="relative ml-auto aspect-[4/5] w-[82%] overflow-hidden rounded-lg">
              <Image
                src="/images/about/story-craft.jpg"
                alt="A model in a Riwaaz linen overshirt and ivory trousers"
                fill
                sizes="(max-width: 1024px) 70vw, 32vw"
                className="object-cover object-top"
              />
            </div>
            <div className="absolute bottom-0 left-0 aspect-[3/4] w-[48%] overflow-hidden rounded-lg border-4 border-background">
              <Image
                src="/images/about/story-tailoring.jpg"
                alt="A model in tailored Riwaaz separates beside a warm lamp"
                fill
                sizes="(max-width: 1024px) 40vw, 18vw"
                className="object-cover object-top"
              />
            </div>
          </div>
        </Container>
      </section>

      <section
        aria-labelledby="about-values-title"
        className="border-t border-line py-12 lg:py-16"
      >
        <Container>
          <h2 id="about-values-title" className="sr-only">
            What guides Riwaaz
          </h2>
          <ul className="grid gap-10 sm:grid-cols-3 sm:gap-8">
            {values.map((value) => (
              <li key={value.title} className="border-t border-ink/15 pt-5">
                <h3 className="font-heading text-2xl font-normal">{value.title}</h3>
                <p className="mt-3 text-base leading-7 text-body">
                  {value.body}
                </p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section
        aria-labelledby="about-cta-title"
        className="border-t border-line bg-cream"
      >
        <Container className="py-16 text-center lg:py-24">
          <p className="text-xs uppercase tracking-[0.3em] text-body">
            The Collection
          </p>
          <h2
            id="about-cta-title"
            className="mt-3 text-4xl leading-tight sm:text-5xl"
          >
            Pieces made to be kept.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-7 text-body">
            Discover the current edit — limited runs, hand-finished details and
            silhouettes rooted in Riwaaz.
          </p>
          <div className="mt-8 flex justify-center">
            <UnderlineLink href="/products">Explore the Collection</UnderlineLink>
          </div>
        </Container>
      </section>
    </article>
  );
}
