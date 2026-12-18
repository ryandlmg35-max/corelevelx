import { useEffect, useRef, useState } from "react";

type Fields = {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};

type FieldKey = keyof Fields;

const EMPTY_FIELDS: Fields = {
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
};

const INITIAL_MESSAGE = "Digite o CEP para preencher o endereço automaticamente.";
const STORAGE_MESSAGE = "O endereço é um rascunho neste dispositivo e não é enviado ao RH.";
const STORAGE_ERROR =
  "O navegador não permitiu salvar ou recuperar o rascunho neste dispositivo.";

const ADDRESS_FIELDS: Array<{
  key: Exclude<FieldKey, "cep">;
  label: string;
  placeholder: string;
  autocomplete?: string;
  full?: boolean;
  optional?: boolean;
  error?: string;
}> = [
  {
    key: "logradouro",
    label: "Endereço",
    placeholder: "Rua, avenida ou logradouro",
    autocomplete: "address-line1",
    full: true,
    error: "Informe o endereço.",
  },
  {
    key: "numero",
    label: "Número",
    placeholder: "Ex.: 125",
    autocomplete: "address-line2",
    error: "Informe o número.",
  },
  {
    key: "complemento",
    label: "Complemento",
    placeholder: "Apartamento, bloco, casa...",
    optional: true,
  },
  {
    key: "bairro",
    label: "Bairro",
    placeholder: "Bairro",
    autocomplete: "address-level3",
    error: "Informe o bairro.",
  },
  {
    key: "cidade",
    label: "Cidade",
    placeholder: "Cidade",
    autocomplete: "address-level2",
    error: "Informe a cidade.",
  },
  {
    key: "uf",
    label: "Estado",
    placeholder: "UF",
    autocomplete: "address-level1",
    error: "Informe a UF.",
  },
];

function onlyDigits(value: string): string {
  return String(value).replace(/\D/g, "").slice(0, 8);
}

function formatCep(value: string): string {
  return onlyDigits(value).replace(/(\d{5})(\d)/, "$1-$2");
}

function parseDraft(raw: string): Fields {
  const next = { ...EMPTY_FIELDS };
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }
  if (parsed && typeof parsed === "object") {
    for (const key of Object.keys(next) as FieldKey[]) {
      const value = (parsed as Record<string, unknown>)[key];
      if (typeof value === "string") next[key] = value.slice(0, 200);
    }
  }
  return { ...next, cep: formatCep(next.cep), uf: next.uf.toUpperCase().slice(0, 2) };
}

export function AddressForm({ token = "" }: { token?: string }) {
  const [fields, setFields] = useState<Fields>({ ...EMPTY_FIELDS });
  const [fieldsVisible, setFieldsVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState(INITIAL_MESSAGE);
  const [storageMessage, setStorageMessage] = useState(STORAGE_MESSAGE);
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});

  const fieldsRef = useRef<Fields>({ ...EMPTY_FIELDS });
  const lookedUpCep = useRef("");
  const activeController = useRef<AbortController | null>(null);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(false);

  const storageKey = `portalRhIntegrationDraft${token ? `:${token}` : ""}`;

  function cancelPending() {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (abortTimer.current) clearTimeout(abortTimer.current);
    debounceTimer.current = null;
    abortTimer.current = null;
    activeController.current?.abort();
    activeController.current = null;
    setBusy(false);
  }

  function updateFields(patch: Partial<Fields>) {
    setFields((previous) => {
      const next = { ...previous, ...patch };
      fieldsRef.current = next;
      return next;
    });
  }

  useEffect(() => {
    cancelPending();
    setFailed(false);
    setMessage(INITIAL_MESSAGE);
    setTouched({});

    let draft: Fields = { ...EMPTY_FIELDS };
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) draft = parseDraft(raw);
    } catch {
      setStorageMessage(STORAGE_ERROR);
    }

    fieldsRef.current = draft;
    setFields(draft);
    lookedUpCep.current = onlyDigits(draft.cep);
    setFieldsVisible(Boolean(draft.cep || draft.logradouro));
    loaded.current = true;

    return () => {
      loaded.current = false;
      cancelPending();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(fields));
    } catch {
      setStorageMessage(STORAGE_ERROR);
    }
  }, [fields, storageKey]);

  async function lookup() {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }

    const digits = onlyDigits(fieldsRef.current.cep);
    if (digits.length !== 8) {
      setFailed(true);
      setMessage("O CEP precisa ter 8 dígitos.");
      return;
    }

    activeController.current?.abort();
    const controller = new AbortController();
    activeController.current = controller;
    setBusy(true);
    setFailed(false);
    setMessage("Consultando o endereço...");

    if (abortTimer.current) clearTimeout(abortTimer.current);
    abortTimer.current = setTimeout(() => controller.abort(), 8000);

    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
        signal: controller.signal,
        referrerPolicy: "no-referrer",
      });
      if (!response.ok) throw new Error("Consulta indisponível.");
      const data = (await response.json()) as {
        erro?: unknown;
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (data.erro) throw new Error("CEP não encontrado.");

      if (
        activeController.current !== controller ||
        onlyDigits(fieldsRef.current.cep) !== digits
      ) {
        return;
      }

      updateFields({
        logradouro: data.logradouro || "",
        bairro: data.bairro || "",
        cidade: data.localidade || "",
        uf: data.uf || "",
      });
      lookedUpCep.current = digits;
      setMessage("CEP localizado. Agora informe apenas o número e, se houver, o complemento.");
    } catch (cause) {
      if (
        activeController.current !== controller ||
        onlyDigits(fieldsRef.current.cep) !== digits
      ) {
        return;
      }
      setFailed(true);
      setMessage(
        cause instanceof DOMException && cause.name === "AbortError"
          ? "A consulta demorou mais que o esperado. Preencha o endereço manualmente."
          : "CEP não localizado ou serviço indisponível. Preencha o endereço manualmente.",
      );
    } finally {
      if (activeController.current === controller) {
        if (abortTimer.current) clearTimeout(abortTimer.current);
        abortTimer.current = null;
        setBusy(false);
        setFieldsVisible(true);
      }
    }
  }

  function updateCep(value: string) {
    cancelPending();
    const digits = onlyDigits(value);
    const hadLookup = Boolean(lookedUpCep.current) && digits !== lookedUpCep.current;

    updateFields({
      cep: formatCep(value),
      ...(hadLookup ? { logradouro: "", bairro: "", cidade: "", uf: "" } : {}),
    });

    if (hadLookup) lookedUpCep.current = "";
    if (digits.length === 8) {
      debounceTimer.current = setTimeout(() => {
        void lookup();
      }, 450);
    }
  }

  function setField(key: Exclude<FieldKey, "cep">, value: string) {
    updateFields({
      [key]: key === "uf" ? value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) : value,
    });
  }

  const cepInvalid = failed && onlyDigits(fields.cep).length !== 8;

  function fieldError(key: Exclude<FieldKey, "cep">): string | null {
    if (!touched[key]) return null;
    const field = ADDRESS_FIELDS.find((item) => item.key === key);
    if (!field || field.optional) return null;
    const value = fields[key];
    const invalid = key === "uf" ? !/^[A-Z]{2}$/.test(value) : !value.trim();
    return invalid ? (field.error ?? null) : null;
  }

  return (
    <section className="cep-block" aria-labelledby="endereco-title">
      <h3 id="endereco-title">Endereço para cadastro e eventual envio de equipamentos</h3>

      <div className="cep-search">
        <div className="field">
          <label htmlFor="cep">
            CEP <span className="required" aria-hidden="true">*</span>
          </label>
          <input
            id="cep"
            value={fields.cep}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            maxLength={9}
            aria-describedby="cep-status"
            aria-invalid={cepInvalid}
            onInput={(event) => updateCep(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void lookup();
              }
            }}
          />
        </div>
        <button
          id="cepButton"
          className="cep-button"
          type="button"
          disabled={busy}
          onClick={() => void lookup()}
        >
          {busy ? "Buscando..." : "Buscar CEP"}
        </button>
      </div>

      <p
        id="cep-status"
        className="cep-status"
        data-state={failed ? "error" : undefined}
        role="status"
      >
        {message}
      </p>

      {fieldsVisible ? (
        <div className="field-grid address-fields">
          {ADDRESS_FIELDS.map((field) => {
            const error = fieldError(field.key);
            return (
              <div key={field.key} className={`field field-${field.key}${field.full ? " full" : ""}`}>
                <label htmlFor={field.key}>
                  {field.label}{" "}
                  {field.optional ? null : (
                    <span className="required" aria-hidden="true">*</span>
                  )}
                </label>
                <input
                  id={field.key}
                  value={fields[field.key]}
                  placeholder={field.placeholder}
                  autoComplete={field.autocomplete}
                  maxLength={field.key === "uf" ? 2 : 200}
                  required={!field.optional}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? `${field.key}-error` : undefined}
                  onInput={(event) => setField(field.key, event.currentTarget.value)}
                  onBlur={() => setTouched((previous) => ({ ...previous, [field.key]: true }))}
                />
                {error ? (
                  <p id={`${field.key}-error`} className="error">
                    {error}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {fieldsVisible ? <p className="hint">{storageMessage}</p> : null}
    </section>
  );
}
