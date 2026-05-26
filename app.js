function openModal(name) {
        document.getElementById('modal-' + name).classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    function closeModal(name) {
        document.getElementById('modal-' + name).classList.remove('active');
        document.body.style.overflow = '';
    }
    document.querySelectorAll('.modal-overlay').forEach(el => {
        el.addEventListener('click', function(e) {
            if (e.target === this) { this.classList.remove('active'); document.body.style.overflow = ''; }
        });
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(el => el.classList.remove('active'));
            document.body.style.overflow = '';
        }
    });

    function toast(msg, type) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();
        const t = document.createElement('div');
        t.className = 'toast' + (type ? ' ' + type : '');
        t.innerHTML = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 7000);
    }

    async function openConfig(project) {
        document.getElementById('cfg-project').value = project;
        try {
            const r = await fetch('?action=get-config&project=' + project);
            const cfg = await r.json();
            document.getElementById('cfg-host').value = cfg.host || '';
            document.getElementById('cfg-port').value = cfg.port || '';
            document.getElementById('cfg-npmScript').value = cfg.npmScript || '';
            document.getElementById('modal-config').classList.add('active');
            document.body.style.overflow = 'hidden';
        } catch (e) {
            toast('Erro ao carregar config', 'error');
        }
    }

    async function saveConfig() {
        const project = document.getElementById('cfg-project').value;
        const host = document.getElementById('cfg-host').value.trim();
        const port = document.getElementById('cfg-port').value.trim();
        const npmScript = document.getElementById('cfg-npmScript').value.trim();

        const btn = document.getElementById('btn-save-config');
        btn.disabled = true;
        btn.textContent = 'Salvando...';

        try {
            const body = new URLSearchParams();
            if (host) body.set('host', host);
            if (port) body.set('port', port);
            if (npmScript) body.set('npmScript', npmScript);

            const r = await fetch('?action=save-config&project=' + project, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: body.toString()
            });
            const d = await r.json();
            if (d.ok) {
                toast('Configuração salva!');
                closeModal('config');
                location.reload();
            } else {
                toast('Erro ao salvar', 'error');
            }
        } catch (e) {
            toast('Erro ao salvar', 'error');
        }
        btn.disabled = false;
        btn.textContent = 'Salvar';
    }

    async function addHostsEntry(project) {
        try {
            const r = await fetch('?action=hosts-add&project=' + project);
            const d = await r.json();
            if (d.ok) {
                toast(d.exists ? 'Entrada ja existe no hosts' : 'Host adicionado ao C:\\Windows\\System32\\drivers\\etc\\hosts', '');
            } else {
                toast('Erro: ' + (d.error || 'desconhecido'), 'error');
            }
        } catch (e) {
            toast('Erro ao adicionar hosts', 'error');
        }
    }

    function toggleDbField() {
        const show = document.getElementById('np-type').value === 'php-puro';
        document.getElementById('np-db-field').style.display = show ? '' : 'none';
    }

    async function createProject() {
        const name = document.getElementById('np-name').value.trim();
        const type = document.getElementById('np-type').value;
        if (!name) { toast('Digite um nome para o projeto', 'error'); return; }
        const btn = document.getElementById('btn-create-project');
        const output = document.getElementById('np-output');
        btn.disabled = true;
        btn.textContent = type === 'php-puro' ? 'Criando... (pode levar alguns segundos)' : 'Criando...';
        output.style.display = 'block';
        output.textContent = 'Iniciando...';
        try {
            const body = new URLSearchParams({ name, type });
            if (type === 'php-puro') body.set('db', document.getElementById('np-db').value);
            const r = await fetch('?action=create-project', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() });
            const d = await r.json();
            if (d.ok) {
                output.textContent = 'Projeto criado com sucesso!';
                toast(name + ' criado!');
                closeModal('new-project');
                location.reload();
            } else {
                output.textContent = d.error || 'Erro ao criar projeto';
                toast('Erro ao criar ' + name, 'error');
            }
        } catch (e) {
            output.textContent = 'Erro de conexao: ' + e.message;
            toast('Erro ao criar projeto', 'error');
        }
        btn.disabled = false;
        btn.textContent = 'Criar';
    }

    function openRootTerminal() {
        fetch('?action=terminal-root')
            .then(r => r.json())
            .then(d => { if (!d.ok) toast('Erro ao abrir terminal', 'error'); })
            .catch(() => toast('Erro ao abrir terminal', 'error'));
    }

    function openTerminal(project) {
        fetch('?action=terminal&project=' + project)
            .then(r => r.json())
            .then(d => { if (!d.ok) toast('Erro ao abrir terminal: ' + (d.error || ''), 'error'); })
            .catch(() => toast('Erro ao abrir terminal', 'error'));
    }

    function openCode(project) {
        fetch('?action=code&project=' + project)
            .then(r => r.json())
            .then(d => { if (!d.ok) toast('Erro ao abrir VS Code: ' + (d.error || ''), 'error'); })
            .catch(() => toast('Erro ao abrir VS Code', 'error'));
    }

    function copyCmd(el) {
        const text = el.textContent.replace('clique para copiar', '').trim();
        navigator.clipboard.writeText(text).then(() => {
            toast('Comando copiado! Cole no PowerShell como Administrador');
        }).catch(() => {
            toast('Copie manualmente: ' + text);
        });
    }

    function openLogs(project) {
        document.getElementById('logs-title').textContent = project;
        document.getElementById('logs-content').textContent = 'carregando...';
        document.getElementById('modal-logs').classList.add('active');
        document.body.style.overflow = 'hidden';

        fetch('?action=logs&project=' + project)
            .then(r => r.json())
            .then(d => {
                const el = document.getElementById('logs-content');
                if (d.lines && d.lines.length > 0) {
                    el.textContent = d.lines.join('');
                } else {
                    el.textContent = '(vazio - nenhuma saida ainda)';
                }
                el.scrollTop = el.scrollHeight;
            })
            .catch(() => {
                document.getElementById('logs-content').textContent = 'Erro ao carregar logs';
            });
    }

    async function toggle(project, type) {
        const btn = document.getElementById(type + '-' + project);
        const badge = document.getElementById('badge-' + project);
        const logsBtn = document.getElementById('logs-' + project);
        const openBtn = document.getElementById('open-' + project);
        const devUrl = document.getElementById('devurl-' + project);
        if (btn.disabled) return;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>';

        const isRunning = badge.style.display !== 'none';
        const action = isRunning ? 'stop' : 'start';

        try {
            const r = await fetch('?action=' + action + '&project=' + project + '&type=' + type);
            const d = await r.json();
            if (d.ok) {
                if (action === 'start') {
                    badge.style.display = 'inline-flex';
                    btn.classList.add('stop');
                    btn.textContent = type === 'sail' ? 'Sail ▼' : 'npm ▼';
                    if (type === 'npm') {
                        logsBtn.style.display = 'inline';
                        if (d.url && openBtn) openBtn.href = d.url;
                        if (d.url && devUrl) { devUrl.textContent = d.url; devUrl.style.display = 'inline'; }
                    }
                } else {
                    badge.style.display = 'none';
                    btn.classList.remove('stop');
                    btn.textContent = type === 'sail' ? 'Sail' : 'npm dev';
                    logsBtn.style.display = 'none';
                    if (devUrl) devUrl.style.display = 'none';
                }
            } else {
                toast((d.error || 'Erro ao ' + action), 'error');
            }
        } catch (e) {
            console.error(e);
        }
        btn.disabled = false;
    }

    async function refreshStatus() {
        try {
            const r = await fetch('?action=status-all');
            const data = await r.json();
            for (const [project, st] of Object.entries(data)) {
                const badge = document.getElementById('badge-' + project);
                const logsBtn = document.getElementById('logs-' + project);
                const btnS = document.getElementById('sail-' + project);
                const btnN = document.getElementById('npm-' + project);
                const openBtn = document.getElementById('open-' + project);
                const devUrl = document.getElementById('devurl-' + project);
                if (!badge) continue;
                if (st.running) {
                    badge.style.display = 'inline-flex';
                    if (st.type === 'npm' && logsBtn) logsBtn.style.display = 'inline';
                    if (st.type === 'sail' && btnS) { btnS.classList.add('stop'); btnS.textContent = 'Sail ▼'; }
                    if (st.type === 'npm' && btnN) { btnN.classList.add('stop'); btnN.textContent = 'npm ▼'; }
                    if (st.url && openBtn) { openBtn.href = st.url; }
                    if (st.url && devUrl) { devUrl.textContent = st.url; devUrl.style.display = 'inline'; }
                } else {
                    if (devUrl) devUrl.style.display = 'none';
                }
            }
        } catch (e) {}
    }

    refreshStatus();
    setInterval(refreshStatus, 10000);