/** Genera un código de barras numérico tipo EAN-13 (prefijo 750 + 9 dígitos aleatorios + dígito verificador). */
export function generarCodigoBarras(): string {
  const cuerpo = `750${Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join("")}`;
  let suma = 0;
  for (let i = 0; i < cuerpo.length; i++) {
    suma += Number(cuerpo[i]) * (i % 2 === 0 ? 1 : 3);
  }
  const digitoVerificador = (10 - (suma % 10)) % 10;
  return `${cuerpo}${digitoVerificador}`;
}
