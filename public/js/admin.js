const STATUS_LISTA = ['PENDENTE', 'EM_PREPARO', 'SAIU_PARA_ENTREGA', 'FINALIZADO'];

// NOVO (RF07): estado do modo edição. O mesmo formulário de criar vira
// formulário de editar: o botão Editar preenche os campos, o submit passa
// a fazer PUT, e o botão "Cancelar edição" volta ao modo criar.
let editandoProdutoId = null;
let editandoIngredienteId = null;
let catalogoCache = { produtos: [], ingredientes: [] };

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function mostrarAlertaAdmin(tipo, msg) {
  const el = document.getElementById('alerta-admin');
  el.className = `alert alert-${tipo}`;
  el.textContent = msg;
  el.classList.remove('d-none');
  setTimeout(() => el.classList.add('d-none'), 4000);
}

// Se a sessão expirou (ou o acesso foi revogado), a API devolve 401/403:
// volta para o login em vez de mostrar lista vazia.
function tratarSessaoExpirada(resp) {
  if (resp.status === 401 || resp.status === 403) {
    window.location.href = '/login?redirect=/admin';
    return true;
  }
  return false;
}

async function carregarPedidos() {
  const container = document.getElementById('fila-pedidos');
  try {
    const resp = await fetch('/api/admin/pedidos');
    if (tratarSessaoExpirada(resp)) return;
    const pedidos = await resp.json();

    if (!pedidos.length) {
      container.innerHTML = '<div class="col-12"><p class="text-muted">Nenhum pedido registrado ainda.</p></div>';
      return;
    }

    container.innerHTML = pedidos
      .map((p) => {
        const itensHtml = (p.itens || [])
          .map((i) => {
            let extraTxt = '';
            if (i.personalizacao) {
              const rec = (i.personalizacao.recheios || []).join(', ');
              const add = (i.personalizacao.adicionais || []).join(', ');
              extraTxt = `<div class="small text-muted">Recheios: ${rec || '-'} | Adicionais: ${add || '-'}</div>`;
            }
            return `
              <li class="list-group-item px-0 py-1">
                <div class="small fw-semibold">${i.quantidade}x ${i.produto_nome} — ${formatarMoeda(i.subtotal)}</div>
                ${extraTxt}
              </li>
            `;
          })
          .join('');

        const opcoesStatus = STATUS_LISTA.map(
          (st) => `<option value="${st}" ${p.status === st ? 'selected' : ''}>${st}</option>`
        ).join('');

        return `
          <div class="col-12 col-md-6 col-lg-4">
            <div class="card shadow-sm h-100">
              <div class="card-header d-flex justify-content-between align-items-center">
                <strong>Pedido #${p.id}</strong>
                <span class="badge bg-dark">${p.tipo_entrega}</span>
              </div>
              <div class="card-body">
                <div class="fw-semibold">${p.nome_cliente}</div>
                ${p.endereco_entrega ? `<div class="small text-muted">End: ${p.endereco_entrega}</div>` : ''}
                ${p.observacoes ? `<div class="small text-warning-emphasis">Obs: ${p.observacoes}</div>` : ''}
                <ul class="list-group list-group-flush my-2">${itensHtml}</ul>
                <div class="fw-bold mb-2">Total: ${formatarMoeda(p.valor_total)}</div>
                <select class="form-select form-select-sm select-status-pedido" data-id="${p.id}">
                  ${opcoesStatus}
                </select>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    document.querySelectorAll('.select-status-pedido').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const id = sel.dataset.id;
        const status = sel.value;
        const resp = await fetch(`/api/admin/pedidos/${id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status })
        });
        if (tratarSessaoExpirada(resp)) return;
        const data = await resp.json();
        if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao atualizar status.');
        mostrarAlertaAdmin('success', `Pedido #${id} atualizado para ${status}.`);
      });
    });
  } catch {
    container.innerHTML = '<div class="col-12"><p class="text-danger">Erro ao carregar pedidos.</p></div>';
  }
}

async function carregarCatalogoAdmin() {
  try {
    const resp = await fetch('/api/admin/catalogo');
    if (tratarSessaoExpirada(resp)) return;
    const { produtos, ingredientes } = await resp.json();
    catalogoCache = { produtos, ingredientes };

    const ulProd = document.getElementById('lista-admin-produtos');
    ulProd.innerHTML = produtos
      .map((pr) => {
        const ativo = Number(pr.ativo) === 1;
        return `
          <li class="list-group-item d-flex justify-content-between align-items-center gap-2">
            <div>
              <span class="fw-semibold">${pr.nome}</span>
              <span class="badge ${ativo ? 'bg-success' : 'bg-danger'} ms-1">${ativo ? 'Ativo' : 'Esgotado'}</span>
              <div class="small text-muted">${formatarMoeda(pr.preco_base)} • ${pr.categoria}</div>
            </div>
            <div class="btn-group btn-group-sm" role="group">
              <button class="btn btn-outline-primary btn-editar-prod" data-id="${pr.id}">Editar</button>
              <button class="btn btn-sm ${ativo ? 'btn-outline-danger' : 'btn-outline-success'} btn-toggle-prod"
                      data-id="${pr.id}" data-ativo="${ativo ? 0 : 1}">
                ${ativo ? 'Marcar Esgotado' : 'Marcar Ativo'}
              </button>
              <button class="btn btn-outline-danger btn-excluir-prod" data-id="${pr.id}" data-nome="${pr.nome}">Excluir</button>
            </div>
          </li>
        `;
      })
      .join('');

    const ulIng = document.getElementById('lista-admin-ingredientes');
    ulIng.innerHTML = ingredientes
      .map((ing) => {
        const ativo = Number(ing.ativo) === 1;
        return `
          <li class="list-group-item d-flex justify-content-between align-items-center gap-2">
            <div>
              <span class="fw-semibold">${ing.nome}</span>
              <span class="badge ${ativo ? 'bg-success' : 'bg-danger'} ms-1">${ativo ? 'Ativo' : 'Esgotado'}</span>
              <div class="small text-muted">${ing.tipo} • +${formatarMoeda(ing.preco_adicional)}</div>
            </div>
            <div class="btn-group btn-group-sm" role="group">
              <button class="btn btn-outline-primary btn-editar-ing" data-id="${ing.id}">Editar</button>
              <button class="btn btn-sm ${ativo ? 'btn-outline-danger' : 'btn-outline-success'} btn-toggle-ing"
                      data-id="${ing.id}" data-ativo="${ativo ? 0 : 1}">
                ${ativo ? 'Marcar Esgotado' : 'Marcar Ativo'}
              </button>
              <button class="btn btn-outline-danger btn-excluir-ing" data-id="${ing.id}" data-nome="${ing.nome}">Excluir</button>
            </div>
          </li>
        `;
      })
      .join('');

    document.querySelectorAll('.btn-toggle-prod').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const novoAtivo = btn.dataset.ativo === '1';
        const resp = await fetch(`/api/admin/produtos/${id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ativo: novoAtivo })
        });
        if (tratarSessaoExpirada(resp)) return;
        const data = await resp.json();
        if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao alterar produto.');
        mostrarAlertaAdmin('info', data.mensagem);
        carregarCatalogoAdmin();
      });
    });

    document.querySelectorAll('.btn-toggle-ing').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const novoAtivo = btn.dataset.ativo === '1';
        const resp = await fetch(`/api/admin/ingredientes/${id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ativo: novoAtivo })
        });
        if (tratarSessaoExpirada(resp)) return;
        const data = await resp.json();
        if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao alterar ingrediente.');
        mostrarAlertaAdmin('info', data.mensagem);
        carregarCatalogoAdmin();
      });
    });

    // NOVO (RF07): preencher o formulário com os dados atuais e entrar em modo edição.
    document.querySelectorAll('.btn-editar-prod').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pr = catalogoCache.produtos.find((p) => String(p.id) === btn.dataset.id);
        if (!pr) return;
        editandoProdutoId = pr.id;
        document.getElementById('prod-nome').value = pr.nome;
        document.getElementById('prod-preco').value = pr.preco_base;
        document.getElementById('prod-categoria').value = pr.categoria;
        document.getElementById('prod-desc').value = pr.descricao || '';
        document.getElementById('prod-limite').value = pr.limite_recheios || 2;
        document.getElementById('div-limite-recheios').classList.toggle('d-none', pr.categoria !== 'TAMANHO_MONTAR');
        document.getElementById('btn-submit-produto').textContent = 'Salvar alterações';
        document.getElementById('div-cancelar-produto').classList.remove('d-none');
        document.getElementById('form-produto').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });

    document.querySelectorAll('.btn-editar-ing').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ing = catalogoCache.ingredientes.find((i) => String(i.id) === btn.dataset.id);
        if (!ing) return;
        editandoIngredienteId = ing.id;
        document.getElementById('ing-nome').value = ing.nome;
        document.getElementById('ing-tipo').value = ing.tipo;
        document.getElementById('ing-preco').value = ing.preco_adicional;
        document.getElementById('btn-submit-ingrediente').textContent = 'Salvar alterações';
        document.getElementById('div-cancelar-ingrediente').classList.remove('d-none');
        document.getElementById('form-ingrediente').scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });

    // NOVO (RF07): excluir com confirmação. Produto usado em pedidos é
    // recusado pelo backend (409) — ver ProdutoModel.excluirProduto.
    document.querySelectorAll('.btn-excluir-prod').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm(`Excluir o produto "${btn.dataset.nome}"? Esta ação não pode ser desfeita.`)) return;
        const resp = await fetch(`/api/admin/produtos/${btn.dataset.id}`, { method: 'DELETE' });
        if (tratarSessaoExpirada(resp)) return;
        const data = await resp.json();
        if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao excluir produto.');
        mostrarAlertaAdmin('success', data.mensagem);
        carregarCatalogoAdmin();
      });
    });

    document.querySelectorAll('.btn-excluir-ing').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm(`Excluir o ingrediente "${btn.dataset.nome}"? Esta ação não pode ser desfeita.`)) return;
        const resp = await fetch(`/api/admin/ingredientes/${btn.dataset.id}`, { method: 'DELETE' });
        if (tratarSessaoExpirada(resp)) return;
        const data = await resp.json();
        if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao excluir ingrediente.');
        mostrarAlertaAdmin('success', data.mensagem);
        carregarCatalogoAdmin();
      });
    });
  } catch {
    mostrarAlertaAdmin('danger', 'Falha ao carregar catálogo administrativo.');
  }
}

function resetarFormProduto() {
  editandoProdutoId = null;
  document.getElementById('form-produto').reset();
  document.getElementById('div-limite-recheios').classList.add('d-none');
  document.getElementById('btn-submit-produto').textContent = '+ Adicionar';
  document.getElementById('div-cancelar-produto').classList.add('d-none');
}

function resetarFormIngrediente() {
  editandoIngredienteId = null;
  document.getElementById('form-ingrediente').reset();
  document.getElementById('btn-submit-ingrediente').textContent = '+ Adicionar Ingrediente';
  document.getElementById('div-cancelar-ingrediente').classList.add('d-none');
}

document.addEventListener('DOMContentLoaded', () => {
  const selCategoria = document.getElementById('prod-categoria');
  const divLimite = document.getElementById('div-limite-recheios');
  selCategoria.addEventListener('change', () => {
    divLimite.classList.toggle('d-none', selCategoria.value !== 'TAMANHO_MONTAR');
  });

  document.getElementById('form-produto').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      nome: document.getElementById('prod-nome').value.trim(),
      preco_base: Number(document.getElementById('prod-preco').value),
      categoria: selCategoria.value,
      descricao: document.getElementById('prod-desc').value.trim(),
      limite_recheios: Number(document.getElementById('prod-limite').value || 2)
    };

    // ALTERADO: em modo edição faz PUT /api/admin/produtos/:id; senão POST (criar).
    const url = editandoProdutoId ? `/api/admin/produtos/${editandoProdutoId}` : '/api/admin/produtos';
    const method = editandoProdutoId ? 'PUT' : 'POST';

    const resp = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (tratarSessaoExpirada(resp)) return;
    const data = await resp.json();
    if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao salvar produto.');
    resetarFormProduto();
    mostrarAlertaAdmin('success', data.mensagem);
    carregarCatalogoAdmin();
  });

  document.getElementById('btn-cancelar-edicao-prod').addEventListener('click', resetarFormProduto);

  document.getElementById('form-ingrediente').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      nome: document.getElementById('ing-nome').value.trim(),
      tipo: document.getElementById('ing-tipo').value,
      preco_adicional: Number(document.getElementById('ing-preco').value || 0)
    };

    // ALTERADO: em modo edição faz PUT /api/admin/ingredientes/:id; senão POST (criar).
    const url = editandoIngredienteId ? `/api/admin/ingredientes/${editandoIngredienteId}` : '/api/admin/ingredientes';
    const method = editandoIngredienteId ? 'PUT' : 'POST';

    const resp = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (tratarSessaoExpirada(resp)) return;
    const data = await resp.json();
    if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao salvar ingrediente.');
    resetarFormIngrediente();
    mostrarAlertaAdmin('success', data.mensagem);
    carregarCatalogoAdmin();
  });

  document.getElementById('btn-cancelar-edicao-ing').addEventListener('click', resetarFormIngrediente);

  document.getElementById('btn-atualizar-pedidos').addEventListener('click', carregarPedidos);

  carregarPedidos();
  carregarCatalogoAdmin();
});
