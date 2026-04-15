# Yacd Catppuccin Mocha - QuickShell Panel

A compact [Yacd-meta](https://github.com/MetaCubeX/Yacd-meta) dashboard restyled with [Catppuccin Mocha](https://catppuccin.com/) palette, designed to run as a floating panel widget inside [QuickShell](https://quickshell.outfoxxed.me/) on Hyprland.

> Forked from [MetaCubeX/Yacd-meta](https://github.com/MetaCubeX/Yacd-meta)

## Screenshots

| Proxy Groups | Node Selection | Connections |
|:---:|:---:|:---:|
| ![proxies](assets/screenshots/panel-proxies.png) | ![nodes](assets/screenshots/panel-nodes.png) | ![connections](assets/screenshots/panel-connections.png) |

## Features

- **Catppuccin Mocha** theme throughout
- **Compact 320x600 panel** optimized for desktop widget use
- **Two tabs** — proxy node selection / subscription provider updates
- **Connections overlay** — tap the traffic stats to slide in the connection list
- **Connection detail popup** — native QML window via WebChannel bridge
- **QuickShell IPC toggle** — instant show/hide, process stays alive
- **Docker + nginx** for production serving

## Architecture

```
~/.config/yacd/config.jsonc    <- mihomo API config (baseURL + secret)
        |
docker (nginx:alpine :19090)   <- serves production build
        |
QuickShell (FloatingWindow)    <- WebEngineView loads from nginx
    |-- IpcHandler             <- yacd-panel toggle/show/hide
    |-- PanelWindow (anchor)   <- keeps process alive after killactive
    +-- WebChannel bridge      <- connection detail -> native QML popup
```

## Quick Start

### Prerequisites

- [QuickShell](https://quickshell.outfoxxed.me/) v0.2.1+
- Docker & Docker Compose
- [mihomo](https://github.com/MetaCubeX/mihomo) with external-controller enabled
- Node.js & pnpm (for building from source)

> **Note**: QuickShell v0.2.1 has a bug where `argc=0` crashes QtWebEngine.
> A patched binary is needed at `~/.local/bin/quickshell-patched`
> (single byte fix at offset `0xac9aa`: `0x00` -> `0x01`).

### 1. Configure mihomo API

```bash
mkdir -p ~/.config/yacd
cat > ~/.config/yacd/config.jsonc << 'EOF'
{
  "baseURL": "http://127.0.0.1:9090",
  "secret": "your-secret-here",
  "panelWidth": 320
}
EOF
```

### 2. Build & Serve

```bash
pnpm install
pnpm build
docker compose up -d
```

### 3. Install

```bash
# QuickShell config should be at:
#   ~/.config/quickshell/yacd-panel/shell.qml

# Toggle script
install -m755 yacd-panel.sh ~/.local/bin/yacd-panel
```

### 4. Use

```bash
yacd-panel start    # Launch daemon
yacd-panel          # Toggle show/hide (instant IPC)
yacd-panel stop     # Kill
```

Hyprland keybind:

```conf
bind = $mainMod, Y, exec, yacd-panel
```

## Toggle Behavior

| Action | Result |
|--------|--------|
| `yacd-panel` | IPC toggle, instant |
| `yacd-panel start` | Ensure daemon running (autostart) |
| Super+Q on panel | Window destroyed, process survives |
| `yacd-panel` after Super+Q | Recreates window (~1-2s) |

## Credits

- [MetaCubeX/Yacd-meta](https://github.com/MetaCubeX/Yacd-meta) - Original dashboard
- [Catppuccin](https://catppuccin.com/) - Color palette
- [QuickShell](https://quickshell.outfoxxed.me/) - Wayland shell framework

## License

MIT
