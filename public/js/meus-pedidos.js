// public/js/meus-pedidos.js — NOVO
// Histórico de pedidos do cliente logado (RF06).
// GET /api/meus-pedidos devolve só os pedidos do usuario_id da sessão.
// 401 aqui não deveria acontecer (a página /meus-pedidos já exige login
// no servidor), mas por segurança redireciona para /login.
const STATUS_BADGE = {
  PENDENTE: 'bg-warning text-dark',
  EM_PREPARO: 'bg-info text-dark',
  SAIU_PARA_ENTREGA: 'bg-primary',
  FINALIZADO: 'bg-success'
};

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function formatarData(dataHora) {
  if (!dataHora) return '';
  const d = new Date(dataHora);
  if (Number.isNaN(d.getTime())) return String(dataHora);
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

async function carregarMeusPedidos() {
  const container = document.getElementById('lista-meus-pedidos');
  const alerta = document.getElementById('alerta-pedidos');
  try {
    const resp = await fetch('/api/meus-pedidos');
    if (resp.status === 401) {
      window.location.href = '/login?redirect=/meus-pedidos';
      return;
    }
    const pedidos = await resp.json();
    if (!resp.ok) throw new Error(pedidos.erro || 'Erro ao carregar pedidos.');

    if (!pedidos.length) {
      container.innerHTML = '<div class="col-12"><p class="text-muted">Você ainda não fez nenhum pedido. <a href="/">Ver cardápio</a></p></div>';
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

        return `
          <div class="col-12 col-md-6 col-lg-4">
            <div class="card card-batataria shadow-sm h-100">
              <div class="card-header d-flex justify-content-between align-items-center">
                <strong>Pedido #${p.id}</strong>
                <span class="badge ${STATUS_BADGE[p.status] || 'bg-secondary'}">${p.status}</span>
              </div>
              <div class="card-body">
                <div class="small text-muted">${formatarData(p.data_hora)} • ${p.tipo_entrega}</div>
                ${p.endereco_entrega ? `<div class="small text-muted">End: ${p.endereco_entrega}</div>` : ''}
                ${p.observacoes ? `<div class="small text-warning-emphasis">Obs: ${p.observacoes}</div>` : ''}
                <ul class="list-group list-group-flush my-2">${itensHtml}</ul>
                <div class="fw-bold">Total: ${formatarMoeda(p.valor_total)}</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  } catch (err) {
    alerta.className = 'alert alert-danger';
    alerta.textContent = err.message || 'Erro ao carregar seu histórico de pedidos.';
    alerta.classList.remove('d-none');
  }
}

document.addEventListener('DOMContentLoaded', carregarMeusPedidos);
