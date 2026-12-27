#!/usr/bin/env python3
"""Descarga las dos herramientas que se usan para armar el APK (solo hace falta una vez).

  - apktool: convierte el proyecto android/ en un APK (incluye aapt2 para Windows, macOS y Linux).
  - uber-apk-signer: alinea y firma el APK (incluye zipalign y apksigner).

Cada archivo se compara con su huella SHA-256 conocida. Si no coincide, se borra y no se usa.
Las huellas salen de lo que publica cada proyecto en GitHub Releases:
  - apktool 2.12.1: la huella que GitHub muestra para apktool_2.12.1.jar.
  - uber-apk-signer 1.3.0: el archivo checksum-sha256.txt de su Release.
Para cambiar de versión, cambia la dirección y la huella a la vez.

Uso:  python tools/get_tools.py
"""
import hashlib
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BIN = os.path.join(ROOT, 'tools', 'bin')
TOOLS = {
    'apktool.jar': (
        'https://github.com/iBotPeaches/Apktool/releases/download/v2.12.1/apktool_2.12.1.jar',
        '66cf4524a4a45a7f56567d08b2c9b6ec237bcdd78cee69fd4a59c8a0243aeafa',
    ),
    'uber-apk-signer.jar': (
        'https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar',
        'e1299fd6fcf4da527dd53735b56127e8ea922a321128123b9c32d619bba1d835',
    ),
}


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for block in iter(lambda: f.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def main():
    os.makedirs(BIN, exist_ok=True)
    for name, (url, expected) in TOOLS.items():
        dest = os.path.join(BIN, name)
        if os.path.exists(dest):
            if sha256(dest) == expected:
                print(f'Ya está: {name}')
                continue
            print(f'{name} es de otra versión o está dañado: se descarga otra vez.')
            os.remove(dest)
        print(f'Descargando {name}…')
        tmp = dest + '.part'
        try:
            urllib.request.urlretrieve(url, tmp)
        except Exception as e:  # noqa: BLE001
            if os.path.exists(tmp):
                os.remove(tmp)
            print(f'No se pudo descargar {name}: {e}\nDescárgalo a mano desde {url} y guárdalo como {dest}')
            sys.exit(1)
        got = sha256(tmp)
        if got != expected:
            os.remove(tmp)
            print(f'{name}: la huella SHA-256 no coincide, así que no se usa.\n'
                  f'  esperada: {expected}\n  recibida: {got}\n'
                  'Vuelve a intentarlo más tarde. Si sigue igual, avisa en un issue.')
            sys.exit(1)
        os.replace(tmp, dest)
        print(f'  listo ({os.path.getsize(dest) // 1024} KB, huella SHA-256 correcta)')
    print('Herramientas listas en tools/bin/')


if __name__ == '__main__':
    main()
