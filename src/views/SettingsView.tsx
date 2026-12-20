import { useState } from 'react';
import { useApp } from '../store/AppStore';
/** Campo numérico: só grava valores válidos, sem brigar com a digitação. */
function Num({ value, min, max, step, onSave, label }: { value: number; min: number; max: number; step: number; label: string; onSave(v: number): void }) {
  const [t, setT] = useState(String(value));
  const done = () => { const v = Math.min(max, Math.max(min, Math.round(+t))); if (t.trim() && Number.isFinite(v)) { onSave(v); setT(String(v)); } else setT(String(value)); };
  return <input type="number" aria-label={label} min={min} max={max} step={step} value={t} onChange={(e) => setT(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') done(); }} />;
}
const KEYS = [['Espaço', 'Preparar, iniciar e inspecionar'], ['Qualquer tecla', 'Parar'], ['Esc', 'Cancelar a inspeção ou a preparação'], ['N / B', 'Próximo scramble / anterior'], ['P / D', '+2 / DNF no último solve'], ['Delete', 'Excluir o último solve']];
export function SettingsView() {
  const { set, patchSettings: p } = useApp();
  const check = (label: string, on: boolean, f: (v: boolean) => void, note?: string) => <label className="opt"><input type="checkbox" checked={on} onChange={(e) => f(e.target.checked)} /><span>{label}{note && <small>{note}</small>}</span></label>;
  return (<div className="narrow"><h2>Perfil e ajustes</h2><p className="sub">Salvos neste navegador.</p>
    <h3>Perfil</h3>
    <label className="opt col">Nome nas salas<input value={set.name} maxLength={40} onChange={(e) => p({ name: e.target.value })} /></label>
    <label className="opt col">Tema<select value={set.theme} onChange={(e) => p({ theme: e.target.value as 'dark' | 'light' })}><option value="dark">Escuro</option><option value="light">Claro</option></select></label>
    <h3>Timer</h3>
    <label className="opt col">Entrada de tempo<select value={set.entry ?? 'keys'} onChange={(e) => p({ entry: e.target.value as 'keys' | 'type' })}><option value="keys">Cronômetro (teclado ou toque)</option><option value="type">Digitar o tempo</option></select></label>
    {check('Inspeção antes do solve', set.insp, (insp) => p({ insp }), 'Passar do limite vale +2; mais de 2 segundos além dele, DNF.')}
    {set.insp && <div className="opt col">Duração da inspeção (segundos)<Num label="Duração da inspeção" value={set.inspS ?? 15} min={3} max={60} step={1} onSave={(inspS) => p({ inspS })} /></div>}
    <div className="opt col">Tempo segurando para iniciar (ms)<Num label="Tempo segurando para iniciar" value={set.hold} min={0} max={1500} step={50} onSave={(hold) => p({ hold })} /></div>
    {check('Esconder os painéis durante o solve', set.focus !== false, (focus) => p({ focus }))}
    <h3>Smart Cube</h3>
    {check('Salvar automaticamente o solve medido pelo cubo', !!set.cubeAuto, (cubeAuto) => p({ cubeAuto }), 'Sem isso, o app pergunta antes. Com o GAN Timer conectado, vale sempre o tempo dele.')}
    <h3>Online Battle</h3>
    <label className="opt col">Servidor<input value={set.serverUrl} onChange={(e) => p({ serverUrl: e.target.value })} /></label>
    <h3>Atalhos</h3><dl className="keys">{KEYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>);
}
