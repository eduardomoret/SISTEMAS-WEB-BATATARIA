const CARRINHO_KEY = 'batataria_carrinho';

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function obterCarrinho() {
  try {
    return JSON.parse(localStorage.getItem(CARRINHO_KEY)) || [];
  } catch {
    return [];
  }
}

function salvarCarrinho(itens) {
  localStorage.setItem(CARRINHO_KEY, JSON.stringify(itens));
  renderizarCarrinho();
}

function removerItem(index) {
  const itens = obterCarrinho();
  itens.splice(index, 1);
  salvarCarrinho(itens);
}

function renderizarCarrinho() {
  const itens = obterCarrinho();
  const lista = document.getElementById('lista-carrinho');
  const totalEl = document.getElementById('total-pedido');

  if (itens.length === 0) {
    lista.innerHTML = '<li class="list-group-item text-muted">Seu carrinho está vazio.</li>';
    totalEl.textContent = formatarMoeda(0);
    return;
  }

  let total = 0;
  lista.innerHTML = itens
    .map((item, idx) => {
      const subtotal = Number(item.preco_unitario) * Number(item.quantidade || 1);
      total += subtotal;

      let detalhes = '';
      if (item.personalizacao) {
        const rec = (item.personalizacao.recheios || []).join(', ') || 'Sem recheios';
        const add = (item.personalizacao.adicionais || []).join(', ') || 'Sem adicionais';
        detalhes = `<div class="small text-muted">Recheios: ${rec} | Adicionais: ${add}</div>`;
      }

      return `
        <li class="list-group-item d-flex justify-content-between align-items-start gap-2">
          <div>
            <div class="fw-semibold">${item.quantidade}x ${item.nome}</div>
            ${detalhes}
            <div class="small fw-semibold mt-1">${formatarMoeda(subtotal)}</div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-danger btn-remover" data-idx="${idx}">
            Remover
          </button>
        </li>
      `;
    })
    .join('');

  totalEl.textContent = formatarMoeda(total);

  document.querySelectorAll('.btn-remover').forEach((btn) => {
    btn.addEventListener('click', () => removerItem(Number(btn.dataset.idx)));
  });
}

function alternarCampoEndereco() {
  const tipo = document.getElementById('tipo_entrega').value;
  const grupoEndereco = document.getElementById('grupo-endereco');
  const inputEndereco = document.getElementById('endereco_entrega');

  if (tipo === 'DELIVERY') {
    grupoEndereco.classList.remove('d-none');
    inputEndereco.required = true;
  } else {
    grupoEndereco.classList.add('d-none');
    inputEndereco.required = false;
    inputEndereco.value = '';
  }
}

// NOVO (RF01/RF06): se o cliente está logado, pré-preenche nome e endereço
// padrão da conta (GET /api/auth/me). Visitante sem login: 401, ignora e
// segue com o checkout normal — o pedido fica com usuario_id null.
async function prePreencherDadosUsuario() {
  try {
    const resp = await fetch('/api/auth/me');
    if (!resp.ok) return;
    const { usuario } = await resp.json();
    if (!usuario) return;
    const inputNome = document.getElementById('nome_cliente');
    if (usuario.nome && !inputNome.value) inputNome.value = usuario.nome;
    const inputEndereco = document.getElementById('endereco_entrega');
    if (usuario.endereco_padrao && !inputEndereco.value) {
      inputEndereco.value = usuario.endereco_padrao;
    }
  } catch {
    // Sem login ou erro de rede: checkout de visitante, nada a preencher.
  }
}

function exibirFeedback(tipo, texto) {
  const el = document.getElementById('mensagem-feedback');
  el.className = `alert alert-${tipo}`;
  el.textContent = texto;
  el.classList.remove('d-none');
}

document.addEventListener('DOMContentLoaded', () => {
  renderizarCarrinho();
  alternarCampoEndereco();
  prePreencherDadosUsuario();

  document.getElementById('tipo_entrega').addEventListener('change', alternarCampoEndereco);

  document.getElementById('form-checkout').addEventListener('submit', async (e) => {
    e.preventDefault();

    const itens = obterCarrinho();
    if (itens.length === 0) {
      exibirFeedback('warning', 'Adicione pelo menos um item antes de enviar o pedido.');
      return;
    }

    const nome_cliente = document.getElementById('nome_cliente').value.trim();
    const tipo_entrega = document.getElementById('tipo_entrega').value;
    const endereco_entrega = document.getElementById('endereco_entrega').value.trim();
    const observacoes = document.getElementById('observacoes').value.trim();

    if (tipo_entrega === 'DELIVERY' && !endereco_entrega) {
      exibirFeedback('danger', 'O endereço de entrega é obrigatório para pedidos via Delivery (RN03).');
      return;
    }

    const payload = {
      nome_cliente,
      tipo_entrega,
      endereco_entrega: tipo_entrega === 'DELIVERY' ? endereco_entrega : null,
      observacoes: observacoes || null,
      itens: itens.map((i) => ({
        produto_base_id: i.produto_base_id,
        quantidade: i.quantidade,
        recheios_ids: i.recheios_ids || [],
        adicionais_ids: i.adicionais_ids || []
      }))
    };

    try {
      const resp = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await resp.json();

      if (!resp.ok) {
        exibirFeedback('danger', data.erro || 'Erro ao enviar pedido.');
        return;
      }

      localStorage.removeItem(CARRINHO_KEY);
      renderizarCarrinho();
      document.getElementById('form-checkout').reset();
      alternarCampoEndereco();
      exibirFeedback(
        'success',
        `Pedido #${data.pedido.id} registrado com sucesso! Total: ${formatarMoeda(data.pedido.valor_total)} (Status: ${data.pedido.status}).`
      );
    } catch {
      exibirFeedback('danger', 'Erro de comunicação com o servidor.');
    }
  });
});
