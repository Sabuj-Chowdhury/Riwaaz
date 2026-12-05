const MAP_SRC =
  "https://www.google.com/maps?q=Dhaka,Bangladesh&output=embed";

/**
 * Static Google Maps embed — no API key, lazy loaded, and tall enough to be
 * useful on desktop without pushing the footer too far down on mobile.
 */
export function ContactMap() {
  return (
    <section aria-labelledby="contact-map-heading" className="mt-8 lg:mt-10">
      <h2 id="contact-map-heading" className="sr-only">
        Riwaaz on the map
      </h2>
      <div className="overflow-hidden rounded-2xl border border-line bg-cream-deep">
        <iframe
          src={MAP_SRC}
          title="Map showing Riwaaz in Dhaka, Bangladesh"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="block h-85 w-full border-0 lg:h-105"
        />
      </div>
    </section>
  );
}
