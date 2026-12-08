const STATUS_LISTA = ['PENDENTE', 'EM_PREPARO', 'SAIU_PARA_ENTREGA', 'FINALIZADO'];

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

async function carregarPedidos() {
  const container = document.getElementById('fila-pedidos');
  try {
    const resp = await fetch('/api/admin/pedidos');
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
    const { produtos, ingredientes } = await resp.json();

    const ulProd = document.getElementById('lista-admin-produtos');
    ulProd.innerHTML = produtos
      .map((pr) => {
        const ativo = Number(pr.ativo) === 1;
        return `
          <li class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <span class="fw-semibold">${pr.nome}</span>
              <span class="badge ${ativo ? 'bg-success' : 'bg-danger'} ms-1">${ativo ? 'Ativo' : 'Esgotado'}</span>
              <div class="small text-muted">${formatarMoeda(pr.preco_base)} • ${pr.categoria}</div>
            </div>
            <button class="btn btn-sm ${ativo ? 'btn-outline-danger' : 'btn-outline-success'} btn-toggle-prod"
                    data-id="${pr.id}" data-ativo="${ativo ? 0 : 1}">
              ${ativo ? 'Marcar Esgotado' : 'Marcar Ativo'}
            </button>
          </li>
        `;
      })
      .join('');

    const ulIng = document.getElementById('lista-admin-ingredientes');
    ulIng.innerHTML = ingredientes
      .map((ing) => {
        const ativo = Number(ing.ativo) === 1;
        return `
          <li class="list-group-item d-flex justify-content-between align-items-center">
            <div>
              <span class="fw-semibold">${ing.nome}</span>
              <span class="badge ${ativo ? 'bg-success' : 'bg-danger'} ms-1">${ativo ? 'Ativo' : 'Esgotado'}</span>
              <div class="small text-muted">${ing.tipo} • +${formatarMoeda(ing.preco_adicional)}</div>
            </div>
            <button class="btn btn-sm ${ativo ? 'btn-outline-danger' : 'btn-outline-success'} btn-toggle-ing"
                    data-id="${ing.id}" data-ativo="${ativo ? 0 : 1}">
              ${ativo ? 'Marcar Esgotado' : 'Marcar Ativo'}
            </button>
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
        const data = await resp.json();
        if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao alterar ingrediente.');
        mostrarAlertaAdmin('info', data.mensagem);
        carregarCatalogoAdmin();
      });
    });
  } catch {
    mostrarAlertaAdmin('danger', 'Falha ao carregar catálogo administrativo.');
  }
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

    const resp = await fetch('/api/admin/produtos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao criar produto.');
    e.target.reset();
    divLimite.classList.add('d-none');
    mostrarAlertaAdmin('success', data.mensagem);
    carregarCatalogoAdmin();
  });

  document.getElementById('form-ingrediente').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      nome: document.getElementById('ing-nome').value.trim(),
      tipo: document.getElementById('ing-tipo').value,
      preco_adicional: Number(document.getElementById('ing-preco').value || 0)
    };

    const resp = await fetch('/api/admin/ingredientes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    if (!resp.ok) return mostrarAlertaAdmin('danger', data.erro || 'Erro ao criar ingrediente.');
    e.target.reset();
    mostrarAlertaAdmin('success', data.mensagem);
    carregarCatalogoAdmin();
  });

  document.getElementById('btn-atualizar-pedidos').addEventListener('click', carregarPedidos);

  carregarPedidos();
  carregarCatalogoAdmin();
});