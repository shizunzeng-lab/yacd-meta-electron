#!/bin/bash
# yacd-panel — yacd QuickShell panel
#
# Normal toggle: IPC visible (instant, no reload)
# After killactive: IPC recreate (slower, WebView reloads)
# Process always alive (PanelWindow anchor)
#
# bind = $mainMod, Y, exec, yacd-panel

TITLE="yacd Panel"
QS=~/.local/bin/quickshell-patched
PGREP_PAT="quickshell-patched.*yacd-panel"
PROJECT_DIR="$HOME/Desktop/Work/yacd-catppuccin"

_ensure_nginx() {
    curl -s -o /dev/null http://127.0.0.1:19090/ 2>/dev/null && return 0
    docker compose -f "$PROJECT_DIR/docker-compose.yml" up -d 2>/dev/null
    sleep 1
}

_is_running() { pgrep -f "$PGREP_PAT" &>/dev/null; }

_start() {
    _ensure_nginx
    _is_running && return 0
    "$QS" -c yacd-panel -d -n &>/dev/null
    sleep 1
}

case "${1:-}" in
    start) _start ;;
    stop)  pkill -f "$PGREP_PAT" 2>/dev/null ;;
    *)
        _start
        "$QS" msg -c yacd-panel panel toggle
        ;;
esac
