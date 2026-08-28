// Sube el instalador de escritorio (.exe) y el APK a Vercel Blob para que
// se puedan descargar directo desde /descarga-app.
//
// Uso:
//   BLOB_READ_WRITE_TOKEN=... node scripts/upload-installers.mjs <ruta.exe> <ruta.apk>
//
// Requiere el token BLOB_READ_WRITE_TOKEN del store de Vercel Blob del
// proyecto (Vercel → proyecto → Storage → tu Blob store → .env.local tab).
//
// Sube siempre al mismo pathname (allowOverwrite) para que la URL pública
// no cambie entre recompilaciones — solo hay que correr este script de
// nuevo cada vez que se genere un nuevo instalador.

import { put } from "@vercel/blob";
import { readFile } from "node:fs/promises";

const [exePath, apkPath] = process.argv.slice(2);

if (!exePath || !apkPath) {
  console.error("Uso: node scripts/upload-installers.mjs <ruta.exe> <ruta.apk>");
  process.exit(1);
}

if (!process.env.BLOB_READ_WRITE_TOKEN) {
  console.error("Falta BLOB_READ_WRITE_TOKEN en el entorno.");
  process.exit(1);
}

async function subir(pathname, filePath, contentType) {
  const data = await readFile(filePath);
  const { url } = await put(pathname, data, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType,
  });
  console.log(`${pathname} -> ${url}`);
  return url;
}

const exeUrl = await subir("instaladores/AgroVence-Setup.exe", exePath, "application/octet-stream");
const apkUrl = await subir("instaladores/AgroVence.apk", apkPath, "application/vnd.android.package-archive");

console.log("\nAgrega/actualiza estas variables de entorno en Vercel (Project → Settings → Environment Variables):");
console.log(`DOWNLOAD_EXE_URL=${exeUrl}`);
console.log(`DOWNLOAD_APK_URL=${apkUrl}`);
