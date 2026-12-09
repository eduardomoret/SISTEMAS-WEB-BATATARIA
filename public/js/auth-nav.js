// public/js/auth-nav.js — NOVO
// Estado de autenticação na navbar, compartilhado por index, checkout,
// admin e meus-pedidos. Preenche o elemento #auth-area (se existir):
//   - Logado: "Olá, <nome>" + link Meus Pedidos (+ Admin, se perfil ADMIN) + Sair
//   - Sem login: links Entrar / Cadastrar
// Usa GET /api/auth/me; 401 = visitante (comportamento normal, sem erro).
// Incluído ANTES do script próprio de cada página.
async function atualizarNavAuth() {
  const area = document.getElementById('auth-area');
  if (!area) return;

  let usuario = null;
  try {
    const resp = await fetch('/api/auth/me');
    if (resp.ok) {
      const data = await resp.json();
      usuario = data.usuario;
    }
  } catch {
    usuario = null;
  }

  if (!usuario) {
    area.innerHTML = `
      <a class="btn btn-outline-light btn-sm" href="/login">Entrar</a>
      <a class="btn btn-mostarda btn-sm fw-semibold" href="/cadastro">Cadastrar</a>
    `;
    return;
  }

  const primeiroNome = String(usuario.nome || '').split(' ')[0];
  const linkAdmin = usuario.perfil === 'ADMIN'
    ? `<a class="btn btn-outline-light btn-sm" href="/admin">Admin</a>`
    : '';
  area.innerHTML = `
    <span class="text-white small">Olá, <strong>${primeiroNome}</strong></span>
    ${linkAdmin}
    <a class="btn btn-outline-light btn-sm" href="/meus-pedidos">Meus Pedidos</a>
    <button class="btn btn-outline-light btn-sm" id="btn-sair" type="button">Sair</button>
  `;

  document.getElementById('btn-sair').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  });
}

document.addEventListener('DOMContentLoaded', atualizarNavAuth);
