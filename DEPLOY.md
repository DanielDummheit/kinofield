# Kinofield veröffentlichen

Kinofield braucht einen echten Server: Node.js, ffmpeg und eine Festplatte für die MP4-Dateien.
Statische Hoster (Freebuff Sites, Vercel, Netlify, GitHub Pages) funktionieren deshalb **nicht**.

Es gibt zwei Wege.

---

## Weg 1: Eigener Server / VPS mit Docker (empfohlen)

Geeignet: Hetzner, Netcup, IONOS, DigitalOcean, Contabo. Ab etwa 4–6 € im Monat.
Empfehlung: 2 GB RAM, 1 CPU, 20 GB Festplatte, Ubuntu 24.04.

### 1. Server vorbereiten

Auf dem Server als root oder mit `sudo`:

```bash
apt update && apt upgrade -y
apt install -y git curl
curl -fsSL https://get.docker.com | sh
```

### 2. Projekt holen und starten

```bash
git clone https://github.com/DanielDummheit/kinofield.git
cd kinofield
docker compose up -d --build
```

Der erste Start dauert etwa 3–4 Minuten:

- Das Image wird gebaut (Node, ffmpeg, Frontend).
- Beim ersten Start werden die 16 Beispiel-Clips erzeugt (etwa 2 Minuten).

Danach ist die Seite erreichbar unter:

```
http://DEINE-SERVER-IP:3004
```

Logs ansehen:

```bash
docker compose logs -f
```

### 3. Eigene Domain mit HTTPS (optional, aber empfohlen)

Caddy installieren:

```bash
apt install -y caddy
```

`/etc/caddy/Caddyfile` anpassen (Domain ersetzen):

```
kinofield.deine-domain.de {
    reverse_proxy 127.0.0.1:3004
}
```

Dann:

```bash
systemctl reload caddy
```

Caddy holt das HTTPS-Zertifikat automatisch. Die Firewall muss nur die Ports 80 und 443 offen haben.

### 4. Updates einspielen

```bash
git pull
docker compose up -d --build
```

### Wo liegen die Daten?

Im Docker-Volume `kinofield-data` auf dem Server:

- `media/` — erzeugte Videos und Bilder
- `uploads/` — hochgeladene Referenzbilder
- `showcase/` — Beispiel-Clips
- `generations.json` — Galerie-Liste

Das Volume bleibt bei Updates erhalten. Backup:

```bash
docker run --rm -v kinofield_kinofield-data:/data -v $(pwd):/backup alpine tar czf /backup/kinofield-data.tar.gz -C /data .
```

---

## Weg 2: Render, Railway oder Fly.io

Diese Plattformen bauen das `Dockerfile` automatisch.

### Render (Klick-Deploy)

Die Datei `render.yaml` ist im Repo. Sie legt Web-Service, Volume und `DATA_DIR` an.

1. https://dashboard.render.com/blueprints öffnen → **New Blueprint Instance** → Repo `DanielDummheit/kinofield` wählen.
2. Render liest `render.yaml` und fragt nach einem Namen. Bestätigen.
3. Nach dem ersten Deploy etwa 2 Minuten warten, bis die Beispiel-Clips erzeugt sind.

Hinweis: Render braucht für ein Volume einen bezahlten Plan (Starter). Ohne Volume gehen alle Videos bei jedem Neustart verloren.

### Railway

1. https://railway.com/new → **Deploy from GitHub repo** → `DanielDummheit/kinofield` wählen.
2. **+ Volume** anlegen und einhängen: Mount-Pfad `/var/lib/kinofield`.
3. Railway setzt `PORT` selbst. Kinofield liest `PORT` und lauscht auf `0.0.0.0`.
4. Unter Settings → Networking eine Domain erzeugen.

### Fly.io

Die Datei `fly.toml` ist im Repo. Auf dem eigenen Rechner:

```bash
fly auth login
fly launch --no-deploy
fly volumes create kinofield_data --region fra --size 5
fly deploy
```

Danach zeigt `fly status` die URL.

Nach dem ersten Deploy etwa 2 Minuten warten, bis die Beispiel-Clips erzeugt sind.

Hinweis: Nach dem Gratis-Kontingent kosten diese Plattformen meist mehr als ein kleiner VPS.

---

## Wichtig zu wissen

- **Kein Login:** Alle Besucher teilen sich eine Galerie und können Renderings sehen und löschen.
  Für eine öffentliche Seite mit vielen Nutzern sollte man Login oder Rate-Limits ergänzen.
- **Externe Dienste:** Die KI-Startbilder kommen von a0.dev (kostenlos, ohne Schlüssel).
  Ist der Dienst nicht erreichbar oder gedrosselt, malt die lokale Engine die Szene selbst.
  Dafür braucht der Server ausgehendes Internet (Port 443).
- **Ressourcen:** Ein 1080p-Clip mit 5 Sekunden braucht etwa 3 Sekunden CPU-Zeit.
  Die Warteschlange arbeitet nacheinander ab. Für viele gleichzeitige Nutzer: mehr CPUs oder mehrere Instanzen.
- **Schriften:** Die Fonts sind nicht im Repository (SIL Open Font License).
  Das Dockerfile lädt sie beim Build. Lokal: `npm run fonts`.

---

## Ohne Docker (z. B. direkt auf dem VPS)

```bash
# Node.js 24 und ffmpeg installieren
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs ffmpeg git

git clone https://github.com/DanielDummheit/kinofield.git
cd kinofield
npm ci
npm run fonts
npm run build
npm run seed          # einmalig: Beispiel-Clips erzeugen (ca. 2 Minuten)

# Starten (zum Test)
npm start
```

Für den Dauerbetrieb: systemd-Service mit `ExecStart=/usr/bin/node server/index.mjs`,
`WorkingDirectory=/opt/kinofield`, `Restart=always`. Danach Caddy oder nginx als Reverse Proxy davor.

Beispiel für `/etc/systemd/system/kinofield.service`:

```ini
[Unit]
Description=Kinofield studio
After=network.target

[Service]
WorkingDirectory=/opt/kinofield
ExecStart=/usr/bin/node server/index.mjs
Environment=PORT=3004
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable --now kinofield
```
