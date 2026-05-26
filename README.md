# Projeto Manager

Painel web para gerenciar projetos locais de desenvolvimento em WSL/Ubuntu.

## Requisitos

- Ubuntu 20.04+ ou WSL 2 com Ubuntu
- Git
- ~5 GB de espaço livre (para Homebrew + pacotes)

## Instalação

```bash
git clone https://github.com/SEU_USUARIO/projeto-manager.git ~/projeto-manager
cd ~/projeto-manager
chmod +x install.sh
./install.sh
```

O script instala automaticamente:
- **Homebrew** (gerenciador de pacotes)
- **PHP 8.4** com módulos MySQL e PostgreSQL
- **Apache 2.4** nas portas 8080 (HTTP) e 8443 (HTTPS)
- **MySQL 9.x** na porta 3306
- **PostgreSQL 16** na porta 5432

Após a instalação, acesse: **http://localhost:8080**

## Funcionalidades

### Painel de Projetos
- Lista todos os projetos em `~/Projetos/`
- Detecta automaticamente o tipo (PHP/Laravel, Node/Astro/Vue, etc.)
- Botão **Abrir** para acessar o projeto no navegador
- Botão **npm dev** para iniciar servidor de desenvolvimento
- Botão **Sail** para iniciar Docker (projetos Laravel)
- Botão **VS Code** para abrir o projeto no editor
- Botão **Terminal** para abrir o Windows Terminal na pasta

### Gerenciamento por Projeto
- **Hostname personalizado** — configure DNS local (ex: meusite.dev.local)
- **Porta personalizada** — configure a porta do servidor dev
- **Script npm** — defina qual script npm executar (padrão: dev)
- **HTTPS** — certificado SSL gerado automaticamente via CA local
- **Hosts Windows** — adiciona entrada no arquivo hosts automaticamente

### Novo Projeto
Crie projetos diretamente pelo painel:
- **Laravel** — via `composer create-project`
- **Astro** — via `npm create astro@latest`
- **Vue + Vite** — via `npm create vite@latest`
- **PHP Puro (MVC)** — estrutura base com roteador, banco de dados (MySQL ou PostgreSQL), e Tailwind CSS

### SSL
- CA local gerada automaticamente em `~/.ca/`
- Certificados por projeto em `~/.certs/`
- Acesso HTTPS em `https://seudominio:8443`

### Banco de Dados
- MySQL: root / (senha vazia), porta 3306
- PostgreSQL: davtech / davtech, porta 5432
- Status de conexão exibido no painel

## Estrutura

```
~/Projetos/
├── .htaccess                 # Rewrite para server/
├── server/
│   ├── index.php             # Painel principal
│   ├── style.css             # Estilos (Tailwind + custom)
│   ├── app.js                # JavaScript
│   ├── install.sh            # Script de instalação
│   └── README.md
├── .ca/                      # Autoridade Certificadora local
├── .certs/                   # Certificados SSL dos projetos
├── MeuProjeto/               # Seus projetos aqui
│   ├── .project-config       # Config (host, port, npmScript)
│   ├── package.json
│   └── ...
└── ...
```

## Personalização

Cada projeto pode ter um arquivo `.project-config` gerado pelo painel:

```json
{
    "host": "meuprojeto.dev.local",
    "port": 3000,
    "npmScript": "dev"
}
```

## Créditos

- Tailwind CSS via CDN
- Apache, PHP, MySQL, PostgreSQL via Homebrew
- Icons: Unicode
# Serverlocal
