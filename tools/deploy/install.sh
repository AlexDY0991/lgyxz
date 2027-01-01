#!/usr/bin/env bash
# 第十三声 · 一键部署（Ubuntu 22.04/24.04）
#
# 用法（在服务器上以 root 运行，可重复运行，重复运行即更新）：
#   curl -fsSL https://raw.githubusercontent.com/AlexDY0991/lgyxz/claude/serene-tesla-x4h1pn/tools/deploy/install.sh | bash
# 有域名时（域名已解析到本机 IP，且 80 端口未被其他应用占用），自动申请 HTTPS：
#   curl -fsSL .../install.sh | DOMAIN=game.example.com bash
#
# 布局：
#   /opt/longge             游戏代码（git 仓库）
#   /opt/longge-node        游戏专用的 Node 22，不替换系统里已有的 Node
#   /var/lib/longge         存档数据库 campaign.sqlite
#   /var/lib/longge/backups 每日备份，保留 14 天
#   systemd 服务 longge      游戏进程
#   网页入口：80 端口空闲时装 Caddy，对外 80/443；
#            80 已被其他应用占用时不碰它，游戏直接开在 8080 端口。
#
# 与同机其他应用共存：不升级系统 Node 和已有软件，不改已有的 nginx/Caddy
# 配置，不占用已被使用的端口。
set -euo pipefail

REPO="${REPO:-https://github.com/AlexDY0991/lgyxz.git}"
BRANCH="${BRANCH:-claude/serene-tesla-x4h1pn}"
DOMAIN="${DOMAIN:-}"
OPEN_PORT="${OPEN_PORT:-8080}"
APP=/opt/longge
NODEDIR=/opt/longge-node
DATA=/var/lib/longge
PORT=43971
MARK='# managed by longge install.sh'

say(){ printf '\n\033[1;33m==> %s\033[0m\n' "$*"; }
[ "$(id -u)" -eq 0 ] || { echo "请用 root 运行（先执行 sudo -i）"; exit 1; }
export DEBIAN_FRONTEND=noninteractive

# 可选的单次维护参数。不写入服务配置或后续更新命令。
level_user=${LONGGE_LEVEL_ACCOUNT:-}
level_name=${LONGGE_LEVEL_HERO:-}
level_target=${LONGGE_LEVEL:-}
up_target=${LONGGE_UP:-}
unset LONGGE_LEVEL_ACCOUNT LONGGE_LEVEL_HERO LONGGE_LEVEL LONGGE_UP
if [ -n "$level_user$level_name$level_target$up_target" ]; then
  [ -n "$level_user" ] && [ -n "$level_name" ] && [ -n "$level_target$up_target" ] && [ -s "$DATA/campaign.sqlite" ] ||
    { echo "角色升级或强化需要现有数据库、账号、角色名与目标等级。"; exit 1; }
fi

say "1/7 系统工具（只装缺少的，不升级已有软件）"
apt-get update -qq
apt-get install -y -qq --no-upgrade git curl ca-certificates gnupg sqlite3 xz-utils iproute2 \
  debian-keyring debian-archive-keyring apt-transport-https >/dev/null

# 2 GiB 内存的机器装依赖时容易吃紧，没有交换空间就补 2 GiB。
if ! swapon --show | grep -q .; then
  echo "添加 2G 交换空间"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

say "2/7 游戏专用 Node.js 22（装在 $NODEDIR，不影响系统 Node）"
case "$(uname -m)" in
  x86_64) ARCH=x64 ;;
  aarch64|arm64) ARCH=arm64 ;;
  *) echo "不支持的架构 $(uname -m)"; exit 1 ;;
esac
want=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | awk '{print $2}' | grep "linux-$ARCH.tar.xz$" | head -1)
have=$(cat "$NODEDIR/.release" 2>/dev/null || true)
if [ -n "$want" ] && [ "$want" != "$have" ]; then
  tmp=$(mktemp -d)
  curl -fsSL "https://nodejs.org/dist/latest-v22.x/$want" -o "$tmp/node.tar.xz"
  rm -rf "$NODEDIR" && mkdir -p "$NODEDIR"
  tar -xJf "$tmp/node.tar.xz" -C "$NODEDIR" --strip-components=1
  echo "$want" > "$NODEDIR/.release"
  rm -rf "$tmp"
fi
export PATH="$NODEDIR/bin:$PATH"
node -v

say "3/7 网页入口"
busy(){ ss -ltnH "sport = :$1" | grep -q .; }
holder(){ ss -ltnpH "sport = :$1" | grep -o 'users:(("[^"]*' | head -1 | cut -d'"' -f2; }
caddy_ours(){
  # Ours, the stock file, or the one the first version of this script wrote.
  [ ! -f /etc/caddy/Caddyfile ] || grep -q "$MARK" /etc/caddy/Caddyfile ||
    grep -q '/usr/share/caddy' /etc/caddy/Caddyfile ||
    { [ "$(grep -c . /etc/caddy/Caddyfile)" -le 4 ] && grep -q "reverse_proxy 127.0.0.1:$PORT" /etc/caddy/Caddyfile; }
}
WEB=direct
if ! busy 80 || [ "$(holder 80)" = caddy ]; then
  if caddy_ours; then WEB=caddy
  else echo "检测到已有自定义的 Caddy 配置，不覆盖。"; fi
else
  echo "80 端口已被其他应用（$(holder 80)）使用，不动它。"
fi
if [ "$WEB" = caddy ]; then
  if ! command -v caddy >/dev/null; then
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq && apt-get install -y -qq caddy >/dev/null
  fi
  caddy version
  LISTEN_HOST=127.0.0.1; LISTEN_PORT=$PORT
else
  if busy "$OPEN_PORT" && ! systemctl is-active -q longge; then
    echo "$OPEN_PORT 端口也被占用（$(holder "$OPEN_PORT")），请在命令前加 OPEN_PORT=其他端口 重新运行。"; exit 1
  fi
  echo "游戏将直接开在 $OPEN_PORT 端口。"
  LISTEN_HOST=0.0.0.0; LISTEN_PORT=$OPEN_PORT
fi

say "4/7 拉取游戏代码（$BRANCH）"
id longge >/dev/null 2>&1 || useradd --system --home "$DATA" --shell /usr/sbin/nologin longge
mkdir -p "$DATA/backups" && chown -R longge:longge "$DATA"
if [ -d "$APP/.git" ]; then
  git -C "$APP" fetch -q origin "$BRANCH"
  git -C "$APP" checkout -q -B "$BRANCH" FETCH_HEAD
else
  git clone -q --depth 50 --branch "$BRANCH" "$REPO" "$APP"
fi
git -C "$APP" log --oneline -1

say "5/7 安装依赖并构建"
cd "$APP"
npm ci --omit=dev --no-audit --no-fund --loglevel=error
node build.mjs --fast

say "6/7 游戏服务"
cat > /etc/systemd/system/longge.service <<UNIT
[Unit]
Description=The Thirteenth Chime game server
After=network.target

[Service]
User=longge
WorkingDirectory=$APP
Environment=GAME_HOST=$LISTEN_HOST
Environment=GAME_PORT=$LISTEN_PORT
Environment=GAME_DB=$DATA/campaign.sqlite
ExecStart=$NODEDIR/bin/node $APP/server.mjs
Restart=always
RestartSec=3
KillSignal=SIGTERM
TimeoutStopSec=20
MemoryMax=700M
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$DATA
PrivateTmp=true

[Install]
WantedBy=multi-user.target
UNIT

if [ "$WEB" = caddy ]; then
  if [ -n "$DOMAIN" ]; then SITE="$DOMAIN"; else SITE=":80"; fi
  cat > /etc/caddy/Caddyfile <<CADDY
$MARK
$SITE {
	encode zstd gzip
	reverse_proxy 127.0.0.1:$PORT
}
CADDY
fi

# 每日 04:17 备份存档，保留 14 天。
cat > /etc/cron.d/longge-backup <<CRON
17 4 * * * longge sqlite3 $DATA/campaign.sqlite ".backup '$DATA/backups/campaign-\$(date +\%F).sqlite'" && find $DATA/backups -name 'campaign-*.sqlite' -mtime +14 -delete
CRON

# 以后更新只需运行 longge-update。
cat > /usr/local/bin/longge-update <<UPD
#!/usr/bin/env bash
set -euo pipefail
curl -fsSL https://raw.githubusercontent.com/AlexDY0991/lgyxz/$BRANCH/tools/deploy/install.sh | DOMAIN="$DOMAIN" BRANCH="$BRANCH" OPEN_PORT="$OPEN_PORT" bash
UPD
chmod +x /usr/local/bin/longge-update

# 查看和处理玩家举报：longge-reports（用法见 tools/deploy/reports.mjs）。
cat > /usr/local/bin/longge-reports <<REP
#!/usr/bin/env bash
exec runuser -u longge -- "$NODEDIR/bin/node" --no-warnings "$APP/tools/deploy/reports.mjs" "$DATA/campaign.sqlite" "\$@"
REP
chmod +x /usr/local/bin/longge-reports

# 送月卡：longge-card（用法见 tools/deploy/gift-card.mjs）。
cat > /usr/local/bin/longge-card <<GIFT
#!/usr/bin/env bash
exec runuser -u longge -- "$NODEDIR/bin/node" --no-warnings "$APP/tools/deploy/gift-card.mjs" "$DATA/campaign.sqlite" "\$@"
GIFT
chmod +x /usr/local/bin/longge-card

# 看网络状况：longge-net（用法见 tools/deploy/net.mjs）。
cat > /usr/local/bin/longge-net <<NETS
#!/usr/bin/env bash
journalctl -u longge --since "-2 days" --no-pager -o cat | grep '"net":' | "$NODEDIR/bin/node" --no-warnings "$APP/tools/deploy/net.mjs" "\$@"
NETS
chmod +x /usr/local/bin/longge-net

# 网络不稳的玩家：换用更耐掉包的发送方式（Linux 自带的 BBR）。对本机其他应用
# 同样有效。不想要就删掉 /etc/sysctl.d/90-longge.conf 再重启。
modprobe tcp_bbr 2>/dev/null || true
if grep -qw bbr /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null; then
  cat > /etc/sysctl.d/90-longge.conf <<NET
net.core.default_qdisc=fq
net.ipv4.tcp_congestion_control=bbr
net.ipv4.tcp_slow_start_after_idle=0
net.ipv4.tcp_notsent_lowat=16384
NET
  [ -d /etc/modules-load.d ] && echo tcp_bbr > /etc/modules-load.d/longge.conf
  sysctl -q -p /etc/sysctl.d/90-longge.conf || echo "网络设置没有生效，不影响游戏。"
fi

systemctl daemon-reload
systemctl enable -q longge
if [ -n "$level_target$up_target" ]; then
  # SIGTERM 让在线角色先存盘，避免旧存档覆盖新等级。失败也要恢复服务。
  systemctl stop longge
  trap 'systemctl start longge' EXIT
  [ -z "$level_target" ] || runuser -u longge -- "$NODEDIR/bin/node" "$APP/tools/deploy/raise-level.mjs" \
    "$DATA/campaign.sqlite" "$level_user" "$level_name" "$level_target"
  [ -z "$up_target" ] || runuser -u longge -- "$NODEDIR/bin/node" "$APP/tools/deploy/raise-up.mjs" \
    "$DATA/campaign.sqlite" "$level_user" "$level_name" "$up_target"
  systemctl start longge
  trap - EXIT
else
  systemctl restart longge
fi
if [ "$WEB" = caddy ]; then
  systemctl enable -q caddy
  systemctl reload caddy 2>/dev/null || systemctl restart caddy
fi

say "7/7 自检"
ok=0
for _ in $(seq 1 20); do
  if curl -fsS "http://127.0.0.1:$LISTEN_PORT/health" >/dev/null 2>&1; then ok=1; break; fi
  sleep 1
done
if [ "$ok" -ne 1 ]; then
  echo "游戏进程没有起来，最近日志："; journalctl -u longge -n 40 --no-pager; exit 1
fi
curl -fsS "http://127.0.0.1:$LISTEN_PORT/health"; echo
if [ "$WEB" = caddy ] && [ -z "$DOMAIN" ]; then
  curl -fsS -o /dev/null "http://127.0.0.1/health" && echo "Caddy 转发正常"
fi

IP=$(curl -fsS --max-time 3 http://100.100.100.200/latest/meta-data/eipv4 2>/dev/null || true)
[ -n "$IP" ] || IP="<你的公网IP>"
say "部署完成"
if [ "$WEB" = direct ]; then
  echo "  访问地址：http://$IP:$OPEN_PORT/    （阿里云安全组需放行 TCP $OPEN_PORT）"
elif [ -n "$DOMAIN" ]; then
  echo "  访问地址：https://$DOMAIN/"
else
  echo "  访问地址：http://$IP/"
fi
echo "  查看日志：journalctl -u longge -f"
echo "  更新游戏：longge-update"
echo "  处理举报：longge-reports"
echo "  送月卡：  longge-card 账号 天数"
echo "  看网络：  longge-net"
echo "  存档位置：$DATA/campaign.sqlite（每日自动备份到 $DATA/backups）"
