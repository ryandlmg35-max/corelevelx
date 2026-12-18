import { useMemo, useRef, useState, type FormEvent } from "react";
import type { DocumentRequirement, GroupedAssessmentQuestion } from "@/lib/jobs";
import { readApiMessage } from "@/lib/client";
import {
  MAX_FILE_BYTES,
  formatBytes,
  type PublicApplication,
} from "@/lib/recruitment-types";

function validateDocFile(file: File, requirement: DocumentRequirement): string | null {
  const allowed = requirement.accept
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  const dot = file.name.lastIndexOf(".");
  const extension = dot >= 0 ? file.name.slice(dot).toLowerCase() : "";
  if (!extension || !allowed.includes(extension)) {
    return `Formato inválido para “${requirement.label}”. Envie ${requirement.accept.replaceAll(",", ", ")}.`;
  }
  if (file.size <= 0) return "O arquivo selecionado está vazio.";
  if (file.size > MAX_FILE_BYTES) {
    return `O arquivo de “${requirement.label}” excede o limite de 5 MB.`;
  }
  return null;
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

function QuestionField({
  question,
  value,
  error,
  onChange,
}: {
  question: GroupedAssessmentQuestion;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const id = `answer_${question.id}`;
  const hintId = question.hint ? `${id}-hint` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`question-block${error ? " has-error" : ""}`}>
      <label className="question-label" htmlFor={id}>
        {question.label}{" "}
        {question.required ? (
          <span className="required" aria-hidden="true">*</span>
        ) : (
          <span className="optional-tag">opcional</span>
        )}
      </label>
      {question.hint ? (
        <p id={hintId ?? undefined} className="field-hint">
          {question.hint}
        </p>
      ) : null}

      {question.type === "long" ? (
        <textarea
          id={id}
          rows={5}
          maxLength={question.maxLength}
          value={value}
          placeholder={question.placeholder}
          onChange={(event) => onChange(event.currentTarget.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          aria-required={question.required}
          required={question.required}
        />
      ) : question.type === "select" ? (
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          aria-required={question.required}
          required={question.required}
        >
          <option value="">Selecione uma opção</option>
          {(question.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          type="text"
          maxLength={question.maxLength}
          value={value}
          placeholder={question.placeholder}
          onChange={(event) => onChange(event.currentTarget.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          aria-required={question.required}
          required={question.required}
        />
      )}

      <div className="question-meta">
        <span>
          Máximo de {question.maxLength} caracteres
          {question.minLength ? ` · mínimo de ${question.minLength}` : ""}
        </span>
        <span>
          {value.length}/{question.maxLength}
        </span>
      </div>
      {error ? (
        <p id={errorId ?? undefined} className="error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function AssessmentForm({
  application,
  token,
  onSubmitted,
}: {
  application: PublicApplication;
  token: string;
  onSubmitted: (application: PublicApplication) => void;
}) {
  const definition = application.assessment.form;
  const [answers, setAnswers] = useState<Record<string, string>>(() => ({
    ...(application.assessment.existingAnswers ?? {}),
  }));
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});

  const existingDocuments = useMemo(() => {
    const map = new Map<string, { originalName: string; size: number }>();
    for (const document of application.assessment.documents) {
      if (document.requirementId) {
        map.set(document.requirementId, {
          originalName: document.originalName,
          size: document.size,
        });
      }
    }
    return map;
  }, [application.assessment.documents]);

  if (!definition) {
    return (
      <p className="notice warning">
        As perguntas desta avaliação não estão disponíveis neste momento. Atualize a página ou
        consulte a página de acompanhamento.
      </p>
    );
  }

  const questions = definition.questions;
  const documents = definition.documents;

  function clearError(key: string) {
    setErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
    setSubmitError("");
  }

  function setAnswer(questionId: string, value: string) {
    setAnswers((previous) => ({ ...previous, [questionId]: value }));
    clearError(`answer_${questionId}`);
  }

  function handleDocChange(requirement: DocumentRequirement, file: File | null) {
    const key = `doc_${requirement.id}`;
    const input = fileInputs.current[requirement.id];
    if (!file) {
      setFiles((previous) => ({ ...previous, [requirement.id]: null }));
      return;
    }
    const problem = validateDocFile(file, requirement);
    if (problem) {
      setFiles((previous) => ({ ...previous, [requirement.id]: null }));
      setErrors((previous) => ({ ...previous, [key]: problem }));
      if (input) input.value = "";
      return;
    }
    setFiles((previous) => ({ ...previous, [requirement.id]: file }));
    clearError(key);
  }

  function removeDoc(requirementId: string) {
    setFiles((previous) => ({ ...previous, [requirementId]: null }));
    const input = fileInputs.current[requirementId];
    if (input) input.value = "";
    clearError(`doc_${requirementId}`);
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    for (const question of questions) {
      const key = `answer_${question.id}`;
      const value = (answers[question.id] ?? "").trim();
      if (!value) {
        if (question.required) {
          next[key] =
            question.type === "select"
              ? "Selecione uma opção."
              : "Responda a esta pergunta.";
        }
        continue;
      }
      if (value.length > question.maxLength) {
        next[key] = `A resposta excede o limite de ${question.maxLength} caracteres.`;
      } else if (question.minLength && value.length < question.minLength) {
        next[key] = `Escreva pelo menos ${question.minLength} caracteres.`;
      } else if (
        question.type === "select" &&
        question.options &&
        !question.options.includes(value)
      ) {
        next[key] = "Selecione uma opção válida.";
      }
    }

    for (const requirement of documents) {
      const key = `doc_${requirement.id}`;
      const file = files[requirement.id] ?? null;
      const existing = existingDocuments.has(requirement.id);
      if (file) {
        const problem = validateDocFile(file, requirement);
        if (problem) next[key] = problem;
      } else if (requirement.required && !existing) {
        next[key] = "Anexe este documento.";
      }
    }
    return next;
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

    setErrors({});
    setSubmitError("");
    setSubmitting(true);

    const body = new FormData();
    for (const question of questions) {
      body.set(`answer_${question.id}`, (answers[question.id] ?? "").trim());
    }
    for (const requirement of documents) {
      const file = files[requirement.id];
      if (file) body.set(`doc_${requirement.id}`, file, file.name);
    }

    try {
      const response = await fetch(`/api/applications/${token}/assessment`, {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
      });
      const payload = (await response.json().catch(() => null)) as {
        application?: PublicApplication;
      } | null;
      if (!response.ok) {
        throw new Error(
          readApiMessage(
            payload,
            "Não foi possível enviar a avaliação agora. Tente novamente em alguns instantes.",
          ),
        );
      }
      if (!payload?.application || typeof payload.application !== "object") {
        throw new Error(
          "A avaliação foi processada, mas não foi possível confirmar o envio. Atualize a página de acompanhamento.",
        );
      }
      onSubmitted(payload.application);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setSubmitError(
        cause instanceof Error
          ? cause.message
          : "Não foi possível enviar a avaliação agora. Tente novamente.",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  const groups = [
    {
      key: "common",
      kicker: "Trajetória e motivação",
      title: "Sobre você e sua trajetória",
      description:
        "Conte sobre sua experiência profissional, empregos anteriores, objetivos e motivação para esta vaga.",
      questions: definition.groups.common,
    },
    {
      key: "area",
      kicker: "Perguntas da área",
      title: `Área de ${application.interest.areaName}`,
      description:
        "Estas perguntas ajudam o RH a entender sua experiência na área escolhida.",
      questions: definition.groups.area,
    },
    {
      key: "job",
      kicker: "Perguntas da vaga",
      title: application.interest.jobTitle,
      description:
        "Perguntas específicas definidas para a vaga selecionada na inscrição.",
      questions: definition.groups.job,
    },
  ].filter((group) => group.questions.length > 0);

  return (
    <form className="recruit-form" onSubmit={handleSubmit} noValidate>
      <section className="panel form-panel assessment-intro-panel">
        <div className="panel-header">
          <p className="panel-kicker">Questionário e documentos</p>
          <h2>Avaliação da candidatura</h2>
          <p>
            As perguntas e os documentos abaixo foram definidos para a vaga{" "}
            <strong>{application.interest.jobTitle}</strong>. Responda com atenção e confira tudo
            antes de enviar.
          </p>
        </div>
        <div className="assessment-meta">
          <div>
            <span>Vaga</span>
            <strong>{application.interest.jobTitle}</strong>
          </div>
          <div>
            <span>Área</span>
            <strong>{application.interest.areaName}</strong>
          </div>
          <div>
            <span>Perguntas</span>
            <strong>{questions.length}</strong>
          </div>
          <div>
            <span>Documentos obrigatórios</span>
            <strong>{documents.filter((document) => document.required).length}</strong>
          </div>
        </div>
        <p className="assessment-note">
          Campos marcados com <span className="required" aria-hidden="true">*</span> são
          obrigatórios. Você pode preencher com calma: as respostas só são enviadas ao clicar em
          “Enviar avaliação” ao final da página.
        </p>
      </section>

      {groups.map((group) => (
        <section
          key={group.key}
          className="panel form-panel assessment-section"
          aria-labelledby={`assessment-group-${group.key}`}
        >
          <div className="panel-header">
            <p className="panel-kicker">{group.kicker}</p>
            <h2 id={`assessment-group-${group.key}`}>{group.title}</h2>
            <p>{group.description}</p>
          </div>
          <div className="question-list">
            {group.questions.map((question) => (
              <QuestionField
                key={question.id}
                question={question}
                value={answers[question.id] ?? ""}
                error={errors[`answer_${question.id}`]}
                onChange={(value) => setAnswer(question.id, value)}
              />
            ))}
          </div>
        </section>
      ))}

      <section
        className="panel form-panel assessment-section"
        aria-labelledby="assessment-documents-title"
      >
        <div className="panel-header">
          <p className="panel-kicker">Documentos</p>
          <h2 id="assessment-documents-title">Documentos solicitados para esta vaga</h2>
          <p>
            Envie os documentos em PDF, JPG, PNG, DOC ou DOCX, com até 5 MB por arquivo. Todos os
            documentos obrigatórios são exigidos conforme a vaga escolhida.
          </p>
        </div>
        <div className="doc-request-list">
          {documents.map((requirement) => {
            const id = `doc_${requirement.id}`;
            const error = errors[id];
            const existing = existingDocuments.get(requirement.id);
            const selected = files[requirement.id] ?? null;
            return (
              <div key={requirement.id} className={`doc-request${error ? " has-error" : ""}`}>
                <label className="doc-request-label" htmlFor={id}>
                  {requirement.label}{" "}
                  {requirement.required ? (
                    <span className="required" aria-hidden="true">*</span>
                  ) : (
                    <span className="optional-tag">opcional</span>
                  )}
                </label>
                <p className="field-hint">{requirement.description}</p>
                {existing ? (
                  <p className="doc-existing">
                    Documento já enviado anteriormente: <strong>{existing.originalName}</strong>.
                    Envie outro arquivo apenas se quiser substituí-lo.
                  </p>
                ) : null}
                <input
                  ref={(element) => {
                    fileInputs.current[requirement.id] = element;
                  }}
                  id={id}
                  type="file"
                  accept={requirement.accept}
                  className="file-input"
                  onChange={(event) => handleDocChange(requirement, event.currentTarget.files?.[0] ?? null)}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${id}-error` : undefined}
                />
                {selected ? (
                  <div className="file-selected">
                    <span>
                      {selected.name} · {formatBytes(selected.size)}
                    </span>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => removeDoc(requirement.id)}
                    >
                      Remover
                    </button>
                  </div>
                ) : null}
                {error ? (
                  <p id={`${id}-error`} className="error">
                    {error}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel form-panel assessment-submit-panel">
        {submitError ? (
          <p className="notice error" role="alert">
            {submitError}
          </p>
        ) : null}
        <div className="form-actions">
          <button
            type="submit"
            className="button button-primary button-submit"
            disabled={submitting}
          >
            {submitting ? "Enviando avaliação…" : "Enviar avaliação"}
            {!submitting ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            ) : null}
          </button>
          <p className="form-note">
            Após o envio, as respostas ficam registradas para a análise do RH. Se precisar corrigir
            algo depois, fale com o RH pelo canal oficial.
          </p>
        </div>
      </section>
    </form>
  );
}
