import { DOC_ACCEPT, type StatusTone } from "./recruitment-types";

export type QuestionType = "short" | "long" | "select";
export type QuestionSection = "common" | "area" | "job";

export type AssessmentQuestion = {
  id: string;
  label: string;
  type: QuestionType;
  required: boolean;
  hint?: string;
  placeholder?: string;
  options?: string[];
  maxLength: number;
  minLength?: number;
};

export type GroupedAssessmentQuestion = AssessmentQuestion & {
  section: QuestionSection;
};

export type DocumentRequirement = {
  id: string;
  label: string;
  description: string;
  required: boolean;
  accept: string;
};

export type CityMode = "presencial" | "hibrido" | "remoto";

export type Area = {
  id: string;
  name: string;
  description: string;
};

export type Job = {
  id: string;
  areaId: string;
  title: string;
  summary: string;
  salaryMin: number;
  salaryMax: number;
  scheduleIds: string[];
  cityMode: CityMode;
  documents: DocumentRequirement[];
  questions: AssessmentQuestion[];
};

export type AssessmentForm = {
  groups: {
    common: GroupedAssessmentQuestion[];
    area: GroupedAssessmentQuestion[];
    job: GroupedAssessmentQuestion[];
  };
  questions: GroupedAssessmentQuestion[];
  documents: DocumentRequirement[];
};

export const MODALITY_LABELS: Record<CityMode, string> = {
  presencial: "Presencial",
  hibrido: "Híbrido",
  remoto: "Remoto",
};

export const MODALITY_TONES: Record<CityMode, StatusTone> = {
  presencial: "info",
  hibrido: "review",
  remoto: "success",
};

export const SCHEDULES = [
  { id: "comercial", label: "Horário comercial — segunda a sexta, 8h às 17h" },
  { id: "comercial_estendido", label: "Horário comercial estendido — segunda a sexta, 9h às 18h" },
  { id: "manha", label: "Turno da manhã — 6h às 14h" },
  { id: "tarde", label: "Turno da tarde — 14h às 22h" },
  { id: "noite", label: "Turno da noite — 22h às 6h" },
  { id: "escala_12x36", label: "Escala 12x36" },
  { id: "escala_6x1", label: "Escala 6x1" },
  { id: "meio_periodo", label: "Meio período — 4h ou 6h diárias" },
  { id: "hibrido", label: "Híbrido — horário comercial, dias presenciais a combinar" },
  { id: "home_office", label: "Home office — horário comercial, segunda a sexta" },
] as const;

export const CITIES = [
  { id: "sao-paulo-sp", label: "São Paulo/SP" },
  { id: "guarulhos-sp", label: "Guarulhos/SP" },
  { id: "osasco-sp", label: "Osasco/SP" },
  { id: "campinas-sp", label: "Campinas/SP" },
  { id: "santo-andre-sp", label: "Santo André/SP" },
  { id: "rio-de-janeiro-rj", label: "Rio de Janeiro/RJ" },
  { id: "niteroi-rj", label: "Niterói/RJ" },
  { id: "belo-horizonte-mg", label: "Belo Horizonte/MG" },
  { id: "contagem-mg", label: "Contagem/MG" },
  { id: "curitiba-pr", label: "Curitiba/PR" },
  { id: "porto-alegre-rs", label: "Porto Alegre/RS" },
  { id: "salvador-ba", label: "Salvador/BA" },
  { id: "recife-pe", label: "Recife/PE" },
  { id: "fortaleza-ce", label: "Fortaleza/CE" },
  { id: "goiania-go", label: "Goiânia/GO" },
  { id: "brasilia-df", label: "Brasília/DF" },
  { id: "florianopolis-sc", label: "Florianópolis/SC" },
  { id: "vitoria-es", label: "Vitória/ES" },
  { id: "belem-pa", label: "Belém/PA" },
  { id: "manaus-am", label: "Manaus/AM" },
] as const;

export const REMOTE_CITY = { id: "remoto", label: "Remoto — atuação nacional" } as const;

export const AREAS: Area[] = [
  {
    id: "operacional",
    name: "Operacional e Serviços Gerais",
    description: "Limpeza, conservação, portaria, zeladoria, copa e cozinha.",
  },
  {
    id: "logistica",
    name: "Logística e Estoque",
    description: "Recebimento, armazenagem, separação, expedição e transporte.",
  },
  {
    id: "atendimento",
    name: "Atendimento e Comercial",
    description: "Atendimento ao público, recepção, SAC e vendas internas.",
  },
  {
    id: "administrativo",
    name: "Administrativo",
    description: "Rotinas administrativas, secretariado, análise e coordenação.",
  },
  {
    id: "financeiro",
    name: "Financeiro",
    description: "Contas a pagar e receber, conciliação, análise e controladoria.",
  },
  {
    id: "rh",
    name: "Recursos Humanos",
    description: "Departamento pessoal, rotinas de RH e recrutamento e seleção.",
  },
  {
    id: "ti",
    name: "Tecnologia da Informação",
    description: "Suporte técnico, infraestrutura, desenvolvimento e dados.",
  },
  {
    id: "manutencao",
    name: "Manutenção Predial",
    description: "Jardinagem, hidráulica, elétrica e manutenção predial.",
  },
];

export const JOBS: Job[] = [];

type QuestionExtra = Partial<Omit<AssessmentQuestion, "id" | "label" | "type">>;

function short(id: string, label: string, extra: QuestionExtra = {}): AssessmentQuestion {
  return { id, label, type: "short", required: true, maxLength: 300, ...extra };
}

function long(id: string, label: string, extra: QuestionExtra = {}): AssessmentQuestion {
  return { id, label, type: "long", required: true, maxLength: 2500, ...extra };
}

function select(
  id: string,
  label: string,
  options: string[],
  extra: QuestionExtra = {},
): AssessmentQuestion {
  return { id, label, type: "select", options, required: true, maxLength: 300, ...extra };
}

const COMMON_QUESTIONS: AssessmentQuestion[] = [
  long("common_trajectory", "Conte brevemente sua trajetória profissional até hoje.", {
    minLength: 20,
    placeholder: "Áreas em que atuou, tempo de experiência e principais responsabilidades.",
  }),
  long(
    "common_previous_jobs",
    "Liste seus empregos anteriores (empresa, cargo e período). Se esta for sua primeira oportunidade, explique.",
    {
      minLength: 15,
      hint: "Se nunca atuou com carteira assinada, conte experiências informais, voluntárias ou acadêmicas.",
      placeholder: "Ex.: Empresa X — Auxiliar administrativo — 03/2022 a 11/2024",
    },
  ),
  long("common_objectives", "Quais são seus objetivos profissionais para os próximos dois anos?", {
    minLength: 15,
  }),
  long("common_motivation", "Por que você tem interesse nesta vaga e nesta empresa?", {
    minLength: 15,
  }),
  short("common_salary", "Qual é a sua expectativa salarial para a vaga? (opcional)", {
    required: false,
    maxLength: 120,
    placeholder: "Ex.: R$ 2.500 ou a combinar",
  }),
  short(
    "common_restrictions",
    "Além do horário escolhido, existe alguma restrição de dias ou horários que devamos saber? (opcional)",
    {
      required: false,
      maxLength: 300,
      placeholder: "Ex.: Não trabalho aos domingos / disponibilidade apenas à tarde",
    },
  ),
];

const AREA_QUESTIONS: Record<string, AssessmentQuestion[]> = {
  operacional: [
    select(
      "area_operacional_experiencia",
      "Qual sua experiência em rotinas operacionais de limpeza, conservação ou copa?",
      ["Nenhuma", "Até 1 ano", "De 1 a 3 anos", "Mais de 3 anos"],
    ),
    select(
      "area_operacional_esforco",
      "Você tem disponibilidade para rotinas que exigem esforço físico e uso de EPIs?",
      ["Sim, sem restrições", "Sim, com adaptações", "Não"],
    ),
  ],
  logistica: [
    select(
      "area_logistica_experiencia",
      "Qual sua experiência em estoque, recebimento, separação ou expedição?",
      ["Nenhuma", "Até 1 ano", "De 1 a 3 anos", "Mais de 3 anos"],
    ),
    short(
      "area_logistica_sistemas",
      "Você já utilizou sistema de gestão de estoque (WMS) ou ERP? Quais?",
      { required: false, placeholder: "Ex.: WMS, TOTVS, Sankhya ou planilhas." },
    ),
  ],
  atendimento: [
    select(
      "area_atendimento_experiencia",
      "Qual sua experiência com atendimento ao público ou vendas?",
      ["Nenhuma", "Até 1 ano", "De 1 a 3 anos", "Mais de 3 anos"],
    ),
    long(
      "area_atendimento_situacao",
      "Descreva uma situação difícil de atendimento que você resolveu e como lidou com ela.",
      { required: false, maxLength: 1500, minLength: 15 },
    ),
  ],
  administrativo: [
    select(
      "area_administrativo_ferramentas",
      "Qual seu domínio de ferramentas de escritório (Excel, Google Planilhas, Word)?",
      ["Básico", "Intermediário", "Avançado", "Não utilizo"],
    ),
    short("area_administrativo_sistemas", "Cite sistemas ou ERPs administrativos que você já utilizou.", {
      required: false,
      placeholder: "Ex.: TOTVS, Sankhya, SAP, sistemas próprios.",
    }),
  ],
  financeiro: [
    select(
      "area_financeiro_experiencia",
      "Qual sua experiência em rotinas financeiras?",
      ["Nenhuma", "Até 1 ano", "De 1 a 3 anos", "Mais de 3 anos"],
    ),
    short(
      "area_financeiro_rotinas",
      "Quais rotinas você já executou (contas a pagar/receber, conciliação, notas fiscais, fluxo de caixa)?",
      { required: false },
    ),
  ],
  rh: [
    select("area_rh_experiencia", "Qual sua experiência na área de Recursos Humanos?", [
      "Nenhuma",
      "Até 1 ano",
      "De 1 a 3 anos",
      "Mais de 3 anos",
    ]),
    short("area_rh_rotinas", "Cite as rotinas de RH que você já executou na prática.", {
      required: false,
      placeholder: "Ex.: admissão, folha, ponto, recrutamento, benefícios.",
    }),
  ],
  ti: [
    select("area_ti_experiencia", "Qual sua experiência profissional em Tecnologia da Informação?", [
      "Nenhuma",
      "Até 1 ano",
      "De 1 a 3 anos",
      "Mais de 3 anos",
    ]),
    short("area_ti_tecnologias", "Quais tecnologias, linguagens ou ferramentas você domina?", {
      required: true,
      placeholder: "Ex.: Windows Server, redes, SQL, React, Python.",
    }),
  ],
  manutencao: [
    select(
      "area_manutencao_formacao",
      "Você possui formação técnica ou curso profissionalizante na área de manutenção?",
      ["Sim, formação técnica", "Sim, curso profissionalizante", "Estou em formação", "Não possuo"],
    ),
    short(
      "area_manutencao_certificacoes",
      "Possui certificações de segurança ou habilitações (NR-10, NR-35, NR-33 etc.)? Informe quais.",
      { required: false, placeholder: "Ex.: NR-10 válida até 2027." },
    ),
  ],
};

type DocOptions = {
  residencia?: "required" | "optional";
  escolaridade?: "required" | "optional";
  extras?: DocumentRequirement[];
};

function buildDocs(options: DocOptions = {}): DocumentRequirement[] {
  const residencia = options.residencia ?? "required";
  const docs: DocumentRequirement[] = [
    {
      id: "doc_identidade",
      label: "Documento oficial com foto (RG ou CNH)",
      description: "Envie frente e verso, de preferência em um único arquivo legível.",
      required: true,
      accept: DOC_ACCEPT,
    },
    {
      id: "doc_residencia",
      label:
        residencia === "required"
          ? "Comprovante de residência"
          : "Comprovante de residência (opcional para vaga remota)",
      description:
        "Conta de água, luz, telefone ou extrato bancário recente. Para vaga remota, o envio é opcional.",
      required: residencia === "required",
      accept: DOC_ACCEPT,
    },
  ];

  if (options.escolaridade) {
    docs.push({
      id: "doc_escolaridade",
      label: "Comprovante de escolaridade",
      description:
        options.escolaridade === "required"
          ? "Diploma, certificado ou declaração de conclusão do ensino médio ou superior."
          : "Diploma ou declaração de escolaridade (opcional, se possuir).",
      required: options.escolaridade === "required",
      accept: DOC_ACCEPT,
    });
  }

  docs.push(...(options.extras ?? []));
  return docs;
}

function addJob(
  areaId: string,
  id: string,
  title: string,
  summary: string,
  salaryMin: number,
  salaryMax: number,
  scheduleIds: string[],
  cityMode: CityMode,
  docOptions: DocOptions,
  questions: AssessmentQuestion[],
) {
  JOBS.push({
    id,
    areaId,
    title,
    summary,
    salaryMin,
    salaryMax,
    scheduleIds,
    cityMode,
    documents: buildDocs(docOptions),
    questions,
  });
}

const DOC_CNH: DocumentRequirement = {
  id: "doc_cnh",
  label: "Carteira Nacional de Habilitação (CNH) válida",
  description: "Envie frente e verso, com o campo de observações legível (indicação de EAR, se houver).",
  required: true,
  accept: DOC_ACCEPT,
};

const DOC_MANIPULACAO: DocumentRequirement = {
  id: "doc_manipulacao",
  label: "Curso de manipulação de alimentos (opcional)",
  description: "Certificado de boas práticas na manipulação de alimentos, se possuir.",
  required: false,
  accept: DOC_ACCEPT,
};

const DOC_PORTARIA: DocumentRequirement = {
  id: "doc_curso_portaria",
  label: "Curso de porteiro ou vigilância (opcional)",
  description: "Certificado de formação ou reciclagem na área, se possuir.",
  required: false,
  accept: DOC_ACCEPT,
};

const DOC_NR10: DocumentRequirement = {
  id: "doc_nr10",
  label: "Certificado NR-10 válido",
  description: "Curso de segurança em instalações e serviços com eletricidade, dentro da validade.",
  required: true,
  accept: DOC_ACCEPT,
};

const DOC_FORMACAO_TECNICA: DocumentRequirement = {
  id: "doc_formacao_tecnica",
  label: "Comprovante de formação técnica",
  description: "Diploma ou certificado técnico compatível com a vaga (elétrica, hidráulica, HVAC ou civil).",
  required: true,
  accept: DOC_ACCEPT,
};

const DOC_CURSO_TECNICO_OPCIONAL: DocumentRequirement = {
  id: "doc_curso_tecnico",
  label: "Curso técnico ou certificação (opcional)",
  description: "Diploma, certificado ou habilitação relacionada a instalações hidráulicas, se possuir.",
  required: false,
  accept: DOC_ACCEPT,
};

const DOC_PORTFOLIO: DocumentRequirement = {
  id: "doc_portfolio",
  label: "Portfólio ou repositório (opcional)",
  description: "Envie um PDF com o link do repositório, projetos ou prints das suas entregas.",
  required: false,
  accept: DOC_ACCEPT,
};

/* Operacional e Serviços Gerais */
addJob(
  "operacional",
  "auxiliar-limpeza",
  "Auxiliar de Limpeza",
  "Manutenção da limpeza e conservação de áreas internas e externas, seguindo padrões de higiene e segurança.",
  1813,
  2120,
  ["comercial", "manha", "tarde", "escala_6x1"],
  "presencial",
  { escolaridade: "optional" },
  [
    select(
      "job_limpeza_ambiente",
      "Em quais tipos de ambiente você já realizou limpeza?",
      ["Residencial", "Comercial ou escritório", "Industrial", "Hospitalar ou escolar", "Nenhum"],
    ),
    short("job_limpeza_epi", "Você tem disponibilidade para usar uniforme e EPIs durante toda a jornada?", {
      required: true,
      placeholder: "Ex.: Sim, sem restrições.",
    }),
  ],
);

addJob(
  "operacional",
  "auxiliar-servicos-gerais",
  "Auxiliar de Serviços Gerais",
  "Apoio em limpeza, conservação, copa e pequenas demandas internas de acordo com a escala da unidade.",
  1813,
  2100,
  ["comercial", "manha", "tarde", "escala_6x1"],
  "presencial",
  { escolaridade: "optional" },
  [
    select(
      "job_sg_atividades",
      "Quais atividades você já realizou profissionalmente?",
      [
        "Limpeza e conservação",
        "Copa e cozinha",
        "Apoio de estoque",
        "Pequenos reparos",
        "Nenhuma dessas",
      ],
    ),
    short("job_sg_deslocamento", "Você consegue chegar ao local de trabalho no horário escolhido?", {
      required: true,
      placeholder: "Ex.: Sim, moro a 30 minutos de ônibus.",
    }),
  ],
);

addJob(
  "operacional",
  "porteiro",
  "Porteiro(a)",
  "Controle de acesso de pessoas e veículos, rondas e registro de ocorrências em portaria.",
  1900,
  2350,
  ["escala_12x36", "escala_6x1", "noite"],
  "presencial",
  { escolaridade: "optional", extras: [DOC_PORTARIA] },
  [
    select(
      "job_porteiro_experiencia",
      "Qual sua experiência com portaria ou controle de acesso?",
      ["Nenhuma", "Até 1 ano", "De 1 a 3 anos", "Mais de 3 anos"],
    ),
    short(
      "job_porteiro_sistemas",
      "Já utilizou sistema de controle de acesso, CFTV ou livro de rondas?",
      { required: false, placeholder: "Ex.: Sim, sistemática de ronda e registro de ocorrências." },
    ),
  ],
);

addJob(
  "operacional",
  "zelador",
  "Zelador(a)",
  "Conservação geral do condomínio, pequenos reparos e acompanhamento de prestadores de serviço.",
  1950,
  2400,
  ["comercial", "escala_6x1"],
  "presencial",
  { escolaridade: "optional" },
  [
    short(
      "job_zelador_atividades",
      "Descreva as atividades de conservação e pequenos reparos que você já executou.",
      { required: true },
    ),
    select("job_zelador_escala", "Você tem disponibilidade para atuar em escala 6x1, inclusive fins de semana?", [
      "Sim",
      "Sim, com folgas combinadas",
      "Não",
    ]),
  ],
);

addJob(
  "operacional",
  "auxiliar-copa",
  "Auxiliar de Copa e Cozinha",
  "Preparo de café, higienização de utensílios e apoio ao serviço de refeições em copa corporativa.",
  1850,
  2180,
  ["comercial", "manha", "tarde", "escala_6x1"],
  "presencial",
  { escolaridade: "optional", extras: [DOC_MANIPULACAO] },
  [
    select("job_copa_experiencia", "Qual sua experiência em copa ou cozinha?", [
      "Nenhuma",
      "Até 1 ano",
      "De 1 a 3 anos",
      "Mais de 3 anos",
    ]),
    select("job_copa_manipulacao", "Você possui curso de manipulação de alimentos?", [
      "Sim, válido",
      "Sim, vencido",
      "Não possuo",
    ]),
  ],
);

addJob(
  "operacional",
  "cozinheiro",
  "Cozinheiro(a)",
  "Preparo de refeições conforme cardápio, controle de estoque da cozinha e boas práticas de higiene.",
  2300,
  3100,
  ["comercial", "manha", "tarde", "escala_6x1"],
  "presencial",
  { escolaridade: "optional", extras: [DOC_MANIPULACAO] },
  [
    short("job_cozinheiro_pratos", "Quais tipos de refeições você tem experiência em preparar?", {
      required: true,
      placeholder: "Ex.: almoço industrial, buffet, pratos regionais.",
    }),
    select("job_cozinheiro_volume", "Qual o volume aproximado de refeições por dia em que já trabalhou?", [
      "Até 50",
      "De 50 a 200",
      "De 200 a 500",
      "Mais de 500",
      "Sem experiência",
    ]),
  ],
);

/* Logística e Estoque */
addJob(
  "logistica",
  "auxiliar-estoque",
  "Auxiliar de Estoque",
  "Recebimento, armazenagem e movimentação de mercadorias com organização e acuracidade.",
  2000,
  2600,
  ["comercial", "manha", "tarde", "escala_6x1"],
  "presencial",
  { escolaridade: "optional" },
  [
    select(
      "job_estoque_experiencia",
      "Qual sua experiência com recebimento, armazenagem ou conferência de mercadorias?",
      ["Nenhuma", "Até 1 ano", "De 1 a 3 anos", "Mais de 3 anos"],
    ),
    select("job_estoque_empilhadeira", "Você possui certificação para operar empilhadeira?", [
      "Sim, válida",
      "Sim, vencida",
      "Não",
    ]),
  ],
);

addJob(
  "logistica",
  "separador-expedidor",
  "Separador(a) / Expedidor(a)",
  "Separação de pedidos, conferência de volumes e apoio à expedição de mercadorias.",
  2050,
  2650,
  ["comercial", "manha", "tarde", "noite", "escala_6x1"],
  "presencial",
  { escolaridade: "optional" },
  [
    short("job_separador_rotina", "Descreva sua experiência com separação e expedição de pedidos.", {
      required: false,
      placeholder: "Ex.: coleta por código de barras, conferência e paletização.",
    }),
    select(
      "job_separador_ritmo",
      "Você se adapta a rotinas com metas de produtividade e trabalho em pé?",
      ["Sim, sem restrições", "Sim, com adaptações", "Não"],
    ),
  ],
);

addJob(
  "logistica",
  "conferente",
  "Conferente de Mercadorias",
  "Conferência de notas fiscais, quantidades e condições de mercadorias no recebimento e na expedição.",
  2200,
  2900,
  ["comercial", "manha", "tarde", "noite", "escala_6x1"],
  "presencial",
  { escolaridade: "required" },
  [
    short(
      "job_conferente_experiencia",
      "Conte como você confere mercadorias e resolve divergências de quantidade ou avaria.",
      { required: true },
    ),
    select("job_conferente_documentos", "Você tem experiência com nota fiscal e romaneio de carga?", [
      "Sim, muita experiência",
      "Sim, pouca experiência",
      "Não",
    ]),
  ],
);

addJob(
  "logistica",
  "motorista",
  "Motorista Entregador",
  "Entregas urbanas e regionais com responsabilidade por carga, documentação e boas práticas de direção.",
  2600,
  3600,
  ["comercial", "manha", "escala_6x1"],
  "presencial",
  { escolaridade: "optional", extras: [DOC_CNH] },
  [
    short(
      "job_motorista_cnh",
      "Informe a categoria da sua CNH, validade e há quantos anos dirige profissionalmente.",
      {
        required: true,
        placeholder: "Ex.: CNH B, válida até 08/2027, 4 anos de entregas.",
      },
    ),
    select(
      "job_motorista_ear",
      "Você possui EAR (atividade remunerada) e experiência com entregas urbanas?",
      ["Sim, ambos", "Apenas EAR", "Apenas experiência", "Nenhum dos dois"],
    ),
  ],
);

addJob(
  "logistica",
  "analista-logistica",
  "Analista de Logística",
  "Planejamento e acompanhamento de indicadores de estoque, transporte e nível de serviço.",
  3800,
  5200,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    select(
      "job_analista_logistica_sistemas",
      "Quais sistemas de logística você já utilizou?",
      ["WMS", "ERP (TOTVS, SAP, Sankhya etc.)", "Planilhas avançadas", "Nenhum desses"],
    ),
    short(
      "job_analista_logistica_indicadores",
      "Quais indicadores de logística você já acompanhou (OTIF, acuracidade, custo por entrega)?",
      { required: false },
    ),
  ],
);

/* Atendimento e Comercial */
addJob(
  "atendimento",
  "atendente",
  "Atendente",
  "Atendimento a clientes em loja ou unidade, orientação sobre produtos e registro de solicitações.",
  1950,
  2500,
  ["comercial", "comercial_estendido", "meio_periodo", "escala_6x1"],
  "presencial",
  { escolaridade: "optional" },
  [
    select("job_atendente_experiencia", "Qual sua experiência com atendimento ao público?", [
      "Nenhuma",
      "Até 1 ano",
      "De 1 a 3 anos",
      "Mais de 3 anos",
    ]),
    short(
      "job_atendente_canais",
      "Quais canais de atendimento você já utilizou (presencial, telefone, chat, WhatsApp)?",
      { required: false },
    ),
  ],
);

addJob(
  "atendimento",
  "recepcionista",
  "Recepcionista",
  "Recepção de visitantes, controle de agenda, telefonemas e apoio administrativo à unidade.",
  2000,
  2600,
  ["comercial", "comercial_estendido", "meio_periodo"],
  "presencial",
  { escolaridade: "optional" },
  [
    short(
      "job_recepcionista_experiencia",
      "Descreva sua experiência recebendo visitantes e gerenciando agenda ou telefonemas.",
      { required: false },
    ),
    select("job_recepcionista_idiomas", "Você tem conhecimento de outro idioma para atendimento?", [
      "Inglês intermediário ou avançado",
      "Espanhol intermediário ou avançado",
      "Outro idioma",
      "Somente português",
    ]),
  ],
);

addJob(
  "atendimento",
  "sac",
  "Atendente de SAC / Telemarketing",
  "Atendimento receptivo e ativo em canais remotos, registro de casos e acompanhamento de solicitações.",
  1900,
  2450,
  ["home_office", "meio_periodo"],
  "remoto",
  { residencia: "optional", escolaridade: "optional" },
  [
    select("job_sac_experiencia", "Você já atuou em SAC, central de atendimento ou telemarketing?", [
      "Sim, atendimento receptivo",
      "Sim, atendimento ativo",
      "Ambos",
      "Não",
    ]),
    short(
      "job_sac_ambiente",
      "Descreva seu ambiente de trabalho remoto (internet estável, local silencioso e computador próprio).",
      { required: true },
    ),
  ],
);

addJob(
  "atendimento",
  "vendedor-interno",
  "Vendedor(a) Interno(a)",
  "Prospecção e atendimento comercial por telefone e canais digitais, com acompanhamento de propostas.",
  2000,
  2900,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    short("job_vendedor_experiencia", "Conte sobre sua experiência em vendas internas ou atendimento comercial.", {
      required: false,
    }),
    select("job_vendedor_crm", "Você já utilizou CRM ou sistema de funil de vendas?", [
      "Sim, diariamente",
      "Sim, eventualmente",
      "Não",
    ]),
  ],
);

addJob(
  "atendimento",
  "supervisor-comercial",
  "Supervisor(a) Comercial",
  "Liderança do time comercial, definição de metas, acompanhamento de indicadores e desenvolvimento da equipe.",
  4200,
  6000,
  ["comercial"],
  "presencial",
  { escolaridade: "required" },
  [
    short("job_supervisor_equipe", "Qual o maior time de vendas que você já liderou e por quanto tempo?", {
      required: true,
    }),
    long(
      "job_supervisor_metas",
      "Descreva como você organiza metas, acompanha indicadores e desenvolve o time comercial.",
      { minLength: 20, maxLength: 1800 },
    ),
  ],
);

/* Administrativo */
addJob(
  "administrativo",
  "auxiliar-adm",
  "Auxiliar Administrativo",
  "Apoio em rotinas administrativas, organização de documentos, atendimento telefônico e lançamento de dados.",
  2100,
  2800,
  ["comercial", "comercial_estendido", "meio_periodo"],
  "presencial",
  { escolaridade: "optional" },
  [
    select(
      "job_aux_adm_rotinas",
      "Quais rotinas administrativas você já executou?",
      [
        "Atendimento telefônico",
        "Organização de documentos",
        "Lançamento de dados",
        "Compras e cotação",
        "Nenhuma dessas",
      ],
    ),
    short("job_aux_adm_office", "Quais ferramentas de escritório você utiliza com segurança?", {
      required: false,
      placeholder: "Ex.: Excel básico, e-mail, Google Planilhas.",
    }),
  ],
);

addJob(
  "administrativo",
  "assistente-adm",
  "Assistente Administrativo",
  "Execução de rotinas administrativas, emissão de relatórios e apoio a áreas internas.",
  2500,
  3400,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    short(
      "job_assistente_adm_experiencia",
      "Descreva uma rotina administrativa que você dominava por completo em um emprego anterior.",
      { required: true },
    ),
    select("job_assistente_adm_excel", "Qual seu nível de Excel ou Google Planilhas?", [
      "Básico",
      "Intermediário",
      "Avançado (funções, tabelas dinâmicas)",
      "Não utilizo",
    ]),
  ],
);

addJob(
  "administrativo",
  "secretaria",
  "Secretária(o) Executivo(a)",
  "Gestão de agenda executiva, organização de reuniões, atas e atendimento a lideranças.",
  2600,
  3600,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    short(
      "job_secretaria_experiencia",
      "Descreva sua experiência com agenda executiva, atas de reunião e atendimento a diretores.",
      { required: false },
    ),
    select("job_secretaria_viagens", "Você já organizou viagens corporativas e reembolsos?", [
      "Sim, com frequência",
      "Sim, eventualmente",
      "Não",
    ]),
  ],
);

addJob(
  "administrativo",
  "analista-adm",
  "Analista Administrativo",
  "Análise e melhoria de processos administrativos, controles internos e apoio à gestão.",
  3800,
  5300,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_analista_adm_processos",
      "Descreva um processo administrativo que você melhorou ou estruturou, explicando o antes e o depois.",
      { minLength: 20, maxLength: 1800 },
    ),
    select("job_analista_adm_erp", "Quais sistemas ERP ou ferramentas você já utilizou?", [
      "TOTVS",
      "SAP",
      "Sankhya",
      "Outros sistemas",
      "Apenas planilhas",
    ]),
  ],
);

addJob(
  "administrativo",
  "coordenador-adm",
  "Coordenador(a) Administrativo(a)",
  "Coordenação das rotinas administrativas, gestão de equipe, fornecedores e orçamento da área.",
  5000,
  6983,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_coordenador_adm_lideranca",
      "Conte sobre sua experiência liderando equipes administrativas, com tamanho do time e principais entregas.",
      { minLength: 20, maxLength: 2200 },
    ),
    short(
      "job_coordenador_adm_orcamento",
      "Você já participou da gestão de orçamento ou controle de despesas administrativas?",
      { required: true, placeholder: "Ex.: Sim, acompanhamento mensal de despesas e cotações." },
    ),
  ],
);

/* Financeiro */
addJob(
  "financeiro",
  "auxiliar-financeiro",
  "Auxiliar Financeiro",
  "Apoio em contas a pagar e receber, emissão de notas fiscais, conciliação e organização de documentos.",
  2200,
  2900,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    select("job_aux_financeiro_rotinas", "Quais rotinas financeiras você já executou?", [
      "Contas a pagar",
      "Contas a receber",
      "Emissão de notas fiscais",
      "Conciliação bancária",
      "Nenhuma dessas",
    ]),
    select("job_aux_financeiro_excel", "Qual seu nível de Excel?", [
      "Básico",
      "Intermediário",
      "Avançado",
      "Não utilizo",
    ]),
  ],
);

addJob(
  "financeiro",
  "assistente-financeiro",
  "Assistente Financeiro",
  "Execução de contas a pagar e receber, conciliação bancária e controles financeiros do dia a dia.",
  2700,
  3600,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    short(
      "job_assistente_financeiro_experiencia",
      "Descreva sua experiência com contas a pagar/receber e conciliação bancária.",
      { required: true },
    ),
    short("job_assistente_financeiro_sistemas", "Quais sistemas financeiros ou ERPs você já utilizou?", {
      required: false,
    }),
  ],
);

addJob(
  "financeiro",
  "analista-contas",
  "Analista de Contas a Pagar e Receber",
  "Gestão do ciclo financeiro, programação de pagamentos, cobrança e conciliação de recebíveis.",
  3500,
  4600,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_analista_contas_rotina",
      "Explique como você organiza o fechamento de contas a pagar e receber e evita atrasos ou divergências.",
      { minLength: 20, maxLength: 1800 },
    ),
    short(
      "job_analista_contas_erp",
      "Quais ERPs e recursos você domina (ex.: TOTVS, SAP, Sankhya, conciliação eletrônica)?",
      { required: true },
    ),
  ],
);

addJob(
  "financeiro",
  "analista-financeiro",
  "Analista Financeiro",
  "Análise de fluxo de caixa, projeções, orçamento e apoio à tomada de decisão financeira.",
  4000,
  5600,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_analista_financeiro_analise",
      "Descreva uma análise financeira que você realizou e qual decisão ela apoiou.",
      { minLength: 20, maxLength: 2000 },
    ),
    select(
      "job_analista_financeiro_fluxo",
      "Você já elaborou ou acompanhou fluxo de caixa e projeções financeiras?",
      ["Sim, mensalmente", "Sim, eventualmente", "Não"],
    ),
  ],
);

addJob(
  "financeiro",
  "analista-controladoria",
  "Analista de Controladoria",
  "Fechamento contábil, conciliações, relatórios gerenciais e suporte a auditorias.",
  4500,
  6200,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_controladoria_fechamento",
      "Descreva sua participação em fechamentos contábeis e conciliações, incluindo prazos e ferramentas.",
      { minLength: 20, maxLength: 2000 },
    ),
    short("job_controladoria_legislacao", "Qual seu conhecimento sobre CPC, IFRS ou rotinas de auditoria?", {
      required: true,
      placeholder: "Ex.: rotinas de balancete, conciliação contábil, CPC 00...",
    }),
  ],
);

/* Recursos Humanos */
addJob(
  "rh",
  "auxiliar-rh",
  "Auxiliar de RH",
  "Apoio em admissão, controle de ponto, benefícios, organização de documentos e atendimento a colaboradores.",
  2150,
  2850,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    select("job_aux_rh_rotinas", "Quais rotinas de RH você já apoiou?", [
      "Admissão e demissão",
      "Controle de ponto",
      "Benefícios",
      "Recrutamento",
      "Arquivo e documentos",
      "Nenhuma dessas",
    ]),
    short("job_aux_rh_sistemas", "Você já utilizou sistemas de folha ou ponto eletrônico?", {
      required: false,
    }),
  ],
);

addJob(
  "rh",
  "assistente-rh",
  "Assistente de RH (Departamento Pessoal)",
  "Rotinas de admissão, demissão, férias, ponto e apoio ao processamento da folha de pagamento.",
  2600,
  3500,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    short(
      "job_assistente_rh_dp",
      "Descreva sua experiência com departamento pessoal, prazos e conferência de documentos.",
      { required: false },
    ),
    select("job_assistente_rh_folha", "Você já apoiou o processamento da folha de pagamento?", [
      "Sim, sozinho(a)",
      "Sim, com supervisão",
      "Não, apenas rotinas de admissão",
      "Não",
    ]),
  ],
);

addJob(
  "rh",
  "analista-rh",
  "Analista de RH",
  "Estruturação de rotinas de RH, indicadores, desenvolvimento de políticas e apoio às lideranças.",
  3900,
  5400,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_analista_rh_projeto",
      "Conte sobre um projeto ou rotina de RH que você estruturou ou conduziu.",
      { minLength: 20, maxLength: 1800 },
    ),
    short(
      "job_analista_rh_indicadores",
      "Quais indicadores de RH você já acompanhou (turnover, absenteísmo, custo por contratação)?",
      { required: true },
    ),
  ],
);

addJob(
  "rh",
  "recrutamento",
  "Analista de Recrutamento e Seleção",
  "Condução de processos seletivos, alinhamento de vagas com gestores, entrevistas e propostas.",
  3700,
  5100,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_recrutamento_processo",
      "Descreva como você conduz um processo seletivo do alinhamento da vaga até a proposta ao candidato.",
      { minLength: 20, maxLength: 2000 },
    ),
    select("job_recrutamento_volume", "Qual o volume de contratações que você já conduziu simultaneamente?", [
      "Até 5",
      "De 6 a 15",
      "De 16 a 30",
      "Mais de 30",
    ]),
  ],
);

/* Tecnologia da Informação */
addJob(
  "ti",
  "suporte-helpdesk",
  "Técnico(a) de Suporte / Help Desk",
  "Atendimento a usuários, diagnóstico de chamados de hardware, software, redes e sistemas internos.",
  2600,
  3700,
  ["comercial", "comercial_estendido"],
  "presencial",
  { escolaridade: "optional" },
  [
    select("job_helpdesk_experiencia", "Qual sua experiência em suporte técnico a usuários?", [
      "Nenhuma",
      "Até 1 ano",
      "De 1 a 3 anos",
      "Mais de 3 anos",
    ]),
    short(
      "job_helpdesk_ferramentas",
      "Cite ferramentas e sistemas que você já suportou (Windows, redes, e-mail, ERP etc.).",
      { required: true },
    ),
  ],
);

addJob(
  "ti",
  "analista-suporte",
  "Analista de Suporte",
  "Administração de ambientes, resolução de incidentes complexos e melhoria da infraestrutura de TI.",
  3500,
  4900,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    long(
      "job_analista_suporte_caso",
      "Descreva um problema técnico complexo que você investigou e resolveu.",
      { minLength: 20, maxLength: 1800 },
    ),
    short(
      "job_analista_suporte_infra",
      "Quais tecnologias de infraestrutura você domina (redes, servidores, cloud, banco de dados)?",
      { required: true },
    ),
  ],
);

addJob(
  "ti",
  "dev-junior",
  "Desenvolvedor(a) Júnior",
  "Desenvolvimento de aplicações web, correção de defeitos e participação em revisões de código.",
  4200,
  6000,
  ["home_office"],
  "remoto",
  { residencia: "optional", escolaridade: "optional", extras: [DOC_PORTFOLIO] },
  [
    select("job_dev_stack", "Em qual stack você tem mais prática?", [
      "JavaScript/TypeScript (React, Node)",
      "Python",
      "Java",
      "PHP",
      "Outra",
    ]),
    short(
      "job_dev_projetos",
      "Descreva um projeto que você desenvolveu, indicando seu papel e as tecnologias usadas.",
      { required: true },
    ),
    short("job_dev_repositorio", "Informe o link do seu portfólio ou repositório (se houver).", {
      required: false,
      placeholder: "https://github.com/...",
    }),
  ],
);

addJob(
  "ti",
  "analista-dados",
  "Analista de Dados",
  "Modelagem de dados, construção de painéis, análise de indicadores e apoio a decisões de negócio.",
  4500,
  6500,
  ["comercial", "hibrido"],
  "hibrido",
  { escolaridade: "required" },
  [
    select("job_dados_ferramentas", "Quais ferramentas de análise você utiliza?", [
      "SQL + Power BI",
      "SQL + Python",
      "Excel avançado",
      "Tableau",
      "Outras",
    ]),
    long(
      "job_dados_indicadores",
      "Descreva um indicador ou painel que você construiu e o impacto gerado no negócio.",
      { minLength: 20, maxLength: 1800 },
    ),
  ],
);

/* Manutenção Predial */
addJob(
  "manutencao",
  "jardineiro",
  "Jardineiro(a)",
  "Manutenção de áreas verdes, poda, corte de grama, irrigação e plantio.",
  1950,
  2450,
  ["comercial", "manha", "escala_6x1"],
  "presencial",
  { escolaridade: "optional" },
  [
    select("job_jardineiro_experiencia", "Qual sua experiência com jardinagem e conservação de áreas verdes?", [
      "Nenhuma",
      "Até 1 ano",
      "De 1 a 3 anos",
      "Mais de 3 anos",
    ]),
    short(
      "job_jardineiro_atividades",
      "Quais atividades você realiza com segurança (poda, corte de grama, irrigação, plantio)?",
      { required: true },
    ),
  ],
);

addJob(
  "manutencao",
  "encanador",
  "Encanador(a)",
  "Instalação e reparo de redes hidráulicas, esgoto, caixas de inspeção e detecção de vazamentos.",
  2700,
  3700,
  ["comercial", "manha", "escala_6x1"],
  "presencial",
  { escolaridade: "optional", extras: [DOC_CURSO_TECNICO_OPCIONAL] },
  [
    short(
      "job_encanador_experiencia",
      "Descreva os tipos de instalação hidráulica e reparos que você já realizou.",
      { required: true },
    ),
    select(
      "job_encanador_esgoto",
      "Você tem experiência com redes de esgoto, caixas de inspeção e detecção de vazamentos?",
      ["Sim, ampla experiência", "Sim, pouca experiência", "Não"],
    ),
  ],
);

addJob(
  "manutencao",
  "eletricista",
  "Eletricista Predial",
  "Manutenção preventiva e corretiva de instalações elétricas prediais, quadros e iluminação.",
  2900,
  4000,
  ["comercial", "manha", "tarde", "escala_6x1"],
  "presencial",
  { escolaridade: "optional", extras: [DOC_NR10] },
  [
    short(
      "job_eletricista_experiencia",
      "Descreva sua experiência com instalações elétricas prediais (baixa tensão, quadros, manutenção preventiva).",
      { required: true },
    ),
    short("job_eletricista_nr10", "Informe o número e a validade do seu certificado NR-10.", {
      required: true,
      placeholder: "Ex.: certificado válido até 06/2027.",
    }),
  ],
);

addJob(
  "manutencao",
  "tecnico-manutencao",
  "Técnico(a) de Manutenção",
  "Manutenção preventiva e corretiva multidisciplinar em edificações, com registro de ordens de serviço.",
  3000,
  4200,
  ["comercial", "manha", "tarde", "escala_6x1"],
  "presencial",
  { escolaridade: "optional", extras: [DOC_FORMACAO_TECNICA] },
  [
    select("job_tecnico_manutencao_especialidade", "Qual sua principal especialidade em manutenção?", [
      "Elétrica",
      "Hidráulica",
      "Climatização (HVAC)",
      "Civil",
      "Multiuso",
    ]),
    long(
      "job_tecnico_manutencao_rotina",
      "Descreva uma manutenção preventiva ou corretiva que você executou do diagnóstico à conclusão.",
      { minLength: 20, maxLength: 1800 },
    ),
  ],
);

export function getAreaById(areaId: string): Area | undefined {
  return AREAS.find((area) => area.id === areaId);
}

export function getJobById(jobId: string): Job | undefined {
  return JOBS.find((job) => job.id === jobId);
}

export function getJobsByArea(areaId: string): Job[] {
  return JOBS.filter((job) => job.areaId === areaId);
}

export function getScheduleById(scheduleId: string): { id: string; label: string } | undefined {
  return SCHEDULES.find((schedule) => schedule.id === scheduleId);
}

export function getCityById(cityId: string): { id: string; label: string } | undefined {
  if (cityId === REMOTE_CITY.id) return REMOTE_CITY;
  return CITIES.find((city) => city.id === cityId);
}

export function getCityOptionsForJob(job: Job): Array<{ id: string; label: string }> {
  return job.cityMode === "remoto" ? [REMOTE_CITY] : [...CITIES];
}

export function getScheduleOptionsForJob(job: Job): Array<{ id: string; label: string }> {
  return job.scheduleIds
    .map((id) => getScheduleById(id))
    .filter((schedule): schedule is { id: string; label: string } => Boolean(schedule));
}

export function getAssessmentForJob(job: Job): AssessmentForm {
  const common: GroupedAssessmentQuestion[] = COMMON_QUESTIONS.map((question) => ({
    ...question,
    section: "common" as const,
  }));
  const area: GroupedAssessmentQuestion[] = (AREA_QUESTIONS[job.areaId] ?? []).map((question) => ({
    ...question,
    section: "area" as const,
  }));
  const jobQuestions: GroupedAssessmentQuestion[] = job.questions.map((question) => ({
    ...question,
    section: "job" as const,
  }));

  return {
    groups: { common, area, job: jobQuestions },
    questions: [...common, ...area, ...jobQuestions],
    documents: job.documents,
  };
}

export const SALARY_RANGE = {
  min: 1813,
  max: 6983,
} as const;
