const BENEFITS = [
  {
    title: "Vale-alimentação",
    text: "Apoio para despesas de alimentação no dia a dia.",
    icon: ["M4 7h16v12H4z", "M7 7V5h10v2M8 12h8"],
  },
  {
    title: "Assistência médica",
    text: "Cobertura de saúde conforme as regras do plano corporativo.",
    icon: [
      "M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10Z",
      "M9 13h2l1-3 1.5 5 1-2H17",
    ],
  },
  {
    title: "Assistência odontológica",
    text: "Cuidados odontológicos de acordo com o benefício contratado.",
    icon: [
      "M12 3c4 0 7 3 7 7 0 6-3 11-7 11S5 16 5 10c0-4 3-7 7-7Z",
      "M9 8c1.3 1.2 4.7 1.2 6 0",
    ],
  },
];

export function BenefitsSection() {
  return (
    <section className="benefits-section" aria-labelledby="beneficios-title">
      <div className="section-heading">
        <h2 id="beneficios-title">Benefícios informados na seleção</h2>
        <p>
          Os itens abaixo foram apresentados no processo seletivo e devem ser confirmados na
          proposta oficial.
        </p>
      </div>
      <div className="benefits-grid">
        {BENEFITS.map((benefit) => (
          <article key={benefit.title} className="benefit">
            <div className="benefit-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                {benefit.icon.map((path) => (
                  <path key={path} d={path} />
                ))}
              </svg>
            </div>
            <h3>{benefit.title}</h3>
            <p>{benefit.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
