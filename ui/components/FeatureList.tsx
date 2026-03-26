type FeatureListProps = {
  features: Array<{ title: string; description: string }>;
};

export const FeatureList = ({ features }: FeatureListProps) => (
  <section className="py-12">
    <h2 className="text-2xl font-bold mb-4">Features</h2>
    <div className="grid gap-4 md:grid-cols-3">
      {features.map((feature, i) => (
        <article
          key={`${feature.title}-${i}`}
          className="p-4 border rounded shadow-sm"
        >
          <h3 className="text-xl font-semibold">{feature.title}</h3>
          <p>{feature.description}</p>
        </article>
      ))}
    </div>
  </section>
);
