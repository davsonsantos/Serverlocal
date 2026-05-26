#!/bin/bash
set -e

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Projeto Manager - Setup${NC}"
echo -e "${GREEN}========================================${NC}"

# ── Detect WSL ──
IS_WSL=false
if grep -qi microsoft /proc/version 2>/dev/null; then
    IS_WSL=true
    echo -e "${YELLOW}WSL detected${NC}"
fi

# ── Install Homebrew ──
if ! command -v brew &>/dev/null; then
    echo -e "${YELLOW}Installing Homebrew...${NC}"
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    eval "$(/home/linuxbrew/.linuxbrew/bin/brew shellenv)"
    echo 'eval "$(/home/linuxbrew/.linuxbrew/bin/brew shellenv)"' >> ~/.profile
fi
eval "$(/home/linuxbrew/.linuxbrew/bin/brew shellenv)"

# ── Install packages ──
echo -e "${YELLOW}Installing PHP, Apache, MySQL, PostgreSQL...${NC}"
brew install php httpd mysql postgresql@16

# ── PHP config ──
PHP_MODULE=$(brew --prefix php)/lib/httpd/modules/libphp.so
if [ ! -f "$PHP_MODULE" ]; then
    PHP_MODULE=$(find "$(brew --prefix php)" -name 'libphp.so' 2>/dev/null | head -1)
fi

# ── Configure httpd.conf ──
HTTPD_CONF=$(brew --prefix)/etc/httpd/httpd.conf

cp "$HTTPD_CONF" "$HTTPD_CONF.bak" 2>/dev/null || true

# Listen ports
sed -i 's/^Listen 80$/Listen 8080/' "$HTTPD_CONF" 2>/dev/null || true
sed -i 's/^Listen 443$/Listen 8443/' "$HTTPD_CONF" 2>/dev/null || true
if ! grep -q '^Listen 8080' "$HTTPD_CONF"; then
    echo -e "\nListen 8080" >> "$HTTPD_CONF"
fi

# PHP module
if ! grep -q 'LoadModule php_module' "$HTTPD_CONF"; then
    echo -e "\n# PHP Module" >> "$HTTPD_CONF"
    echo "LoadModule php_module $PHP_MODULE" >> "$HTTPD_CONF"
    echo '<FilesMatch \.php$>' >> "$HTTPD_CONF"
    echo '    SetHandler application/x-httpd-php' >> "$HTTPD_CONF"
    echo '</FilesMatch>' >> "$HTTPD_CONF"
fi

# DocumentRoot
sed -i "s|^DocumentRoot \".*\"|DocumentRoot \"$HOME/Projetos\"|" "$HTTPD_CONF"
sed -i "s|<Directory \".*Projetos\">|<Directory \"$HOME/Projetos\">|" "$HTTPD_CONF"
sed -i 's|AllowOverride None|AllowOverride All|' "$HTTPD_CONF" 2>/dev/null || true

# SSL
sed -i 's|^#Include.*httpd-ssl.conf|Include conf/extra/httpd-ssl.conf|' "$HTTPD_CONF" 2>/dev/null || true
sed -i 's|^#LoadModule socache_shmcb_module|LoadModule socache_shmcb_module|' "$HTTPD_CONF" 2>/dev/null || true

# Confirm rewrite is loaded
if grep -q '^#LoadModule rewrite_module' "$HTTPD_CONF"; then
    sed -i 's|^#LoadModule rewrite_module|LoadModule rewrite_module|' "$HTTPD_CONF"
fi

# ── Configure httpd-ssl.conf ──
SSL_CONF=$(brew --prefix)/etc/httpd/extra/httpd-ssl.conf
if [ -f "$SSL_CONF" ]; then
    sed -i 's|^Listen 443|Listen 8443|' "$SSL_CONF" 2>/dev/null || true
    sed -i 's|_default_:443|_default_:8443|' "$SSL_CONF" 2>/dev/null || true
fi

# ── Start services ──
echo -e "${YELLOW}Starting services...${NC}"
brew services start mysql 2>/dev/null || true
brew services start postgresql@16 2>/dev/null || true

# ── Configure MySQL ──
echo -e "${YELLOW}Configuring MySQL...${NC}"
mysql -u root -e "ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY ''; FLUSH PRIVILEGES;" 2>/dev/null || true

# ── Configure PostgreSQL ──
echo -e "${YELLOW}Configuring PostgreSQL...${NC}"
createuser -s davtech 2>/dev/null || true
psql -c "ALTER USER davtech WITH PASSWORD 'davtech';" 2>/dev/null || true
createdb davtech 2>/dev/null || true

# ── Create Projetos directory ──
mkdir -p "$HOME/Projetos"

# ── Copy server files ──
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo -e "${YELLOW}Copying server files to ~/Projetos/server/...${NC}"
rm -rf "$HOME/Projetos/server"
cp -r "$SCRIPT_DIR" "$HOME/Projetos/server/"
chmod +x "$HOME/Projetos/server/install.sh" 2>/dev/null || true

# ── Create .htaccess ──
cat > "$HOME/Projetos/.htaccess" << 'HTACCESS'
RewriteEngine On

RewriteRule ^$ server/index.php [L]

RewriteCond %{DOCUMENT_ROOT}/server%{REQUEST_URI} -f [OR]
RewriteCond %{DOCUMENT_ROOT}/server%{REQUEST_URI} -d
RewriteRule ^(.*)$ server/$1 [L]
HTACCESS

# ── Generate SSL CA and certs ──
echo -e "${YELLOW}Generating SSL certificates...${NC}"
mkdir -p "$HOME/Projetos/.ca" "$HOME/Projetos/.certs"

if [ ! -f "$HOME/Projetos/.ca/ca.key" ]; then
    openssl genrsa -out "$HOME/Projetos/.ca/ca.key" 2048
    openssl req -x509 -new -nodes -key "$HOME/Projetos/.ca/ca.key" -days 3650 \
        -out "$HOME/Projetos/.ca/ca.crt" \
        -subj "/C=BR/ST=Local/L=Dev/O=Dev Local/CN=Projeto Manager CA"
fi

if [ ! -f "$HOME/Projetos/.certs/default.key" ]; then
    openssl req -new -newkey rsa:2048 -nodes -keyout "$HOME/Projetos/.certs/default.key" \
        -out "$HOME/Projetos/.certs/default.csr" \
        -subj "/C=BR/ST=Local/L=Dev/O=Dev Local/CN=localhost"
    cat > "$HOME/Projetos/.certs/default.ext" << 'EOF'
subjectAltName=DNS:localhost,DNS:*.app.local,DNS:*.dev.local
EOF
    openssl x509 -req -days 3650 -in "$HOME/Projetos/.certs/default.csr" \
        -CA "$HOME/Projetos/.ca/ca.crt" -CAkey "$HOME/Projetos/.ca/ca.key" \
        -CAcreateserial -out "$HOME/Projetos/.certs/default.crt" \
        -extfile "$HOME/Projetos/.certs/default.ext"
    rm -f "$HOME/Projetos/.certs/default.csr" "$HOME/Projetos/.certs/default.ext"
fi

# ── Create ssl-projects.conf placeholder ──
mkdir -p "$HOME/Projetos/.ca"
cat > "$HOME/Projetos/.ca/ssl-projects.conf" << 'EOF'
# SSL VirtualHosts for per-project domains
# Generated automatically by Projeto Manager
EOF

# ── Restart Apache ──
echo -e "${YELLOW}Restarting Apache...${NC}"
brew services restart httpd

# ── Done ──
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Setup completo!${NC}"
echo -e "${GREEN}  Acesse: http://localhost:8080${NC}"
echo -e "${GREEN}  HTTPS:  https://localhost:8443${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${YELLOW}Credenciais:${NC}"
echo -e "  MySQL:      root / (senha vazia)"
echo -e "  PostgreSQL: davtech / davtech"
echo ""
if [ "$IS_WSL" = true ]; then
    echo -e "${YELLOW}Para acessar do Windows, adicione no arquivo hosts:${NC}"
    echo -e "  127.0.0.1 seuprojeto.dev.local"
    echo ""
    echo -e "${YELLOW}Para confiar o certificado CA no Windows (como Admin):${NC}"
    echo -e "  Import-Certificate -FilePath \"\$env:USERPROFILE\\Projetos\\.ca\\ca.crt\" -CertStoreLocation Cert:\\LocalMachine\\Root"
fi
