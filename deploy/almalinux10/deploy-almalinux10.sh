#!/usr/bin/env bash
set -Eeuo pipefail
umask 022
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
DOMAIN_NAME=${DOMAIN_NAME:-_}
FRONT_SRC_DIR=${FRONT_SRC_DIR:-/srv/ticketing/frontend}
BACK_SRC_DIR=${BACK_SRC_DIR:-/srv/ticketing/backend}
APP_DIR=${APP_DIR:-/opt/ticketing}
BACKEND_PORT=${BACKEND_PORT:-8089}
SKIP_BUILD=${SKIP_BUILD:-0}
SPRING_PROFILE=${SPRING_PROFILE:-prod}
JAVA17_HOME=${JAVA17_HOME:-}
FIREWALL_ZONE=${FIREWALL_ZONE:-}
KIT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
ENV_FILE=/etc/ticketing/backend.env
UNIT=/etc/systemd/system/ticketing-backend.service
SITE=/etc/nginx/conf.d/ticketing.conf
MAIN=/etc/nginx/nginx.conf
WEB=$APP_DIR/frontend
JAR=$APP_DIR/backend/app.jar
ARTIFACT=ticketing-springboot-app-0.0.1-SNAPSHOT.jar
SERVICE=ticketing-backend.service
WORK= RELEASE= PREVIOUS=
transaction=0
api_was_active=0
web_was_active=0
api_was_enabled=0
web_was_enabled=0

log() {
    local color=36
    [[ $1 != ERROR ]] || color=31
    if [[ -t 2 ]]; then printf '\033[%sm[%s]\033[0m %s\n' "$color" "$1" "$2" >&2
    else printf '[%s] %s\n' "$1" "$2" >&2
    fi
}
die() { log ERROR "$1"; exit 1; }
trap 'log ERROR "Line $LINENO: $BASH_COMMAND (exit $?)"' ERR

preflight() {
    (( EUID == 0 )) || die "Run with sudo or as root."
    source /etc/os-release
    [[ $ID == almalinux && ${VERSION_ID%%.*} == 10 ]] || die "Requires AlmaLinux 10."
    [[ -r /sys/fs/selinux/enforce && $(cat /sys/fs/selinux/enforce) == 1 ]] || die "SELinux must be enforcing."
    [[ -d /run/systemd/system ]] || die "Requires a running systemd."
    [[ $DOMAIN_NAME == _ || $DOMAIN_NAME =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]] || die "Expected a hostname, IPv4 address or _."
    [[ $APP_DIR =~ ^/(opt|srv)/[a-zA-Z0-9_-]+(/[a-zA-Z0-9_-]+)*$ && $(realpath -m "$APP_DIR") == "$APP_DIR" ]] || die "Use a dedicated canonical /opt or /srv subdirectory."
    [[ $BACKEND_PORT =~ ^[1-9][0-9]{3,4}$ ]] && (( BACKEND_PORT >= 1024 && BACKEND_PORT <= 65535 )) || die "Bad backend port."
    [[ $SPRING_PROFILE =~ ^[a-zA-Z0-9][a-zA-Z0-9_-]*$ && $SKIP_BUILD =~ ^[01]$ ]] || die "Bad profile or SKIP_BUILD (0/1)."
    [[ $FRONT_SRC_DIR == /* && $BACK_SRC_DIR == /* ]] || die "Provide absolute source paths."
    exec 9>/run/ticketing-deploy.lock
    flock -n 9 || die "Another deployment is active."
    for file in "$JAR" "$UNIT" "$SITE" "$MAIN" "$ENV_FILE" "$APP_DIR/backend" "$WEB" "$WEB/releases"; do
        [[ ! -L $file ]] || die "Refusing unexpected symlink: $file"
    done
    [[ ! -e $WEB/current || -L $WEB/current ]] || die "Expected a managed current symlink."
}

configure_env() {
    getent group ticketing >/dev/null || groupadd --system ticketing
    id ticketing >/dev/null 2>&1 || useradd --system -g ticketing -d /var/lib/ticketing -M -s /sbin/nologin ticketing
    [[ $(id -u ticketing) != 0 && $(id -gn ticketing) == ticketing && $(getent passwd ticketing) == *:/sbin/nologin ]] || die "Unexpected existing ticketing account."
    install -d -m 0750 -o root -g ticketing /etc/ticketing
    if [[ ! -e $ENV_FILE ]]; then
        install -o root -g ticketing -m 0600 "$KIT/backend.env.example" "$ENV_FILE"
        log INFO "Created $ENV_FILE. Set DB, JWT and public origin, then rerun."
        exit 78
    fi
    [[ -f $ENV_FILE ]] || die "Expected a regular backend.env."
    chown root:ticketing "$ENV_FILE"
    chmod 0600 "$ENV_FILE"
    python3 - "$ENV_FILE" <<'PY'
import base64, pathlib, re, sys
values = {}
for line in pathlib.Path(sys.argv[1]).read_text().splitlines():
    line = line.strip()
    if not line or line.startswith(('#', ';')):
        continue
    key, sep, value = line.partition('=')
    if not sep or not re.fullmatch(r'[A-Z][A-Z0-9_]*', key) or key in values:
        sys.exit("Invalid or duplicate backend.env assignment")
    value = value.strip()
    if value[:1] in ("'", '"') and value.endswith(value[0]):
        value = value[1:-1]
    if 'CHANGE_ME' in value:
        sys.exit("Replace placeholders in backend.env")
    values[key] = value
for key in ('SPRING_DATASOURCE_USERNAME', 'SPRING_DATASOURCE_PASSWORD', 'TICKETING_JWT_SECRET'):
    if not values.get(key, '').strip():
        sys.exit('Missing ' + key)
if not values.get('SPRING_DATASOURCE_URL', '').startswith('jdbc:postgresql://'):
    sys.exit('Expected a PostgreSQL JDBC URL')
try:
    if len(base64.b64decode(values['TICKETING_JWT_SECRET'], validate=True)) < 32:
        raise ValueError
except ValueError:
    sys.exit('JWT key must be standard Base64 with at least 32 decoded bytes')
origins = values.get('TICKETING_CORS_ALLOWED_ORIGINS', values.get('TICKETING_FRONTEND_ORIGIN', ''))
if not all(re.fullmatch(r'https?://[\w.-]+(:\d+)?', origin.strip()) for origin in origins.split(',')):
    sys.exit('Specify explicit http(s) origins, no path or trailing slash')
for key, expected in dict(TICKETING_SEED_ENABLED='false', SERVER_FORWARD_HEADERS_STRATEGY='framework',
        CONTRACT_SCAN_DIR='/var/lib/ticketing/contract-scans', SPRING_SERVLET_MULTIPART_MAX_FILE_SIZE='10MB',
        SPRING_SERVLET_MULTIPART_MAX_REQUEST_SIZE='51MB').items():
    if values.get(key) != expected:
        sys.exit('Expected ' + key + '=' + expected)
PY
}

packages() {
    local deps=(nginx firewalld policycoreutils-python-utils rsync unzip openssl iproute diffutils)
    command -v curl >/dev/null || deps+=(curl)
    if [[ $SKIP_BUILD == 0 ]]; then deps+=(nodejs nodejs-npm); fi
    dnf -y install "${deps[@]}"
    if [[ -z $JAVA17_HOME ]]; then
        if rpm -q java-17-openjdk-devel >/dev/null || dnf -q list --available java-17-openjdk-devel >/dev/null 2>&1; then
            dnf -y install java-17-openjdk-devel
            JAVA17_HOME=/usr/lib/jvm/java-17-openjdk
        else
            dnf -y --repofrompath=corretto17,https://yum.corretto.aws \
                --setopt=corretto17.gpgcheck=1 --setopt=corretto17.gpgkey=https://yum.corretto.aws/corretto.key \
                install java-17-amazon-corretto-devel
            JAVA17_HOME=/usr/lib/jvm/java-17-amazon-corretto
            if [[ ! -x $JAVA17_HOME/bin/javac ]]; then
                JAVA17_HOME=$(rpm -ql java-17-amazon-corretto-devel | sed -n 's|/bin/javac$||p')
            fi
        fi
    fi
    [[ $JAVA17_HOME =~ ^/[a-zA-Z0-9_./+-]+$ && -x $JAVA17_HOME/bin/java ]] || die "Set JAVA17_HOME to a trusted JDK 17."
    [[ $("$JAVA17_HOME/bin/javac" -version) == 'javac 17.'* ]] || die "JDK 17 required."
}

build() {
    local job=$WORK/build
    if [[ $SKIP_BUILD == 1 ]]; then
        DIST=$FRONT_SRC_DIR/dist
        INPUT=$BACK_SRC_DIR/target/$ARTIFACT
        return
    fi
    log INFO "Building trusted sources as ticketing-build"
    node -e 'const v=Number(process.versions.node.split(".")[0]); if(v!==18 && v<20)process.exit(1)'
    id ticketing-build >/dev/null 2>&1 || useradd --system -U -M -s /sbin/nologin ticketing-build
    [[ $(id -u ticketing-build) != 0 && $(id -gn ticketing-build) == ticketing-build ]] || die "Unexpected builder account."
    install -d -m 0700 "$job" "$job/front" "$job/back"
    (cd "$FRONT_SRC_DIR" && rsync -rt src package.json package-lock.json index.html tsconfig.json vite.config.ts "$job/front/")
    (cd "$BACK_SRC_DIR" && rsync -rt src .mvn pom.xml mvnw "$job/back/")
    sed -i 's/\r$//' "$job/back/mvnw" "$job/back/.mvn/wrapper/maven-wrapper.properties"
    chown -R ticketing-build:ticketing-build "$job"
    runuser -u ticketing-build -- env -i HOME="$job" PATH="$JAVA17_HOME/bin:$PATH" \
        JAVA_HOME="$JAVA17_HOME" LANG=C.UTF-8 VITE_API_BASE_URL=/api bash -eu -c '
            cd "$HOME/front"
            npm ci --include=dev
            npm run build
            cd "$HOME/back"
            sh ./mvnw -B -DskipTests clean package
        ' 9>&-
    DIST=$job/front/dist
    INPUT=$job/back/target/$ARTIFACT
}

check_artifacts() {
    python3 - "$1" "$2" <<'PY'
import pathlib, re, sys, zipfile
root, jar = map(pathlib.Path, sys.argv[1:])
if not root.is_dir() or not jar.is_file():
    sys.exit('Expected dist/ and target/ticketing-springboot-app-0.0.1-SNAPSHOT.jar')
if any(p.is_symlink() or not (p.is_file() or p.is_dir()) for p in root.rglob('*')):
    sys.exit('Unexpected link or special file in dist/')
html = (root / 'index.html').read_text()
entry = re.search(r'src="(/assets/[\w.-]+\.js)"', html)
if not entry or 'id="root"' not in html:
    sys.exit('Expected the built ticketing index.html')
bundle = (root / entry[1][1:]).read_text()
if not re.search(r'''apiBaseUrl\s*:\s*["']/api["']''', bundle) or any(
        re.search(rb'https?://(?:localhost|127\.0\.0\.1)(?::\d+)?/api', p.read_bytes()) for p in root.rglob('*.js')):
    sys.exit('Rebuild the frontend with VITE_API_BASE_URL=/api')
with zipfile.ZipFile(jar) as archive:
    manifest = archive.read('META-INF/MANIFEST.MF').replace(b'\r\n ', b'')
    if b'Start-Class: org.mapnaom.ticketingspringbootapp.TicketingSpringbootAppApplication' not in manifest:
        sys.exit('Wrong backend or missing Boot launcher')
    for migration in ('V3__comment_attachments.sql', 'V4__contract_scan.sql'):
        if 'BOOT-INF/classes/db/migration/' + migration not in archive.namelist():
            sys.exit('Stale backend: missing ' + migration)
    if archive.testzip():
        sys.exit('Corrupt backend JAR')
PY
}

render() {
    sed -e "s|@APP_DIR@|$APP_DIR|g" -e "s|@JAVA_HOME@|$JAVA17_HOME|g" \
        -e "s|@PROFILE@|$SPRING_PROFILE|g" -e "s|@DOMAIN@|$DOMAIN_NAME|g" \
        -e "s|@PORT@|$BACKEND_PORT|g" "$KIT/$1" > "$WORK/$1"
}

prepare_nginx() {
    python3 - "$MAIN" "$WORK/nginx.conf" <<'PY'
import pathlib, re, sys
source, destination = map(pathlib.Path, sys.argv[1:])
text = source.read_text()
active = re.sub(r'(?m)#.*$', '', text)
if not re.search(r'include\s+/etc/nginx/conf\.d/\*\.conf\s*;', active):
    sys.exit('Missing http include for /etc/nginx/conf.d/*.conf')
pattern = re.compile(r'(?ms)^[ \t]*server\s*\{(?P<body>[^{}]*)\}')
def stock(match):
    body = re.sub(r'#.*', '', match['body'])
    directives = [' '.join(line.split()) for line in body.split(';') if line.strip()]
    allowed = {'listen 80', 'listen 80 default_server', 'listen [::]:80',
               'listen [::]:80 default_server', 'server_name _',
               'root /usr/share/nginx/html', 'include /etc/nginx/default.d/*.conf'}
    if ('server_name _' in directives and 'root /usr/share/nginx/html' in directives
            and any(d.startswith('listen 80') for d in directives) and set(directives) <= allowed):
        return '    # AlmaLinux default site replaced by conf.d/ticketing.conf'
    return match[0]
candidate = pattern.sub(stock, text)
if re.search(r'(?m)^\s*server\s*\{', re.sub(r'(?m)#.*$', '', candidate)):
    sys.exit('Custom inline nginx server: review and move it to conf.d before deploying')
destination.write_text(candidate)
PY
    if ! cmp -s "$MAIN" "$WORK/nginx.conf" && [[ ! -e $MAIN.before-ticketing ]]; then
        cp -p "$MAIN" "$MAIN.before-ticketing"
    fi
}

stage() {
    install -d -m 0755 -o root -g root "$APP_DIR" "$WEB" "$WEB/releases"
    install -d -m 0750 -o root -g ticketing "$APP_DIR/backend" /var/lib/ticketing
    install -d -m 0700 -o ticketing -g ticketing /var/lib/ticketing/contract-scans
    RELEASE=$(mktemp -d "$WEB/releases/release.XXXXXXXX")
    rsync -rt --delete --chmod=D755,F644 "$DIST/" "$RELEASE/"
    chmod 0755 "$RELEASE"
    install -m 0640 -o root -g ticketing "$INPUT" "$JAR.next"
    check_artifacts "$RELEASE" "$JAR.next"
    render ticketing-backend.service
    render ticketing.conf
    prepare_nginx
    local rule="$WEB(/.*)?"
    if semanage fcontext -l -C | awk -v rule="$rule" '$1==rule {found=1} END {exit !found}'; then
        semanage fcontext -m -t httpd_sys_content_t "$rule"
    else
        semanage fcontext -a -t httpd_sys_content_t "$rule"
    fi
    restorecon -Rv "$WEB"
    setsebool -P httpd_can_network_connect 1
}

firewall() {
    local service zone
    systemctl enable --now firewalld
    zone=${FIREWALL_ZONE:-$(firewall-cmd --get-default-zone)}
    for service in http https; do
        firewall-cmd --permanent --zone="$zone" --query-service="$service" >/dev/null ||
            firewall-cmd --permanent --zone="$zone" --add-service="$service"
        firewall-cmd --zone="$zone" --query-service="$service" >/dev/null ||
            firewall-cmd --zone="$zone" --add-service="$service"
    done
}

swap_link() {
    ln -s -- "$1" "$WEB/.next.$$"
    mv -Tf -- "$WEB/.next.$$" "$WEB/current"
    restorecon "$WEB/current"
}

snapshot() {
    local path
    systemctl is-active --quiet "$SERVICE" && api_was_active=1
    systemctl is-active --quiet nginx && web_was_active=1
    systemctl is-enabled --quiet "$SERVICE" 2>/dev/null && api_was_enabled=1
    systemctl is-enabled --quiet nginx && web_was_enabled=1
    if [[ -L $WEB/current ]]; then PREVIOUS=$(readlink "$WEB/current"); fi
    install -d -m 0700 "$WORK/old"
    for path in "$MAIN" "$SITE" "$UNIT"; do
        if [[ -f $path ]]; then cp -p "$path" "$WORK/old/${path##*/}"; fi
    done
    if [[ -f $JAR ]]; then
        if ! cmp -s "$JAR" "$JAR.next"; then
            cp -p "$JAR" "$JAR.bak.tmp"
            mv -fT "$JAR.bak.tmp" "$JAR.bak"
            touch "$WORK/old/changed-jar"
        fi
        touch "$WORK/old/had-jar"
    fi
    transaction=1
}

rollback() {
    local path
    log ERROR "Restoring previous files and service state; Flyway changes remain."
    systemctl stop "$SERVICE"
    if [[ -n $PREVIOUS ]]; then swap_link "$PREVIOUS"; else rm -f "$WEB/current"; fi
    if [[ -f $WORK/old/changed-jar ]]; then
        cp -p "$JAR.bak" "$JAR.restore" && mv -Tf "$JAR.restore" "$JAR"
    elif [[ ! -f $WORK/old/had-jar ]]; then
        rm -f "$JAR"
    fi
    (( api_was_enabled )) || systemctl disable "$SERVICE"
    (( web_was_enabled )) || systemctl disable nginx
    for path in "$MAIN" "$SITE" "$UNIT"; do
        if [[ -f $WORK/old/${path##*/} ]]; then
            cp -p "$WORK/old/${path##*/}" "$path" && restorecon "$path"
        else
            rm -f "$path"
        fi
    done
    systemctl daemon-reload
    if (( api_was_active )); then
        systemctl reset-failed "$SERVICE"
        systemctl start "$SERVICE"
    fi
    if (( web_was_active )); then nginx -t && systemctl reload-or-restart nginx
    else systemctl stop nginx
    fi
}

cleanup() {
    local code=$?
    trap - ERR EXIT
    set +e
    if (( code != 0 && code != 78 )); then
        if (( transaction )); then rollback; fi
        log ERROR "Inspect: journalctl -u $SERVICE -n 120 --no-pager"
        log ERROR "Inspect: nginx -t; tail -n 80 /var/log/nginx/error.log"
    fi
    if [[ -n $RELEASE && $RELEASE == "$WEB"/releases/release.???????? && $(readlink -f "$WEB/current") != "$RELEASE" ]]; then
        rm -rf -- "$RELEASE"
    fi
    if [[ $WORK == /var/tmp/ticketing.???????? ]]; then
        rm -f "$JAR.next" "$WEB/.next.$$"
        rm -rf -- "$WORK"
    fi
    exit "$code"
}

probe() {
    local address=$1 status
    status=$(curl --noproxy '*' -s --max-time 4 -H "Host: $HOST_HEADER" \
        -o "$WORK/check.json" -w '%{http_code}' "$address/api/auth/me") || return 1
    [[ $status == 401 ]] || return 1
    python3 - "$WORK/check.json" <<'PY'
import json, sys
try:
    error = json.load(open(sys.argv[1]))
    sys.exit(0 if error.get("status") == 401 and error.get("path") == "/auth/me" else 1)
except (ValueError, AttributeError):
    sys.exit(1)
PY
}

ready() {
    local deadline=$((SECONDS + 150))
    while (( SECONDS < deadline )); do
        if systemctl is-active --quiet "$SERVICE" && probe "http://127.0.0.1:$BACKEND_PORT"; then
            ss -H -ltn "sport = :$BACKEND_PORT" | awk -v wanted="127.0.0.1:$BACKEND_PORT" \
                '$4!=wanted {bad=1} END {exit (bad || !NR)}'
            return 0
        fi
        sleep 2
    done
    die "Backend failed to return the expected anonymous 401 JSON within 150s."
}

smoke() {
    local status endpoint
    for endpoint in / /login; do
        status=$(curl --noproxy '*' -sS --max-time 6 -o "$WORK/page" -w '%{http_code}' \
            -H "Host: $HOST_HEADER" "http://127.0.0.1$endpoint")
        [[ $status == 200 ]] && cmp -s "$WORK/page" "$RELEASE/index.html" || die "SPA check failed: $endpoint ($status)"
    done
    probe http://127.0.0.1 || die "Nginx API check failed."
    systemctl is-active --quiet nginx
    systemctl is-active --quiet "$SERVICE"
}

activate() {
    snapshot
    if ! cmp -s "$WORK/nginx.conf" "$MAIN"; then install -m 0644 "$WORK/nginx.conf" "$MAIN"; fi
    install -m 0644 "$WORK/ticketing.conf" "$SITE"
    install -m 0644 "$WORK/ticketing-backend.service" "$UNIT"
    restorecon "$MAIN" "$SITE" "$UNIT" "$ENV_FILE"
    nginx -t
    systemctl daemon-reload
    mv -Tf "$JAR.next" "$JAR"
    restorecon "$JAR"
    systemctl enable "$SERVICE" nginx
    systemctl restart "$SERVICE"
    ready
    if [[ -d $WEB/current ]] && diff -qr "$WEB/current" "$RELEASE" >/dev/null; then
        rmdir_unused=$RELEASE
        RELEASE=$(readlink -f "$WEB/current")
        rm -rf -- "$rmdir_unused"
    else
        swap_link "$RELEASE"
    fi
    systemctl reload-or-restart nginx
    sleep 1
    smoke
    firewall
    transaction=0
    log INFO "Deployment verified: $RELEASE; backend 127.0.0.1:$BACKEND_PORT"
}

main() {
    preflight
    trap cleanup EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM
    HOST_HEADER=$DOMAIN_NAME
    if [[ $HOST_HEADER == _ ]]; then HOST_HEADER=127.0.0.1; fi
    command -v python3 >/dev/null || dnf -y install python3
    configure_env
    packages
    WORK=$(mktemp -d /var/tmp/ticketing.XXXXXXXX)
    chmod 0711 "$WORK"
    build
    stage
    activate
}

if [[ ${BASH_SOURCE[0]} == "$0" ]]; then main "$@"; fi
