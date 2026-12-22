"""Install a per-user Linux desktop entry for the portable editor."""
import argparse
import os
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parent
MARKER = "X-FormaStudio-Launcher=true"


def command(uri, browser):
    # The desktop entry specification treats percent signs as field codes.
    uri = uri.replace("%", "%%")
    if browser != "default":
        for name in ("brave", "brave-browser", "chromium", "google-chrome"):
            if shutil.which(name):
                return f'{name} "--app={uri}"'
    if not shutil.which("xdg-open"):
        raise SystemExit("xdg-open bulunamadı. FormaStudio.html dosyasını tarayıcıda aç.")
    return f'xdg-open "{uri}"'


def main():
    parser = argparse.ArgumentParser(description="FormaStudio Linux menü kısayolu")
    parser.add_argument("--kaldir", action="store_true", help="Yalnızca kısayolu kaldır")
    parser.add_argument("--tarayici", action="store_true", help="Varsayılan HTML uygulamasını kullan")
    args = parser.parse_args()
    base = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share")
    if not base.is_absolute():
        raise SystemExit("XDG_DATA_HOME mutlak bir yol olmalı.")
    dest = base / "applications/formastudio.desktop"
    if dest.is_symlink() or (dest.exists() and MARKER not in dest.read_text().splitlines()):
        raise SystemExit(f"Var olan başka bir kısayol korunuyor. {dest}")
    if args.kaldir:
        if dest.exists():
            dest.unlink()
        print("FormaStudio kısayolu kaldırıldı. Projeler ve editör korundu.")
        return
    page = ROOT / "FormaStudio.html"
    icon = ROOT / "formastudio.svg"
    if not page.is_file() or not icon.is_file():
        raise SystemExit("FormaStudio.html ve formastudio.svg aynı klasörde olmalı.")
    if any(c in str(ROOT) for c in "\n\r"):
        raise SystemExit("Klasör adında satır sonu bulunamaz.")
    launch = command(page.as_uri(), "default" if args.tarayici else "app")
    icon_path = str(icon).replace(chr(92), chr(92)*2)
    entry = f"""[Desktop Entry]
Type=Application
Name=FormaStudio
Comment=Çevrimdışı web sitesi editörü
Exec={launch}
Icon={icon_path}
Terminal=false
Categories=Development;WebDevelopment;
Keywords=Site;Tasarım;Web;
{MARKER}
"""
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(entry, encoding="utf-8")
    print(f"Kısayol hazır. Uygulama menüsünde FormaStudio ara.\n{dest}")


if __name__ == "__main__":
    main()
