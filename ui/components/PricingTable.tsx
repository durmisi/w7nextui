type PricingTableProps = {
  plans: Array<{ title: string; price: string; description: string }>;
};

export const PricingTable = ({ plans }: PricingTableProps) => (
  <section className="py-12 bg-slate-50">
    <h2 className="text-2xl font-bold mb-4">Pricing Plans</h2>
    <div className="grid gap-4 md:grid-cols-3">
      {plans.map((plan, i) => (
        <article key={`${plan.title}-${i}`} className="p-4 border rounded">
          <h3 className="text-xl font-semibold">{plan.title}</h3>
          <p className="text-3xl font-bold mt-2">{plan.price}</p>
          <p className="mt-2">{plan.description}</p>
        </article>
      ))}
    </div>
  </section>
);
