const CARRINHO_KEY = 'batataria_carrinho';

let cardapioData = { produtos: [], ingredientes: [] };
let tamanhoSelecionado = null;
let modalInstance = null;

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
  atualizarContadorCarrinho();
}

function atualizarContadorCarrinho() {
  const itens = obterCarrinho();
  const totalQtd = itens.reduce((acc, item) => acc + Number(item.quantidade || 1), 0);
  const el = document.getElementById('contador-carrinho');
  if (el) el.textContent = totalQtd;
}

function adicionarItemProntoOuBebida(produto) {
  const carrinho = obterCarrinho();
  const existente = carrinho.find(
    (c) => c.produto_base_id === produto.id && !c.personalizacao
  );

  if (existente) {
    existente.quantidade += 1;
  } else {
    carrinho.push({
      produto_base_id: produto.id,
      nome: produto.nome,
      categoria: produto.categoria,
      preco_unitario: Number(produto.preco_base),
      quantidade: 1,
      recheios_ids: [],
      adicionais_ids: [],
      personalizacao: null
    });
  }

  salvarCarrinho(carrinho);
}

function calcularPrecoModal() {
  if (!tamanhoSelecionado) return 0;

  const adicionaisChecks = document.querySelectorAll('.check-adicional:checked');
  let extra = 0;
  adicionaisChecks.forEach((chk) => {
    extra += Number(chk.dataset.preco || 0);
  });

  return Number(tamanhoSelecionado.preco_base) + extra;
}

function validarLimiteRecheiosModal() {
  if (!tamanhoSelecionado) return true;
  const checks = [...document.querySelectorAll('.check-recheio')];
  const selecionados = checks.filter((c) => c.checked).length;
  const limite = Number(tamanhoSelecionado.limite_recheios || 0);
  const erroEl = document.getElementById('erro-modal');
  const contadorEl = document.getElementById('contador-recheios-modal');

  if (contadorEl) {
    contadorEl.textContent = `${selecionados}/${limite}`;
  }

  const atingiuLimite = selecionados >= limite;
  checks.forEach((chk) => {
    const deveDesabilitar = atingiuLimite && !chk.checked;
    chk.disabled = deveDesabilitar;
    const linha = chk.closest('.opcao-ingrediente');
    if (linha) linha.classList.toggle('desabilitada', deveDesabilitar);
  });

  if (selecionados > limite) {
    erroEl.textContent = `Você atingiu o limite de ${limite} recheios na ${tamanhoSelecionado.nome} (RN01).`;
    erroEl.classList.remove('d-none');
    return false;
  }

  if (atingiuLimite) {
    erroEl.textContent = `Limite de ${limite}/${limite} recheios atingido. Desmarque um para trocar.`;
    erroEl.classList.remove('d-none');
  } else {
    erroEl.classList.add('d-none');
  }
  return true;
}

function abrirModalMontagem(produto) {
  tamanhoSelecionado = produto;
  document.getElementById('modal-titulo').textContent = `Monte sua ${produto.nome}`;
  document.getElementById('modal-limite-info').innerHTML =
    `Preço base: <strong>${formatarMoeda(produto.preco_base)}</strong> • Escolha até ${produto.limite_recheios} recheios principais (<span id="contador-recheios-modal">0/${produto.limite_recheios}</span>)`;
  document.getElementById('erro-modal').classList.add('d-none');

  const recheios = cardapioData.ingredientes.filter((i) => i.tipo === 'RECHEIO_PRINCIPAL');
  const adicionais = cardapioData.ingredientes.filter((i) => i.tipo === 'ADICIONAL');

  const divRecheios = document.getElementById('container-recheios');
  divRecheios.innerHTML = recheios
    .map(
      (r) => `
      <label class="opcao-ingrediente" for="rec-${r.id}">
        <div class="form-check m-0">
          <input class="form-check-input check-recheio" type="checkbox" value="${r.id}" data-nome="${r.nome}" id="rec-${r.id}" />
          <span class="form-check-label fw-medium ms-1">${r.nome}</span>
        </div>
        <span class="small text-muted">Incluso</span>
      </label>
    `
    )
    .join('');

  const divAdicionais = document.getElementById('container-adicionais');
  divAdicionais.innerHTML = adicionais
    .map(
      (a) => `
      <label class="opcao-ingrediente" for="add-${a.id}">
        <div class="form-check m-0">
          <input class="form-check-input check-adicional" type="checkbox" value="${a.id}" data-nome="${a.nome}" data-preco="${a.preco_adicional}" id="add-${a.id}" />
          <span class="form-check-label fw-medium ms-1">${a.nome}</span>
        </div>
        <span class="small fw-semibold text-success">+ ${formatarMoeda(a.preco_adicional)}</span>
      </label>
    `
    )
    .join('');

  document.querySelectorAll('.check-recheio').forEach((el) => {
    el.addEventListener('change', validarLimiteRecheiosModal);
  });

  document.querySelectorAll('.check-adicional').forEach((el) => {
    el.addEventListener('change', () => {
      document.getElementById('modal-preco-total').textContent = formatarMoeda(calcularPrecoModal());
    });
  });

  document.getElementById('modal-preco-total').textContent = formatarMoeda(produto.preco_base);
  modalInstance.show();
}

function renderizarCardapio() {
  const tamanhos = cardapioData.produtos.filter((p) => p.categoria === 'TAMANHO_MONTAR');
  const prontosBebidas = cardapioData.produtos.filter((p) => p.categoria !== 'TAMANHO_MONTAR');

  const divTamanhos = document.getElementById('lista-tamanhos');
  divTamanhos.innerHTML = tamanhos
    .map(
      (t) => `
      <div class="col-12 col-md-6">
        <div class="card card-batataria h-100 shadow-sm">
          <div class="card-body d-flex flex-column justify-content-between">
            <div>
              <span class="badge-passo mb-2 d-inline-block">Monte do seu jeito</span>
              <h5 class="card-title fw-bold">${t.nome}</h5>
              <p class="card-text text-muted small">${t.descricao || ''}</p>
            </div>
            <div class="d-flex justify-content-between align-items-center mt-3">
              <strong class="fs-5 preco-destaque">${formatarMoeda(t.preco_base)}</strong>
              <button class="btn btn-vinho btn-montar" data-id="${t.id}">Montar</button>
            </div>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  const divProntos = document.getElementById('lista-prontos-bebidas');
  divProntos.innerHTML = prontosBebidas
    .map(
      (p) => `
      <div class="col-12 col-md-6">
        <div class="card card-batataria h-100 shadow-sm">
          <div class="card-body d-flex flex-column justify-content-between">
            <div>
              <span class="badge bg-secondary mb-2">${p.categoria === 'BEBIDA' ? 'Bebida' : 'Pronta'}</span>
              <h5 class="card-title fw-bold">${p.nome}</h5>
              <p class="card-text text-muted small">${p.descricao || ''}</p>
            </div>
            <div class="d-flex justify-content-between align-items-center mt-3">
              <strong class="fs-5 preco-destaque">${formatarMoeda(p.preco_base)}</strong>
              <button class="btn btn-mostarda btn-add-pronto" data-id="${p.id}">+ Adicionar</button>
            </div>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  document.querySelectorAll('.btn-montar').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = tamanhos.find((item) => item.id === Number(btn.dataset.id));
      if (prod) abrirModalMontagem(prod);
    });
  });

  document.querySelectorAll('.btn-add-pronto').forEach((btn) => {
    btn.addEventListener('click', () => {
      const prod = prontosBebidas.find((item) => item.id === Number(btn.dataset.id));
      if (prod) adicionarItemProntoOuBebida(prod);
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  modalInstance = new bootstrap.Modal(document.getElementById('modalMontarBatata'));
  atualizarContadorCarrinho();

  document.getElementById('btn-adicionar-montada').addEventListener('click', () => {
    if (!tamanhoSelecionado || !validarLimiteRecheiosModal()) return;

    const recheiosChecks = [...document.querySelectorAll('.check-recheio:checked')];
    const adicionaisChecks = [...document.querySelectorAll('.check-adicional:checked')];

    const recheiosIds = recheiosChecks.map((c) => Number(c.value));
    const adicionaisIds = adicionaisChecks.map((c) => Number(c.value));
    const precoUnitario = calcularPrecoModal();

    const carrinho = obterCarrinho();
    carrinho.push({
      produto_base_id: tamanhoSelecionado.id,
      nome: tamanhoSelecionado.nome,
      categoria: tamanhoSelecionado.categoria,
      preco_unitario: precoUnitario,
      quantidade: 1,
      recheios_ids: recheiosIds,
      adicionais_ids: adicionaisIds,
      personalizacao: {
        recheios: recheiosChecks.map((c) => c.dataset.nome),
        adicionais: adicionaisChecks.map((c) => c.dataset.nome)
      }
    });

    salvarCarrinho(carrinho);
    modalInstance.hide();
  });

  try {
    const resp = await fetch('/api/cardapio');
    if (!resp.ok) throw new Error('Falha ao carregar cardápio');
    cardapioData = await resp.json();
    renderizarCardapio();
  } catch (err) {
    const alerta = document.getElementById('alerta-status');
    alerta.textContent = 'Não foi possível carregar o cardápio. Verifique se o servidor está rodando.';
    alerta.classList.remove('d-none');
  }
});