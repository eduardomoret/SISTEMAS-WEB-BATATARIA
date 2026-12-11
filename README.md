# Batataria — Sistema Web para Restaurante de Batatas Recheadas

Projeto da disciplina CSI606 — Sistemas Web I (UFOP), desenvolvido por Eduardo Luiz Moret de Melo e Davi Zanotti Costa Melo.

Plataforma web própria de pedidos e gestão para um restaurante especializado em batatas recheadas, criada para substituir o atendimento manual por WhatsApp e reduzir a dependência (e as taxas) de aplicativos de terceiros como o iFood.

## O que o sistema faz

- **Cardápio interativo:** batatas prontas, bebidas e montagem personalizada
- **Monte sua Batata:** escolha o tamanho, os recheios principais (com limite por tamanho — RN01) e os adicionais extras, com o preço calculado em tempo real
- **Carrinho e checkout:** revisão do pedido, observações e escolha entre Delivery (endereço obrigatório — RN03) ou Retirada no Balcão
- **Cadastro e login (RF01):** clientes criam conta e entram com e-mail e senha (criptografada com bcrypt — RNF04); o checkout pré-preenche os dados de quem está logado
- **Meus Pedidos (RF06):** o cliente logado consulta o histórico de compras e acompanha o status de cada pedido
- **Painel da cozinha / admin:** fila de pedidos com atualização de status (Pendente, Em Preparo, Saiu para Entrega, Finalizado) e gestão do cardápio — cadastro, edição, ativação/desativação e exclusão de produtos e ingredientes (RN02, RF07). O acesso é restrito a administradores (RNF04, RN04)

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

### Criar o primeiro administrador

O cadastro pelo site sempre cria conta de **cliente**. Para criar um admin, rode uma vez (com a senha em variável de ambiente, nunca no código):

```bash
ADMIN_NOME="Eduardo" ADMIN_EMAIL="admin@batataria.com" ADMIN_SENHA="MinhaSenhaDemo123" node scripts/criar-admin.js
```

Depois faça login em http://localhost:3000/login com esse e-mail e senha para acessar `/admin`.

Opcional: defina um segredo de sessão próprio antes de rodar (ver `.env.example`):

```bash
SESSION_SECRET="uma-string-longa-e-aleatoria" npm start
```

## Rotas principais

| Rota | Descrição |
| --- | --- |
| `/` | Cardápio e montagem da batata |
| `/checkout` | Carrinho e finalização do pedido |
| `/login` | Login de clientes e administradores |
| `/cadastro` | Cadastro de novos clientes |
| `/meus-pedidos` | Histórico de pedidos do cliente logado |
| `/admin` | Fila de pedidos da cozinha e gestão do cardápio (só ADMIN) |
| `/api/health` | Verificação de saúde da API |
| `/api/cardapio` | Cardápio ativo (produtos e ingredientes) |
| `/api/pedidos` | Criação de pedidos |
| `/api/auth/cadastro` | Cadastro de usuário (sempre CLIENTE) |
| `/api/auth/login` | Login (cria sessão) |
| `/api/auth/logout` | Encerra a sessão |
| `/api/auth/me` | Dados do usuário logado |
| `/api/meus-pedidos` | Histórico do cliente logado |
| `/api/admin/pedidos` | Listagem de pedidos para a cozinha |
| `/api/admin/catalogo` | Catálogo completo para o admin |
| `/api/admin/produtos` | Criar (POST), editar (PUT `/:id`) e excluir (DELETE `/:id`) produtos |
| `/api/admin/ingredientes` | Criar (POST), editar (PUT `/:id`) e excluir (DELETE `/:id`) ingredientes |

## Estrutura do projeto

```
.
├── server.js              # Entrypoint da aplicação
├── package.json
├── public/                  # CSS e JavaScript do frontend
│   ├── css/style.css
│   └── js/                  # cardapio.js, checkout.js, admin.js, auth.js, auth-nav.js, meus-pedidos.js
├── scripts/
│   └── criar-admin.js       # Cria o primeiro usuário ADMIN (uso único, local)
├── src/
│   ├── config/database.js   # Criação das tabelas e dados iniciais (seed)
│   ├── controllers/         # Cardapio, Pedido, Admin e Auth
│   ├── middleware/auth.js   # requireLogin / requireAdmin (API e páginas)
│   ├── models/              # Produto, Pedido e Usuario
│   ├── routes/routes.js     # Rotas da API
│   └── views/               # index.html, checkout.html, admin.html, login.html, cadastro.html, meus-pedidos.html
└── docs/                    # Documentos das etapas do projeto
    ├── etapa-1/             # Identificação do problema
    ├── etapa-2/             # Pitch
    ├── etapa-3/             # Levantamento de requisitos
    ├── etapa-4/             # Planejamento da solução
    ├── avaliacao-ux/        # Avaliação de UX da Etapa 6
    └── apresentacao-final/  # Apresentação final da Etapa 7
```

## Documentação

- `docs/etapa-1/` — Identificação do problema e proposta de solução
- `docs/etapa-2/` — Pitch da Etapa 2
- `docs/etapa-3/` — Levantamento e documentação de requisitos (RF, RNF e RN)
- `docs/etapa-4/` — Planejamento: personas, histórias de usuário, modelo de banco de dados e wireframes
- `docs/avaliacao-ux/` — Avaliação de UX da Etapa 6
- `docs/apresentacao-final/` — Apresentação final da Etapa 7

## Apresentação final (Etapa 7)

Vídeo da apresentação final: https://youtu.be/LmCNm2viOJM

## Regras de negócio implementadas

- **RN01:** limite de recheios principais conforme o tamanho da batata (ex.: Pequena até 2, Grande até 3)
- **RN02:** produtos e ingredientes marcados como esgotados não aparecem no cardápio do cliente
- **RN03:** endereço de entrega obrigatório quando a modalidade é Delivery
- **RN04:** clientes comuns não acessam `/admin` nem as rotas `/api/admin/*` — são redirecionados para a tela inicial (páginas) ou recebem 403 (API)
- **RNF04:** senhas armazenadas com hash bcrypt; só administradores acessam o painel de gestão
