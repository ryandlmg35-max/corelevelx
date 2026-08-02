import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "pt" | "en" | "es";

export const languages: { code: Lang; label: string; flag: string }[] = [
  { code: "pt", label: "Português", flag: "🇧🇷" },
  { code: "en", label: "English", flag: "🇺🇸" },
  { code: "es", label: "Español", flag: "🇪🇸" },
];

type Dict = Record<string, string>;

const en: Dict = {
  "announce": "💥 New Products Available Now!  ·  🔥 Limited Time Offers  ·  ⌛ Purchase Now",
  "nav.home": "Home",
  "nav.products": "Products",
  "nav.features": "Features",
  "nav.login": "Login",
  "nav.account": "My account",
  "nav.signin": "Sign In",
  "hero.badge": "Undetected since 2025",
  "hero.title.pre": "Welcome to",
  "hero.title.post": "— Private cheat for FaceIT CS2 | Faceit Cheats",
  "hero.subtitle":
    "Private cheats for Counter-Strike 2 with full bypass of FaceIT Anti-cheat client, Gamersclub, ESEA, Perfect World and 5eplay. Aim, Wallhack, Skinchanger, Radar. Spoofer for bypassing hardware bans.",
  "hero.search": "Search for products...",
  "hero.cta": "View Products",
  "products.title": "Browse Categories",
  "products.view": "View Details",
  "feature.delivery.title": "Instant Delivery",
  "feature.delivery.text": "All products are delivered instantly after payment for the best experience.",
  "feature.payments.title": "Secure Payments",
  "feature.payments.text": "We use the latest technology to keep your payments secure and your data safe.",
  "feature.support.title": "24/7 Support",
  "feature.support.text": "Our support team is available around the clock to help with any issues.",
  "feature.selection.title": "Huge Selection",
  "feature.selection.text": "A wide selection of products so you can find exactly what you need.",
  "welcome.title": "Welcome back",
  "welcome.cta": "Go to my account",
  "footer.rights": "All rights reserved.",
  "footer.terms": "Terms",
  "footer.privacy": "Privacy",
  "footer.support": "Support",
  "product.back": "Back to products",
  "product.each": "each",
  "product.variant": "Variant",
  "product.quantity": "Quantity",
  "product.cart": "Add to Cart",
  "product.buy": "Buy Now",
  "product.viewing": "2 people are currently viewing this product.",
  "product.notfound": "Product not found",
  "product.backhome": "Back home",
  "auth.signin.title": "Sign in to your account",
  "auth.signup.title": "Create your account",
  "auth.subtitle": "Use your email and password to access Corelevel.",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.signin": "Sign in",
  "auth.signup": "Create account",
  "auth.or": "or",
  "auth.google": "Continue with Google",
  "auth.noaccount": "Don't have an account?",
  "auth.hasaccount": "Already have an account?",
  "auth.invalidEmail": "Invalid email",
  "auth.shortPassword": "Password must be at least 6 characters",
  "auth.badCredentials": "Wrong email or password",
  "auth.alreadyRegistered": "This email is already registered",
  "auth.googleError": "Could not sign in with Google",
  "auth.confirmEmail": "Account created! Confirm your email to sign in.",
  "auth.genericError": "Something went wrong",
  "account.title": "My account",
  "account.loggedAs": "Signed in as",
  "account.displayName": "Display name",
  "account.namePlaceholder": "Your nickname",
  "account.save": "Save",
  "account.saved": "Profile updated!",
  "account.saveError": "Could not save",
  "account.signout": "Sign out",
  "account.store": "Store",
  "lang.label": "Language",
};

const pt: Dict = {
  "announce": "💥 Novos produtos disponíveis!  ·  🔥 Ofertas por tempo limitado  ·  ⌛ Compre agora",
  "nav.home": "Início",
  "nav.products": "Produtos",
  "nav.features": "Vantagens",
  "nav.login": "Entrar",
  "nav.account": "Minha conta",
  "nav.signin": "Entrar",
  "hero.badge": "Indetectável desde 2025",
  "hero.title.pre": "Bem-vindo à",
  "hero.title.post": "— Cheat privado para FaceIT CS2 | Faceit Cheats",
  "hero.subtitle":
    "Cheats privados para Counter-Strike 2 com bypass completo do FaceIT Anti-cheat, Gamersclub, ESEA, Perfect World e 5eplay. Aim, Wallhack, Skinchanger, Radar. Spoofer para burlar banimentos de hardware.",
  "hero.search": "Buscar produtos...",
  "hero.cta": "Ver produtos",
  "products.title": "Categorias",
  "products.view": "Ver detalhes",
  "feature.delivery.title": "Entrega instantânea",
  "feature.delivery.text": "Todos os produtos são entregues na hora após o pagamento.",
  "feature.payments.title": "Pagamento seguro",
  "feature.payments.text": "Usamos tecnologia de ponta para manter seus pagamentos e dados protegidos.",
  "feature.support.title": "Suporte 24/7",
  "feature.support.text": "Nossa equipe está disponível a qualquer hora para ajudar você.",
  "feature.selection.title": "Grande variedade",
  "feature.selection.text": "Uma seleção ampla de produtos para você encontrar exatamente o que precisa.",
  "welcome.title": "Bem-vindo de volta",
  "welcome.cta": "Ir para minha conta",
  "footer.rights": "Todos os direitos reservados.",
  "footer.terms": "Termos",
  "footer.privacy": "Privacidade",
  "footer.support": "Suporte",
  "product.back": "Voltar aos produtos",
  "product.each": "cada",
  "product.variant": "Variante",
  "product.quantity": "Quantidade",
  "product.cart": "Adicionar ao carrinho",
  "product.buy": "Comprar agora",
  "product.viewing": "2 pessoas estão vendo este produto agora.",
  "product.notfound": "Produto não encontrado",
  "product.backhome": "Voltar ao início",
  "auth.signin.title": "Entrar na sua conta",
  "auth.signup.title": "Criar sua conta",
  "auth.subtitle": "Use seu e-mail e senha para acessar a Corelevel.",
  "auth.email": "E-mail",
  "auth.password": "Senha",
  "auth.signin": "Entrar",
  "auth.signup": "Criar conta",
  "auth.or": "ou",
  "auth.google": "Continuar com Google",
  "auth.noaccount": "Ainda não tem conta?",
  "auth.hasaccount": "Já tem conta?",
  "auth.invalidEmail": "E-mail inválido",
  "auth.shortPassword": "A senha precisa ter ao menos 6 caracteres",
  "auth.badCredentials": "E-mail ou senha incorretos",
  "auth.alreadyRegistered": "Este e-mail já está cadastrado",
  "auth.googleError": "Não foi possível entrar com o Google",
  "auth.confirmEmail": "Conta criada! Confirme seu e-mail para entrar.",
  "auth.genericError": "Algo deu errado",
  "account.title": "Minha conta",
  "account.loggedAs": "Conectado como",
  "account.displayName": "Nome de exibição",
  "account.namePlaceholder": "Seu nick",
  "account.save": "Salvar",
  "account.saved": "Perfil atualizado!",
  "account.saveError": "Não foi possível salvar",
  "account.signout": "Sair",
  "account.store": "Loja",
  "lang.label": "Idioma",
};

const es: Dict = {
  "announce": "💥 ¡Nuevos productos disponibles!  ·  🔥 Ofertas por tiempo limitado  ·  ⌛ Compra ahora",
  "nav.home": "Inicio",
  "nav.products": "Productos",
  "nav.features": "Ventajas",
  "nav.login": "Entrar",
  "nav.account": "Mi cuenta",
  "nav.signin": "Entrar",
  "hero.badge": "Indetectable desde 2025",
  "hero.title.pre": "Bienvenido a",
  "hero.title.post": "— Cheat privado para FaceIT CS2 | Faceit Cheats",
  "hero.subtitle":
    "Cheats privados para Counter-Strike 2 con bypass completo de FaceIT Anti-cheat, Gamersclub, ESEA, Perfect World y 5eplay. Aim, Wallhack, Skinchanger, Radar. Spoofer para evitar baneos de hardware.",
  "hero.search": "Buscar productos...",
  "hero.cta": "Ver productos",
  "products.title": "Categorías",
  "products.view": "Ver detalles",
  "feature.delivery.title": "Entrega instantánea",
  "feature.delivery.text": "Todos los productos se entregan al instante tras el pago.",
  "feature.payments.title": "Pagos seguros",
  "feature.payments.text": "Usamos la última tecnología para proteger tus pagos y tus datos.",
  "feature.support.title": "Soporte 24/7",
  "feature.support.text": "Nuestro equipo está disponible a cualquier hora para ayudarte.",
  "feature.selection.title": "Gran variedad",
  "feature.selection.text": "Una amplia selección de productos para encontrar justo lo que necesitas.",
  "welcome.title": "Bienvenido de nuevo",
  "welcome.cta": "Ir a mi cuenta",
  "footer.rights": "Todos los derechos reservados.",
  "footer.terms": "Términos",
  "footer.privacy": "Privacidad",
  "footer.support": "Soporte",
  "product.back": "Volver a los productos",
  "product.each": "cada uno",
  "product.variant": "Variante",
  "product.quantity": "Cantidad",
  "product.cart": "Añadir al carrito",
  "product.buy": "Comprar ahora",
  "product.viewing": "2 personas están viendo este producto ahora.",
  "product.notfound": "Producto no encontrado",
  "product.backhome": "Volver al inicio",
  "auth.signin.title": "Entra en tu cuenta",
  "auth.signup.title": "Crea tu cuenta",
  "auth.subtitle": "Usa tu correo y contraseña para acceder a Corelevel.",
  "auth.email": "Correo",
  "auth.password": "Contraseña",
  "auth.signin": "Entrar",
  "auth.signup": "Crear cuenta",
  "auth.or": "o",
  "auth.google": "Continuar con Google",
  "auth.noaccount": "¿Aún no tienes cuenta?",
  "auth.hasaccount": "¿Ya tienes cuenta?",
  "auth.invalidEmail": "Correo inválido",
  "auth.shortPassword": "La contraseña debe tener al menos 6 caracteres",
  "auth.badCredentials": "Correo o contraseña incorrectos",
  "auth.alreadyRegistered": "Este correo ya está registrado",
  "auth.googleError": "No se pudo entrar con Google",
  "auth.confirmEmail": "¡Cuenta creada! Confirma tu correo para entrar.",
  "auth.genericError": "Algo salió mal",
  "account.title": "Mi cuenta",
  "account.loggedAs": "Conectado como",
  "account.displayName": "Nombre visible",
  "account.namePlaceholder": "Tu nick",
  "account.save": "Guardar",
  "account.saved": "¡Perfil actualizado!",
  "account.saveError": "No se pudo guardar",
  "account.signout": "Salir",
  "account.store": "Tienda",
  "lang.label": "Idioma",
};

const dicts: Record<Lang, Dict> = { pt, en, es };

const STORAGE_KEY = "corelevel-lang";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (key: string) => string };

const I18nContext = createContext<Ctx>({ lang: "pt", setLang: () => {}, t: (k) => dicts.pt[k] ?? k });

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("pt");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as Lang | null;
    if (stored && stored in dicts) {
      setLangState(stored);
      return;
    }
    const nav = window.navigator.language.slice(0, 2).toLowerCase();
    if (nav === "en" || nav === "es") setLangState(nav);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
  }, [lang]);

  function setLang(l: Lang) {
    setLangState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {
      /* ignore */
    }
  }

  const t = (key: string) => dicts[lang][key] ?? dicts.en[key] ?? key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
