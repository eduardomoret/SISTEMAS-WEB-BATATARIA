// public/js/auth.js — NOVO
// Lógica dos formulários de login (/login) e cadastro (/cadastro).
// Um só arquivo atende as duas páginas: cada uma tem só o seu form.
// Após o login, volta para a página indicada em ?redirect= (ex.: /admin
// ou /meus-pedidos) ou para a tela inicial.
function exibirMsgAuth(id, tipo, texto) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `alert alert-${tipo}`;
  el.textContent = texto;
  el.classList.remove('d-none');
}

function destinoAposLogin() {
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get('redirect');
  // Só aceita redirecionamento interno, para não virar open-redirect.
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect;
  }
  return '/';
}

document.addEventListener('DOMContentLoaded', () => {
  const formLogin = document.getElementById('form-login');
  if (formLogin) {
    const params = new URLSearchParams(window.location.search);
    if (params.get('cadastrado') === '1') {
      exibirMsgAuth('mensagem-login', 'success', 'Cadastro realizado! Faça login para continuar.');
    }
    formLogin.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        email: document.getElementById('login-email').value.trim(),
        senha: document.getElementById('login-senha').value
      };
      try {
        const resp = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await resp.json();
        if (!resp.ok) return exibirMsgAuth('mensagem-login', 'danger', data.erro || 'Erro ao entrar.');
        window.location.href = destinoAposLogin();
      } catch {
        exibirMsgAuth('mensagem-login', 'danger', 'Erro de comunicação com o servidor.');
      }
    });
  }

  const formCadastro = document.getElementById('form-cadastro');
  if (formCadastro) {
    formCadastro.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        nome: document.getElementById('cad-nome').value.trim(),
        email: document.getElementById('cad-email').value.trim(),
        senha: document.getElementById('cad-senha').value,
        telefone: document.getElementById('cad-telefone').value.trim() || null,
        endereco_padrao: document.getElementById('cad-endereco').value.trim() || null
      };
      try {
        const resp = await fetch('/api/auth/cadastro', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await resp.json();
        if (!resp.ok) return exibirMsgAuth('mensagem-cadastro', 'danger', data.erro || 'Erro ao cadastrar.');
        window.location.href = '/login?cadastrado=1';
      } catch {
        exibirMsgAuth('mensagem-cadastro', 'danger', 'Erro de comunicação com o servidor.');
      }
    });
  }
});
