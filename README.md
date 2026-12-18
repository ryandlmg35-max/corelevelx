# Portal RH

Clone do portal de acompanhamento de candidaturas de [rhservicos.org](https://rhservicos.org), construído com React, TanStack Start, TanStack Router e Lovable.

## Páginas

- `/` — área do candidato (aprovação e acompanhamento)
- `/integracao` — integração admissional, documentos, endereço e orientações; o botão **Pagar agora** abre o pagamento via Pix com QR Code e código copia e cola

O parâmetro `?c=<token>` é preservado entre as páginas e consulta a candidatura pelos endpoints internos `/api/config` e `/api/candidates/:token`, que encaminham a consulta à API original. Se a API original estiver indisponível, a configuração padrão do portal é usada.

## Desenvolvimento

Requer Node.js e npm.

```sh
npm install
npm run dev
```

Build de produção:

```sh
npm run build
```

## Lovable

Este projeto está conectado ao Lovable pelo repositório GitHub. Commits enviados para a branch `main` são sincronizados com o editor.
