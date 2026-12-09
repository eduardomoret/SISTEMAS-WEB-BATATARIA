# Batataria — Sistema Web para Restaurante de Batatas Recheadas

Projeto da disciplina CSI606 — Sistemas Web I (UFOP), desenvolvido por Eduardo Luiz Moret de Melo e Davi Zanotti Costa Melo.

Plataforma web própria de pedidos e gestão para um restaurante especializado em batatas recheadas, criada para substituir o atendimento manual por WhatsApp e reduzir a dependência (e as taxas) de aplicativos de terceiros como o iFood.

## O que o sistema faz

- **Cardápio interativo:** batatas prontas, bebidas e montagem personalizada
- **Monte sua Batata:** escolha o tamanho, os recheios principais (com limite por tamanho — RN01) e os adicionais extras, com o preço calculado em tempo real
- **Carrinho e checkout:** revisão do pedido, observações e escolha entre Delivery (endereço obrigatório — RN03) ou Retirada no Balcão
- **Painel da cozinha / admin:** fila de pedidos com atualização de status (Pendente, Em Preparo, Saiu para Entrega, Finalizado) e gestão do cardápio — cadastro e ativação/desativação de produtos e ingredientes (RN02)

## Tecnologias

- **Backend:** Node.js + Express
- **Banco de dados:** SQLite (arquivo `database.sqlite`, criado automaticamente na primeira execução)
- **Frontend:** HTML, CSS, JavaScript e Bootstrap 5
- **Arquitetura:** MVC — `src/routes`, `src/controllers`, `src/models`, `src/views` e `src/config`

## Como rodar

Pré-requisitos: Node.js 18+ e npm.

```bash
npm install
npm start
```

Para desenvolvimento, com recarregamento automático:

```bash
npm run dev
```

Acesse em: http://localhost:3000

## Rotas principais

| Rota | Descrição |
| --- | --- |
| `/` | Cardápio e montagem da batata |
| `/checkout` | Carrinho e finalização do pedido |
| `/admin` | Fila de pedidos da cozinha e gestão do cardápio |
| `/api/health` | Verificação de saúde da API |
| `/api/cardapio` | Cardápio ativo (produtos e ingredientes) |
| `/api/pedidos` | Criação de pedidos |
| `/api/admin/pedidos` | Listagem de pedidos para a cozinha |
| `/api/admin/catalogo` | Catálogo completo para o admin |

## Estrutura do projeto

```
.
├── server.js              # Entrypoint da aplicação
├── package.json
├── public/                  # CSS e JavaScript do frontend
│   ├── css/style.css
│   └── js/                  # cardapio.js, checkout.js, admin.js
├── src/
│   ├── config/database.js   # Criação das tabelas e dados iniciais (seed)
│   ├── controllers/         # Cardapio, Pedido e Admin
│   ├── models/              # Produto e Pedido
│   ├── routes/routes.js     # Rotas da API
│   └── views/               # index.html, checkout.html, admin.html
└── docs/                    # Documentos das etapas do projeto
    ├── etapa-1/             # Identificação do problema
    ├── etapa-3/             # Levantamento de requisitos
    └── etapa-4/             # Planejamento da solução
```

## Documentação

- `docs/etapa-1/` — Identificação do problema e proposta de solução
- `docs/etapa-3/` — Levantamento e documentação de requisitos (RF, RNF e RN)
- `docs/etapa-4/` — Planejamento: personas, histórias de usuário, modelo de banco de dados e wireframes

## Regras de negócio implementadas

- **RN01:** limite de recheios principais conforme o tamanho da batata (ex.: Pequena até 2, Grande até 3)
- **RN02:** produtos e ingredientes marcados como esgotados não aparecem no cardápio do cliente
- **RN03:** endereço de entrega obrigatório quando a modalidade é Delivery
