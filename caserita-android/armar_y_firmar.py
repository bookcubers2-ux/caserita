"""Arma y firma la app de Android de Caserita (para Google Play).

Uso (desde cualquier carpeta):
    python caserita-android/armar_y_firmar.py

Necesita en esta computadora:
- Java 17 en C:/Users/LENOVO/tools/jdk17
- El kit de Android en C:/Users/LENOVO/tools/android-sdk (build-tools 36.1.0, platforms;android-36)
- La llave de subida en Documents/OYW/CASERITA-ANDROID-LLAVE (NO está en GitHub)

La contraseña de la llave se pasa a las herramientas por variables de entorno, nunca en la
línea de comandos: así no aparece en los registros si algo falla.

Antes de subir una versión nueva a Play, sube appVersionCode (y appVersionName) en
twa-manifest.json y app/build.gradle.

Salida, en esta carpeta:
- app-release-bundle.aab   -> lo que se sube a Google Play
- app-release-signed.apk   -> para instalar a mano en un Android de prueba
"""
import os
import re
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
JDK = Path(r'C:\Users\LENOVO\tools\jdk17')
SDK = Path(r'C:\Users\LENOVO\tools\android-sdk')
BUILD_TOOLS = SDK / 'build-tools' / '36.1.0'
LLAVE_DIR = Path(r'C:\Users\LENOVO\Documents\OYW\CASERITA-ANDROID-LLAVE')
LLAVE = LLAVE_DIR / 'caserita-subida.jks'
ALIAS = 'caserita'


def clave() -> str:
    texto = (LLAVE_DIR / 'CLAVE.txt').read_text(encoding='utf-8')
    m = re.search(r'Contraseña[^:]*:\s*(\S+)', texto)
    if not m:
        sys.exit('No encontré la contraseña en CLAVE.txt')
    return m.group(1)


def entorno() -> dict:
    env = dict(os.environ)
    env['JAVA_HOME'] = str(JDK)
    env['ANDROID_HOME'] = str(SDK)
    env['PATH'] = str(JDK / 'bin') + os.pathsep + env.get('PATH', '')
    env['CLAVE_LLAVE'] = clave()
    return env


def correr(args, env, cwd=AQUI):
    # Se muestra solo el nombre del programa: los argumentos no llevan la contraseña, pero así es más corto.
    print('>', Path(args[0]).name, *args[1:2])
    r = subprocess.run([str(a) for a in args], cwd=cwd, env=env)
    if r.returncode != 0:
        sys.exit(f'Falló {Path(args[0]).name} (código {r.returncode})')


def main():
    env = entorno()
    gradlew = AQUI / 'gradlew.bat'
    correr([gradlew, 'bundleRelease', 'assembleRelease', '--stacktrace'], env)

    apk_sin_firma = AQUI / 'app' / 'build' / 'outputs' / 'apk' / 'release' / 'app-release-unsigned.apk'
    apk_alineado = AQUI / 'app-release-unsigned-aligned.apk'
    apk_firmado = AQUI / 'app-release-signed.apk'
    aab_sin_firma = AQUI / 'app' / 'build' / 'outputs' / 'bundle' / 'release' / 'app-release.aab'
    aab_firmado = AQUI / 'app-release-bundle.aab'
    for f in (apk_alineado, apk_firmado, aab_firmado, AQUI / 'app-release-signed.apk.idsig'):
        f.unlink(missing_ok=True)

    correr([BUILD_TOOLS / 'zipalign.exe', '-p', '-f', '4', apk_sin_firma, apk_alineado], env)
    correr([BUILD_TOOLS / 'apksigner.bat', 'sign', '--ks', LLAVE, '--ks-key-alias', ALIAS,
            '--ks-pass', 'env:CLAVE_LLAVE', '--key-pass', 'env:CLAVE_LLAVE',
            '--out', apk_firmado, apk_alineado], env)
    correr([JDK / 'bin' / 'jarsigner.exe', '-sigalg', 'SHA256withRSA', '-digestalg', 'SHA-256',
            '-keystore', LLAVE, '-storepass:env', 'CLAVE_LLAVE', '-keypass:env', 'CLAVE_LLAVE',
            '-signedjar', aab_firmado, aab_sin_firma, ALIAS], env)
    apk_alineado.unlink(missing_ok=True)

    # Comprobaciones: las dos firmas tienen que ser de la llave de subida.
    correr([BUILD_TOOLS / 'apksigner.bat', 'verify', '--print-certs', apk_firmado], env)
    correr([JDK / 'bin' / 'jarsigner.exe', '-verify', aab_firmado], env)
    print('Listo:')
    print(' ', aab_firmado)
    print(' ', apk_firmado)


if __name__ == '__main__':
    main()
