import { formatBRL } from "@/lib/format";
import { usePortal } from "@/lib/portal";

const NEXT_STEPS = [
  {
    title: "Separe os documentos",
    text: "Tenha os documentos pessoais e comprovantes solicitados.",
  },
  {
    title: "Confira a reunião",
    text: "Reserve a data da integração online informada na próxima etapa.",
  },
  {
    title: "Aguarde o agendamento",
    text: "O RH enviará as orientações oficiais para o exame e a integração.",
  },
];

export function OpportunitySummary({
  jobTitle,
  status,
}: {
  jobTitle: string;
  status: string;
}) {
  const { config } = usePortal();
  const salary = `${formatBRL(config?.salaryMin)} a ${formatBRL(config?.salaryMax)}*`;

  return (
    <section className="content-grid" aria-label="Resumo e próximos passos">
      <article className="card">
        <h2>Resumo da oportunidade</h2>
        <p>
          Confira os principais dados apresentados durante o processo seletivo. Informações finais
          de cargo, jornada e remuneração devem constar na proposta ou no documento oficial da
          contratação.
        </p>
        <div className="summary-grid">
          <div className="summary-item">
            <span>Vaga</span>
            <strong id="jobTitle">{jobTitle}</strong>
          </div>
          <div className="summary-item">
            <span>Modalidade</span>
            <strong>Conforme informado na seleção</strong>
          </div>
          <div className="summary-item">
            <span>Remuneração</span>
            <strong id="salaryRange">{salary}</strong>
          </div>
          <div className="summary-item">
            <span>Status</span>
            <strong>{status}</strong>
          </div>
        </div>
        <p className="mt-[14px] mb-0 text-[.76rem] text-ink-500">
          *Faixa informativa sujeita ao cargo, desempenho, metas e condições previstas na proposta
          oficial.
        </p>
      </article>

      <aside className="card">
        <h2>Próximos passos</h2>
        <ol className="next-list">
          {NEXT_STEPS.map((step, index) => (
            <li key={step.title}>
              <b>{index + 1}</b>
              <div>
                <strong>{step.title}</strong>
                <span>{step.text}</span>
              </div>
            </li>
          ))}
        </ol>
      </aside>
    </section>
  );
}
