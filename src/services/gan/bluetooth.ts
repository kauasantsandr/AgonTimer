import { tl } from '../../lib/i18n';
/** O Brave se apresenta como Chrome; só este objeto o denuncia. */
export const isBrave = () => typeof navigator !== 'undefined' && 'brave' in navigator;
/** Bluetooth desligado pelo próprio navegador. `needsFlag`: é o Brave, onde uma flag o liga (`brave-web-bluetooth-api`, em browser/about_flags.cc do brave-core). */
export class BluetoothOffError extends Error { constructor(message: string, readonly needsFlag: boolean) { super(message); this.name = 'BluetoothOffError'; } }
/** Troca o "Web Bluetooth API globally disabled" do Chromium por uma explicação. Os demais erros passam como vieram. */
export function bluetoothError(e: unknown, brave = isBrave()): Error {
  const msg = e instanceof Error ? e.message : String(e);
  if (/globally disabled/i.test(msg)) return new BluetoothOffError(brave ? tl`O Brave vem com o Bluetooth dos sites desligado. Ative-o uma vez para conectar.` : tl`O Bluetooth dos sites está desligado neste navegador. Use o Chrome ou o Edge.`, brave);
  return e instanceof Error ? e : new Error(msg);
}
/** Qual flag falta para conectar: a do MAC do cubo, a do Bluetooth no Brave, ou nenhuma. */
export type NeedsFlag = 'mac' | 'bluetooth' | false;
