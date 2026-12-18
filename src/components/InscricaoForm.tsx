import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Link } from "@tanstack/react-router";
import {
  AREAS,
  MODALITY_LABELS,
  MODALITY_TONES,
  getAssessmentForJob,
  getCityOptionsForJob,
  getJobById,
  getJobsByArea,
  getScheduleOptionsForJob,
} from "@/lib/jobs";
import { formatBRL } from "@/lib/format";
import {
  CV_ACCEPT,
  MAX_FILE_BYTES,
  UF_OPTIONS,
  formatBytes,
  formatCpfInput,
  formatPhoneInput,
  isValidCpf,
  onlyDigits,
} from "@/lib/recruitment-types";
import { copyToClipboard, readApiMessage } from "@/lib/client";
import { saveApplication } from "@/lib/saved-applications";

const INITIAL_FORM = {
  fullName: "",
  cpf: "",
  birthDate: "",
  email: "",
  phone: "",
  residenceCity: "",
  residenceState: "",
  areaId: "",
  jobId: "",
  cityId: "",
  scheduleId: "",
  summary: "",
  lgpd: false,
};

type FormState = typeof INITIAL_FORM;

type Confirmation = {
  token: string;
  protocol: string;
  link: string;
};

const CV_EXTENSIONS = [".pdf", ".doc", ".docx"];

function validateCvFile(file: File): string | null {
  const dot = file.name.lastIndexOf(".");
  const extension = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
  if (!CV_EXTENSIONS.includes(extension)) {
    return "Formato inválido. Anexe o currículo em PDF, DOC ou DOCX.";
  }
  if (file.size <= 0) return "O arquivo selecionado está vazio.";
  if (file.size > MAX_FILE_BYTES) return "O currículo excede o limite de 5 MB.";
  return null;
}

function checkBirthDate(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "Informe sua data de nascimento.";
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return "Informe uma data de nascimento válida.";
  }
  const now = new Date();
  let age = now.getUTCFullYear() - year;
  const hadBirthday =
    now.getUTCMonth() > month - 1 ||
    (now.getUTCMonth() === month - 1 && now.getUTCDate() >= day);
  if (!hadBirthday) age -= 1;
  if (age < 16) return "É necessário ter pelo menos 16 anos para se inscrever nas vagas.";
  if (age > 90) return "Confira a data de nascimento informada.";
  return null;
}

export function InscricaoForm() {
  const [form, setForm] = useState<FormState>({ ...INITIAL_FORM });
  const [curriculum, setCurriculum] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Confirmation | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const maxBirthDate = useMemo(() => {
    const date = new Date();
    date.setFullYear(date.getFullYear() - 16);
    return date.toISOString().slice(0, 10);
  }, []);

  const jobs = useMemo(
    () => (form.areaId ? getJobsByArea(form.areaId) : []),
    [form.areaId],
  );
  const selectedJob = useMemo(() => getJobById(form.jobId), [form.jobId]);
  const cityOptions = useMemo(
    () => (selectedJob ? getCityOptionsForJob(selectedJob) : []),
    [selectedJob],
  );
  const scheduleOptions = useMemo(
    () => (selectedJob ? getScheduleOptionsForJob(selectedJob) : []),
    [selectedJob],
  );
  const assessmentSummary = useMemo(() => {
    if (!selectedJob) return null;
    const definition = getAssessmentForJob(selectedJob);
    return {
      questions: definition.questions.length,
      requiredDocuments: definition.documents.filter((doc) => doc.required).length,
    };
  }, [selectedJob]);

  function clearErrors(keys: string[]) {
    setErrors((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const key of keys) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : previous;
    });
  }

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    clearErrors([key]);
    setSubmitError("");
  }

  function handleAreaChange(value: string) {
    setForm((previous) => ({
      ...previous,
      areaId: value,
      jobId: "",
      cityId: "",
      scheduleId: "",
    }));
    clearErrors(["areaId", "jobId", "cityId", "scheduleId"]);
    setSubmitError("");
  }

  function handleJobChange(value: string) {
    const job = getJobById(value);
    const cities = job ? getCityOptionsForJob(job) : [];
    const schedules = job ? getScheduleOptionsForJob(job) : [];
    setForm((previous) => ({
      ...previous,
      jobId: value,
      cityId: cities.length === 1 ? cities[0].id : "",
      scheduleId: schedules.length === 1 ? schedules[0].id : "",
    }));
    clearErrors(["jobId", "cityId", "scheduleId"]);
    setSubmitError("");
  }

  function handleCurriculumChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    if (!file) {
      setCurriculum(null);
      return;
    }
    const problem = validateCvFile(file);
    if (problem) {
      setCurriculum(null);
      setErrors((previous) => ({ ...previous, curriculum: problem }));
      event.currentTarget.value = "";
      return;
    }
    setCurriculum(file);
    clearErrors(["curriculum"]);
    setSubmitError("");
  }

  function removeCurriculum() {
    setCurriculum(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    const fullName = form.fullName.trim();
    if (fullName.length < 5 || fullName.split(/\s+/).length < 2) {
      next.fullName = "Informe seu nome completo (nome e sobrenome).";
    }
    if (!isValidCpf(form.cpf)) {
      next.cpf = "CPF inválido. Confira os números informados.";
    }
    const birthProblem = checkBirthDate(form.birthDate);
    if (birthProblem) next.birthDate = birthProblem;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      next.email = "Informe um e-mail válido.";
    }
    const phoneDigits = onlyDigits(form.phone);
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      next.phone = "Informe um telefone válido com DDD.";
    }
    if (form.residenceCity.trim().length < 2) {
      next.residenceCity = "Informe a cidade onde você mora.";
    }
    if (!form.residenceState) next.residenceState = "Selecione o estado (UF).";
    if (!form.areaId) next.areaId = "Selecione a área de interesse.";
    if (!form.jobId) next.jobId = "Selecione a vaga de interesse.";
    if (!form.cityId) next.cityId = "Selecione a cidade de atuação.";
    if (!form.scheduleId) next.scheduleId = "Selecione uma disponibilidade de horário.";
    if (form.summary.length > 1200) {
      next.summary = "O resumo profissional deve ter no máximo 1.200 caracteres.";
    }
    if (!form.lgpd) next.lgpd = "É necessário autorizar o tratamento dos dados.";
    if (!curriculum) next.curriculum = "Anexe seu currículo em PDF, DOC ou DOCX.";
    return next;
  }

  function focusFirstError(nextErrors: Record<string, string>) {
    const firstKey = Object.keys(nextErrors)[0];
    if (!firstKey) return;
    requestAnimationFrame(() => {
      const element = document.getElementById(firstKey);
      if (!element) return;
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      try {
        (element as HTMLElement).focus({ preventScroll: true });
      } catch {
        // alguns navegadores não aceitam preventScroll
      }
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      focusFirstError(nextErrors);
      return;
    }
    if (!curriculum) return;

    setErrors({});
    setSubmitError("");
    setSubmitting(true);

    const body = new FormData();
    body.set("fullName", form.fullName.trim());
    body.set("cpf", onlyDigits(form.cpf));
    body.set("birthDate", form.birthDate);
    body.set("email", form.email.trim());
    body.set("phone", onlyDigits(form.phone));
    body.set("residenceCity", form.residenceCity.trim());
    body.set("residenceState", form.residenceState);
    body.set("areaId", form.areaId);
    body.set("jobId", form.jobId);
    body.set("cityId", form.cityId);
    body.set("scheduleId", form.scheduleId);
    body.set("summary", form.summary);
    body.set("lgpd", form.lgpd ? "true" : "false");
    body.set("curriculum", curriculum, curriculum.name);

    type ApiPayload = {
      token?: string;
      protocol?: string;
      links?: { tracking?: string };
      message?: string;
      error?: string;
      messages?: { error?: string };
    };

    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
      });
      const payload = (await response.json().catch(() => null)) as ApiPayload | null;
      if (!response.ok) {
        throw new Error(
          readApiMessage(payload, "Não foi possível enviar a inscrição agora. Tente novamente."),
        );
      }
      const token = typeof payload?.token === "string" ? payload.token : "";
      const protocol = typeof payload?.protocol === "string" ? payload.protocol : "";
      const trackingPath =
        typeof payload?.links?.tracking === "string"
          ? payload.links.tracking
          : `/candidatura?c=${token}`;
      if (!token) {
        throw new Error(
          "A inscrição foi processada, mas o link de acompanhamento não foi retornado. Fale com o RH.",
        );
      }
      const areaName = AREAS.find((area) => area.id === form.areaId)?.name ?? "";
      const cityLabel = cityOptions.find((city) => city.id === form.cityId)?.label ?? "";
      saveApplication({
        token,
        protocol,
        fullName: form.fullName.trim(),
        jobTitle: selectedJob?.title ?? "",
        areaName,
        cityLabel,
      });
      setResult({
        token,
        protocol,
        link: `${window.location.origin}${trackingPath}`,
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível enviar a inscrição agora. Tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function copyTrackingLink() {
    if (!result) return;
    const ok = await copyToClipboard(result.link);
    setCopyStatus(
      ok
        ? "Link copiado para a área de transferência."
        : "Não foi possível copiar automaticamente. Selecione o link e copie manualmente.",
    );
  }

  if (result) {
    return (
      <section
        className="panel confirmation-panel"
        aria-labelledby="inscricao-enviada-title"
        id="confirmacao-inscricao"
      >
        <div className="confirmation-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="m5 12 4 4L19 6" />
          </svg>
        </div>
        <p className="panel-kicker">Inscrição recebida</p>
        <h2 id="inscricao-enviada-title">Sua inscrição foi enviada</h2>
        <p className="confirmation-lead">
          Recebemos seus dados e seu currículo. O RH vai analisar a inscrição e, se aprovada,
          liberar a etapa de avaliação neste mesmo link.
        </p>

        <div className="protocol-box">
          <span>Protocolo da candidatura</span>
          <strong>{result.protocol}</strong>
        </div>

        <div className="notice info">
          <strong>Guarde este link.</strong> Ele é a sua chave de acesso para acompanhar o
          processo e enviar a avaliação em qualquer aparelho. Também salvamos esta candidatura
          neste navegador, na aba <strong>Minhas candidaturas</strong>. Não compartilhe o
          endereço com outras pessoas.
        </div>

        <div className="link-box">
          <code>{result.link}</code>
        </div>

        <div className="confirmation-actions">
          <Link
            to="/candidatura"
            search={{ c: result.token }}
            className="button button-primary"
          >
            Acompanhar minha candidatura
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <button type="button" className="button button-secondary" onClick={() => void copyTrackingLink()}>
            Copiar link de acompanhamento
          </button>
          <Link to="/minhas-candidaturas" className="button button-ghost">
            Minhas candidaturas
          </Link>
        </div>
        <p className="form-note" role="status" aria-live="polite">
          {copyStatus ||
            "A avaliação será liberada pelo RH após a análise da inscrição. Você não precisa reenviar a inscrição."}
        </p>
      </section>
    );
  }

  return (
    <form className="recruit-form" onSubmit={handleSubmit} noValidate>
      {submitError ? (
        <p className="notice error" role="alert">
          {submitError}
        </p>
      ) : null}

      <section className="panel form-panel" aria-labelledby="dados-pessoais-title">
        <div className="panel-header">
          <p className="panel-kicker">Etapa 1 · Seus dados</p>
          <h2 id="dados-pessoais-title">Dados pessoais</h2>
          <p>Usados apenas para o processo seletivo e para a futura admissão.</p>
        </div>
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="fullName">
              Nome completo <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              id="fullName"
              type="text"
              autoComplete="name"
              maxLength={150}
              value={form.fullName}
              onChange={(event) => setField("fullName", event.currentTarget.value)}
              placeholder="Como consta em um documento oficial"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "fullName-error" : undefined}
              required
            />
            {errors.fullName ? (
              <p id="fullName-error" className="error">{errors.fullName}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="cpf">
              CPF <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              id="cpf"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={14}
              value={form.cpf}
              onChange={(event) => setField("cpf", formatCpfInput(event.currentTarget.value))}
              placeholder="000.000.000-00"
              aria-invalid={Boolean(errors.cpf)}
              aria-describedby={errors.cpf ? "cpf-error" : undefined}
              required
            />
            {errors.cpf ? <p id="cpf-error" className="error">{errors.cpf}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="birthDate">
              Data de nascimento <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              id="birthDate"
              type="date"
              autoComplete="bday"
              max={maxBirthDate}
              value={form.birthDate}
              onChange={(event) => setField("birthDate", event.currentTarget.value)}
              aria-invalid={Boolean(errors.birthDate)}
              aria-describedby={errors.birthDate ? "birthDate-error" : undefined}
              required
            />
            {errors.birthDate ? (
              <p id="birthDate-error" className="error">{errors.birthDate}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="email">
              E-mail <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              maxLength={160}
              value={form.email}
              onChange={(event) => setField("email", event.currentTarget.value)}
              placeholder="nome@exemplo.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              required
            />
            {errors.email ? <p id="email-error" className="error">{errors.email}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="phone">
              Telefone / WhatsApp <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={15}
              value={form.phone}
              onChange={(event) => setField("phone", formatPhoneInput(event.currentTarget.value))}
              placeholder="(11) 99999-9999"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "phone-error" : undefined}
              required
            />
            {errors.phone ? <p id="phone-error" className="error">{errors.phone}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="residenceCity">
              Cidade onde mora <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              id="residenceCity"
              type="text"
              autoComplete="address-level2"
              maxLength={100}
              value={form.residenceCity}
              onChange={(event) => setField("residenceCity", event.currentTarget.value)}
              placeholder="Ex.: São Paulo"
              aria-invalid={Boolean(errors.residenceCity)}
              aria-describedby={errors.residenceCity ? "residenceCity-error" : undefined}
              required
            />
            {errors.residenceCity ? (
              <p id="residenceCity-error" className="error">{errors.residenceCity}</p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="residenceState">
              Estado (UF) <span className="required" aria-hidden="true">*</span>
            </label>
            <select
              id="residenceState"
              autoComplete="address-level1"
              value={form.residenceState}
              onChange={(event) => setField("residenceState", event.currentTarget.value)}
              aria-invalid={Boolean(errors.residenceState)}
              aria-describedby={errors.residenceState ? "residenceState-error" : undefined}
              required
            >
              <option value="">Selecione</option>
              {UF_OPTIONS.map((uf) => (
                <option key={uf} value={uf}>{uf}</option>
              ))}
            </select>
            {errors.residenceState ? (
              <p id="residenceState-error" className="error">{errors.residenceState}</p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="panel form-panel" aria-labelledby="vaga-title">
        <div className="panel-header">
          <p className="panel-kicker">Vaga de interesse</p>
          <h2 id="vaga-title">Área, vaga, cidade e horário</h2>
          <p>
            As perguntas da avaliação e os documentos exigidos variam conforme a área e a vaga
            escolhidas.
          </p>
        </div>
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="areaId">
              Área de interesse <span className="required" aria-hidden="true">*</span>
            </label>
            <select
              id="areaId"
              value={form.areaId}
              onChange={(event) => handleAreaChange(event.currentTarget.value)}
              aria-invalid={Boolean(errors.areaId)}
              aria-describedby={errors.areaId ? "areaId-error" : undefined}
              required
            >
              <option value="">Selecione a área</option>
              {AREAS.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </select>
            {errors.areaId ? <p id="areaId-error" className="error">{errors.areaId}</p> : null}
          </div>

          <div className="field full">
            <label htmlFor="jobId">
              Vaga <span className="required" aria-hidden="true">*</span>
            </label>
            <select
              id="jobId"
              value={form.jobId}
              onChange={(event) => handleJobChange(event.currentTarget.value)}
              disabled={!form.areaId}
              aria-invalid={Boolean(errors.jobId)}
              aria-describedby={errors.jobId ? "jobId-error" : undefined}
              required
            >
              <option value="">
                {form.areaId ? "Selecione a vaga" : "Escolha primeiro a área"}
              </option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
            {errors.jobId ? <p id="jobId-error" className="error">{errors.jobId}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="cityId">
              Cidade de atuação <span className="required" aria-hidden="true">*</span>
            </label>
            <select
              id="cityId"
              value={form.cityId}
              onChange={(event) => setField("cityId", event.currentTarget.value)}
              disabled={!selectedJob}
              aria-invalid={Boolean(errors.cityId)}
              aria-describedby={errors.cityId ? "cityId-error" : undefined}
              required
            >
              <option value="">
                {!selectedJob
                  ? "Escolha primeiro a vaga"
                  : cityOptions.length === 1
                    ? cityOptions[0].label
                    : "Selecione a cidade"}
              </option>
              {cityOptions.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.label}
                </option>
              ))}
            </select>
            {errors.cityId ? <p id="cityId-error" className="error">{errors.cityId}</p> : null}
          </div>

          <div className="field">
            <label htmlFor="scheduleId">
              Disponibilidade de horário <span className="required" aria-hidden="true">*</span>
            </label>
            <select
              id="scheduleId"
              value={form.scheduleId}
              onChange={(event) => setField("scheduleId", event.currentTarget.value)}
              disabled={!selectedJob}
              aria-invalid={Boolean(errors.scheduleId)}
              aria-describedby={errors.scheduleId ? "scheduleId-error" : undefined}
              required
            >
              <option value="">
                {!selectedJob
                  ? "Escolha primeiro a vaga"
                  : scheduleOptions.length === 1
                    ? scheduleOptions[0].label
                    : "Selecione o horário"}
              </option>
              {scheduleOptions.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {schedule.label}
                </option>
              ))}
            </select>
            {errors.scheduleId ? (
              <p id="scheduleId-error" className="error">{errors.scheduleId}</p>
            ) : null}
          </div>

          {selectedJob && assessmentSummary ? (
            <div className="job-preview full">
              <div className="job-preview-head">
                <div>
                  <span className="job-preview-area">
                    {AREAS.find((area) => area.id === selectedJob.areaId)?.name}
                  </span>
                  <strong>{selectedJob.title}</strong>
                </div>
                <span className={`status-pill tone-${MODALITY_TONES[selectedJob.cityMode]}`}>
                  {MODALITY_LABELS[selectedJob.cityMode]}
                </span>
              </div>
              <p>{selectedJob.summary}</p>
              <div className="job-preview-grid">
                <div>
                  <span>Faixa salarial informativa</span>
                  <strong>
                    {formatBRL(selectedJob.salaryMin)} a {formatBRL(selectedJob.salaryMax)}
                  </strong>
                </div>
                <div>
                  <span>Etapa de avaliação desta vaga</span>
                  <strong>
                    {assessmentSummary.questions} perguntas e {assessmentSummary.requiredDocuments}{" "}
                    {assessmentSummary.requiredDocuments === 1
                      ? "documento obrigatório"
                      : "documentos obrigatórios"}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <p className="form-inline-hint full">
              Selecione uma vaga para ver a faixa salarial e as etapas específicas. Há vagas
              operacionais, administrativas, financeiras, de atendimento, logística, RH,
              tecnologia e manutenção.
            </p>
          )}
        </div>
        <p className="form-note form-note-tight">
          As vagas presenciais e híbridas ficam disponíveis nas cidades listadas no campo de
          atuação. Vagas remotas aparecem como “Remoto — atuação nacional”.
        </p>
      </section>

      <section className="panel form-panel" aria-labelledby="curriculo-title">
        <div className="panel-header">
          <p className="panel-kicker">Currículo</p>
          <h2 id="curriculo-title">Currículo e apresentação</h2>
          <p>
            Anexe seu currículo atualizado. O resumo profissional é opcional e ajuda o RH na
            triagem.
          </p>
        </div>
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="curriculum">
              Currículo <span className="required" aria-hidden="true">*</span>
            </label>
            <input
              ref={fileInputRef}
              id="curriculum"
              name="curriculum"
              type="file"
              accept={CV_ACCEPT}
              onChange={handleCurriculumChange}
              className="file-input"
              aria-invalid={Boolean(errors.curriculum)}
              aria-describedby={errors.curriculum ? "curriculum-error" : "curriculum-hint"}
              required
            />
            <p id="curriculum-hint" className="field-hint">
              Formatos aceitos: PDF, DOC ou DOCX · tamanho máximo de 5 MB.
            </p>
            {errors.curriculum ? (
              <p id="curriculum-error" className="error">{errors.curriculum}</p>
            ) : null}
            {curriculum ? (
              <div className="file-selected">
                <span>
                  {curriculum.name} · {formatBytes(curriculum.size)}
                </span>
                <button type="button" className="text-button" onClick={removeCurriculum}>
                  Remover
                </button>
              </div>
            ) : null}
          </div>

          <div className="field full">
            <label htmlFor="summary">
              Resumo profissional <span className="optional-tag">opcional</span>
            </label>
            <textarea
              id="summary"
              rows={4}
              maxLength={1200}
              value={form.summary}
              onChange={(event) => setField("summary", event.currentTarget.value)}
              placeholder="Conte em poucas linhas sua experiência, principais atividades e o que busca na próxima oportunidade."
              aria-invalid={Boolean(errors.summary)}
              aria-describedby={errors.summary ? "summary-error" : "summary-hint"}
            />
            <p id="summary-hint" className="field-hint">
              Até 1.200 caracteres. {form.summary.length}/1200
            </p>
            {errors.summary ? <p id="summary-error" className="error">{errors.summary}</p> : null}
          </div>
        </div>
      </section>

      <section className="panel form-panel" aria-labelledby="envio-title">
        <div className="panel-header">
          <p className="panel-kicker">Autorização e envio</p>
          <h2 id="envio-title">Antes de enviar</h2>
          <p>
            Confira os dados informados. Depois do envio, você receberá um link individual de
            acompanhamento.
          </p>
        </div>

        <div className={`consent-box${errors.lgpd ? " has-error" : ""}`}>
          <label htmlFor="lgpd" className="consent-label">
            <input
              id="lgpd"
              type="checkbox"
              checked={form.lgpd}
              onChange={(event) => setField("lgpd", event.currentTarget.checked)}
              aria-invalid={Boolean(errors.lgpd)}
              aria-describedby={errors.lgpd ? "lgpd-error" : "lgpd-hint"}
              required
            />
            <span>
              Autorizo o tratamento dos meus dados pessoais e dos arquivos enviados para fins de
              recrutamento, avaliação e eventual admissão, conforme a Lei nº 13.709/2018 (LGPD).{" "}
              <span className="required" aria-hidden="true">*</span>
            </span>
          </label>
          <p id="lgpd-hint" className="field-hint">
            Os dados são acessados apenas pelo RH e usados neste processo seletivo.
          </p>
          {errors.lgpd ? <p id="lgpd-error" className="error">{errors.lgpd}</p> : null}
        </div>

        <div className="form-actions">
          <button type="submit" className="button button-primary button-submit" disabled={submitting}>
            {submitting ? "Enviando inscrição…" : "Enviar inscrição"}
            {!submitting ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            ) : null}
          </button>
          <p className="form-note">
            A inscrição e a avaliação são gratuitas. A etapa admissional pode envolver uma taxa de
            exame, informada com transparência na página de admissão.
          </p>
        </div>
      </section>
    </form>
  );
}
