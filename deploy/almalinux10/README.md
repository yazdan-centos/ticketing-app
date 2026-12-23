# Ticketing deployment | AlmaLinux 10

See [DISCOVERY.md](DISCOVERY.md) for source evidence. Target a dedicated AlmaLinux 10 host with systemd, enforcing SELinux, sudo, SSH and a reachable PostgreSQL database. Use a maintenance window: the single JVM restarts. The script owns the default HTTP site, ticketing.conf, ticketing-backend.service and its release paths. Inspect other sites and firewall zones before deploying. Keep SSH allowed in your management zone. Only http/https are added; existing services and rules are preserved.

**Transport:** This kit serves HTTP on port 80. Opening 443 does not install a certificate or create a TLS listener. Keep the origin private, terminate HTTPS at your edge before sending real credentials, preserve the public Host and restrict origin access to the edge. Configure the HTTPS origin in backend.env. The template treats Nginx as the first trusted hop and replaces incoming forwarded headers; with TLS offload, set X-Forwarded-Proto to https and X-Forwarded-Port to 443 in the template on the private, HTTPS-only edge path. Do not blindly trust client headers.

## 1. Prepare Windows inputs

Run **one** of A or B after these common PowerShell commands. Change the SSH target. Use a trusted checkout; packages contain backend configuration, so keep staging private. These commands include working-tree changes and exclude .git, uploads, local .env files, caches and old outputs.

```powershell
$ErrorActionPreference = 'Stop'
$remote = 'deploy@tickets.example.org'
$front = 'C:\Users\Administrator\Downloads\ticketing-app-phase3\ticketing-app'
$back = 'E:\ticketing\ticketing-springboot-app'
$stage = Join-Path $env:TEMP ('ticketing-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path "$stage\frontend","$stage\backend" | Out-Null
Copy-Item "$front\deploy\almalinux10" "$stage\kit" -Recurse
function Check-Exit { if ($LASTEXITCODE -ne 0) { throw "Command failed: $LASTEXITCODE" } }
```

**A. Build on the server** (default). Requires access to npm, Maven Central and package repositories. The script runs npm and the Maven wrapper in a disposable directory as ticketing-build. The server must allow execution from /var/tmp.

```powershell
foreach ($item in 'src','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts') {
    Copy-Item "$front\$item" "$stage\frontend" -Recurse -Force
}
foreach ($item in 'src','.mvn','pom.xml','mvnw') {
    Copy-Item "$back\$item" "$stage\backend" -Recurse -Force
}
Set-Content "$stage\mode" '0' -Encoding ascii -NoNewline
```

**B. Build on Windows** with JDK 17 and Node 22 or 24/npm. Adjust JAVA_HOME if needed. Use a new stage; never copy the old dist or target. Both modes skip Maven tests during packaging because context tests require a disposable PostgreSQL database. Run the application test suite separately against a test database before release.

```powershell
$env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot'
$env:VITE_API_BASE_URL = '/api'
foreach ($item in 'src','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts') {
    Copy-Item "$front\$item" "$stage\frontend" -Recurse -Force
}
foreach ($item in 'src','.mvn','pom.xml','mvnw.cmd') {
    Copy-Item "$back\$item" "$stage\backend" -Recurse -Force
}
Push-Location "$stage\frontend"
try {
    npm.cmd ci --include=dev
    Check-Exit
    npm.cmd run build
    Check-Exit
} finally { Pop-Location }
Push-Location "$stage\backend"
try {
    .\mvnw.cmd -B -DskipTests clean package
    Check-Exit
} finally { Pop-Location }
Set-Content "$stage\mode" '1' -Encoding ascii -NoNewline
```

## 2. Transfer the selected inputs

Still in the same PowerShell session:

```powershell
$bundle = "$stage\release.tgz"
if ((Get-Content "$stage\mode" -Raw) -eq '1') {
    tar.exe -czf $bundle -C $stage kit mode frontend/dist backend/target/ticketing-springboot-app-0.0.1-SNAPSHOT.jar
} else {
    tar.exe -czf $bundle -C $stage kit mode frontend backend
}
Check-Exit
ssh $remote 'install -d -m 700 ~/ticketing-incoming'
Check-Exit
scp $bundle "${remote}:ticketing-incoming/release.tgz"
Check-Exit
ssh $remote
```

## 3. Prepare PostgreSQL and persistent storage

Before upgrading, back up PostgreSQL and /var/lib/ticketing/contract-scans together. The application runs Flyway at startup, then validates the schema. Use a dedicated schema owner with DDL rights. For a **new** database only, an administrator can run the following on an existing PostgreSQL host and enter the password interactively:

```bash
sudo -u postgres createuser --pwprompt --no-superuser --no-createdb --no-createrole ticketing
sudo -u postgres createdb --owner=ticketing ticketing
```

For an existing deployment restore its database, role grants, users and corresponding contract scans. A new database requires separate, approved account and role provisioning after migration. Do not enable the demo runner. For a remote DB, configure network access and a verified TLS JDBC URL with the correct CA.

## 4. Run on AlmaLinux 10

Extract into a fresh private directory for each release. Use the same shell for both invocations. Change the host to your actual public DNS name. Review the kit before running it as root. If you already have a trusted system JDK 17, add `JAVA17_HOME=/path/to/jdk17` to the sudo env arguments. Otherwise DNF selects java-17-openjdk-devel if available or the signed Amazon Corretto 17 development RPM via a command-scoped repository. The inspected AlmaLinux 10 AppStream cache offered 21 and 25, not 17.

```bash
cd ~/ticketing-incoming
release=$(mktemp -d "$PWD/release.XXXXXXXX")
tar -xzf release.tgz -C "$release"
cd "$release"
bash -n kit/deploy-almalinux10.sh
deploy_ticketing() {
    sudo env DOMAIN_NAME=tickets.example.org APP_DIR=/opt/ticketing \
        FRONT_SRC_DIR="$release/frontend" BACK_SRC_DIR="$release/backend" \
        SKIP_BUILD="$(cat "$release/mode")" SPRING_PROFILE=prod BACKEND_PORT=8089 \
        bash "$release/kit/deploy-almalinux10.sh"
}
deploy_ticketing
```

A new installation creates /etc/ticketing/backend.env and deliberately exits **78** before activation. Existing configuration is never replaced. On first install only:

```bash
openssl rand -base64 32
sudoedit /etc/ticketing/backend.env
```

Paste the generated value as TICKETING_JWT_SECRET. Set database URL, user, password and TICKETING_CORS_ALLOWED_ORIGINS (for example https://tickets.example.org, no trailing slash). Keep the key stable on upgrades. Use plain assignments or single-quoted literal values; never source this file. Retain the scan location, size limits, disabled seed and framework forwarded headers. Back up the file securely. If restoring existing scans, place them under /var/lib/ticketing/contract-scans with directory mode 0700, files 0600 and owner ticketing:ticketing before opening traffic.

```bash
deploy_ticketing
sudo systemctl is-active ticketing-backend nginx firewalld
sudo nginx -t
sudo ss -ltn 'sport = :8089'
sudo firewall-cmd --list-all
sudo getsebool httpd_can_network_connect
curl -i -H 'Host: tickets.example.org' http://127.0.0.1/api/auth/me
curl -I -H 'Host: tickets.example.org' http://127.0.0.1/login
```

Expect only 127.0.0.1:8089, a JSON **401** with path /auth/me, and **200** for /login. Verify login, role grants, uploads and downloads over the public HTTPS endpoint before admitting users. FIREWALL_ZONE defaults to the firewalld default zone; set it explicitly in sudo env if the serving interface uses another zone. DOMAIN_NAME defaults to _, FRONT_SRC_DIR to /srv/ticketing/frontend and BACK_SRC_DIR to /srv/ticketing/backend. APP_DIR must be a dedicated canonical subdirectory of /opt or /srv. Leave prior release directories for recovery and review disk usage periodically.

## 5. Upgrade and recover

Repeat sections 1–2 and 4 with a new archive. Configuration changes require another deployment or service restart. Stock inline Nginx is backed up to /etc/nginx/nginx.conf.before-ticketing; custom inline blocks are refused for manual review. Resolve competing default listeners and server names first. An identical bundle reuses the existing static release. A changed JAR preserves the previous one as /opt/ticketing/backend/app.jar.bak.

On activation failure the script attempts to restore the previous JAR, web symlink, unit, Nginx files and prior service state. It does not undo migrations, package installs, SELinux policy, firewall changes, data or secrets. For later rollback, redeploy the last known good archive after checking schema compatibility. If necessary, coordinate restoration of the database and scans from the same recovery point.

```bash
sudo journalctl -u ticketing-backend -n 120 --no-pager
sudo tail -n 80 /var/log/nginx/error.log
sudo nginx -t
sudo ls -lZ /opt/ticketing/frontend
sudo ausearch -m AVC -ts recent
```
