import { useState } from "react";
import { Loader2, Mail, Phone, MessageSquare, X, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { useI18n, type Lang } from "@/lib/i18n";

const copy: Record<Lang, Record<string, string>> = {
  pt: {
    title: "Dados de entrega",
    subtitle: "Preencha os dados abaixo para continuar para o pagamento.",
    email: "E-mail",
    emailHint: "É por este e-mail que você vai receber o produto. Confira com atenção.",
    phone: "Telefone (WhatsApp)",
    discord: "Nick do Discord",
    cancel: "Cancelar",
    submit: "Continuar para o pagamento",
    invalidEmail: "Informe um e-mail válido.",
    invalidPhone: "Informe um telefone válido.",
    invalidDiscord: "Informe seu nick do Discord.",
    secure: "Pagamento processado pelo Mercado Pago.",
  },
  en: {
    title: "Delivery details",
    subtitle: "Fill in the details below to continue to payment.",
    email: "Email",
    emailHint: "Your product will be delivered to this email. Double-check it.",
    phone: "Phone (WhatsApp)",
    discord: "Discord username",
    cancel: "Cancel",
    submit: "Continue to payment",
    invalidEmail: "Enter a valid email.",
    invalidPhone: "Enter a valid phone number.",
    invalidDiscord: "Enter your Discord username.",
    secure: "Payment processed by Mercado Pago.",
  },
  es: {
    title: "Datos de entrega",
    subtitle: "Completa los datos para continuar al pago.",
    email: "Correo electrónico",
    emailHint: "Recibirás el producto en este correo. Revísalo bien.",
    phone: "Teléfono (WhatsApp)",
    discord: "Usuario de Discord",
    cancel: "Cancelar",
    submit: "Continuar al pago",
    invalidEmail: "Introduce un correo válido.",
    invalidPhone: "Introduce un teléfono válido.",
    invalidDiscord: "Introduce tu usuario de Discord.",
    secure: "Pago procesado por Mercado Pago.",
  },
};

export type BuyerDetails = { buyerEmail: string; buyerPhone: string; buyerDiscord: string };

export function CheckoutDialog({
  open,
  defaultEmail,
  loading,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  defaultEmail?: string;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (details: BuyerDetails) => void;
}) {
  const { lang } = useI18n();
  const c = copy[lang] ?? copy.pt;
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [phone, setPhone] = useState("");
  const [discord, setDiscord] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});

  if (!open) return null;

  const schema = z.object({
    buyerEmail: z.string().trim().email(c.invalidEmail).max(255),
    buyerPhone: z.string().trim().min(8, c.invalidPhone).max(30),
    buyerDiscord: z.string().trim().min(2, c.invalidDiscord).max(60),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse({ buyerEmail: email, buyerPhone: phone, buyerDiscord: discord });
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const issue of parsed.error.issues) map[String(issue.path[0])] = issue.message;
      setErrs(map);
      return;
    }
    setErrs({});
    onSubmit(parsed.data);
  }

  const field = "w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary transition";

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
      <form
        onSubmit={submit}
        className="relative w-full max-w-md rounded-2xl border border-border bg-card/95 p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-foreground transition"
          aria-label={c.cancel}
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="font-display text-2xl font-bold mb-1">{c.title}</h2>
        <p className="text-sm text-muted-foreground mb-5">{c.subtitle}</p>

        <div className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-primary" /> {c.email}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              className={field}
              autoComplete="email"
            />
            <p className="mt-1.5 text-xs text-primary/90 flex items-start gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 mt-px shrink-0" />
              <span>{c.emailHint}</span>
            </p>
            {errs["buyerEmail"] && <p className="mt-1 text-xs text-red-400">{errs["buyerEmail"]}</p>}
          </div>

          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-primary" /> {c.phone}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+55 11 99999-9999"
              className={field}
              autoComplete="tel"
            />
            {errs["buyerPhone"] && <p className="mt-1 text-xs text-red-400">{errs["buyerPhone"]}</p>}
          </div>

          <div>
            <label className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-primary" /> {c.discord}
            </label>
            <input
              type="text"
              value={discord}
              onChange={(e) => setDiscord(e.target.value)}
              placeholder="usuario#0000"
              className={field}
            />
            {errs["buyerDiscord"] && <p className="mt-1 text-xs text-red-400">{errs["buyerDiscord"]}</p>}
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-border text-sm hover:bg-primary/5 transition"
          >
            {c.cancel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition disabled:opacity-60"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {c.submit}
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">{c.secure}</p>
      </form>
    </div>
  );
}
