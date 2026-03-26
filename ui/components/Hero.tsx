type HeroProps = {
  heading?: string;
  subheading?: string;
  ctaText?: string;
};

export const Hero = ({ heading, subheading, ctaText }: HeroProps) => (
  <section className="py-16 bg-slate-100 text-center">
    <h1 className="text-4xl font-extrabold">{heading || "Hero Heading"}</h1>
    {subheading && <p className="mt-4 text-lg">{subheading}</p>}
    {ctaText && (
      <button className="mt-6 px-6 py-3 bg-blue-600 text-white rounded">
        {ctaText}
      </button>
    )}
  </section>
);
