import { createFileRoute } from "@tanstack/react-router";
import { FlowSteps } from "@/components/FlowSteps";
import { InscricaoForm } from "@/components/InscricaoForm";
import { useDocumentTitle } from "@/lib/portal";

export const Route = createFileRoute("/inscricao")({
  head: () => ({
    meta: [{ title: "Inscrição | Portal RH" }],
  }),
  component: InscricaoPage,
});

function InscricaoPage() {
  useDocumentTitle("Inscrição");

  return (
    <>
      <header className="page-intro">
        <div>
          <p className="page-kicker">Etapa 1 de 4 · Inscrição</p>
          <h1>Inscrição para vagas</h1>
          <p className="page-lead">
            Preencha seus dados, escolha a área e a vaga de seu interesse e anexe seu currículo.
            Ao enviar, você recebe um <strong>link individual</strong> para acompanhar todas as
            etapas do processo.
          </p>
        </div>
        <aside className="panel intro-note" aria-label="Informações importantes">
          <strong>Informações importantes</strong>
          <p>
            A inscrição e a avaliação são gratuitas. A etapa admissional pode envolver uma taxa de
            exame toxicológico, informada com transparência na página de admissão.
          </p>
        </aside>
      </header>

      <section className="panel progress-card" aria-label="Etapas do processo seletivo">
        <div className="progress-header">
          <div>
            <h2>Etapas do processo</h2>
            <p>Você está na etapa de inscrição.</p>
          </div>
          <span className="progress-caption">Etapa 1 de 4</span>
        </div>
        <FlowSteps states={["current", "upcoming", "upcoming", "upcoming"]} />
      </section>

      <InscricaoForm />
    </>
  );
}
