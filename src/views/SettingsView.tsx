import { useApp } from '../store/AppStore';
export function SettingsView() {
  const { set, patchSettings: p } = useApp();
  return (<><h2>Perfil e configurações</h2><p className="sub">Salvos neste navegador.</p><div className="row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 14 }}>
    <label>Nome de usuário <input value={set.name} onChange={(e) => p({ name: e.target.value })} /></label>
    <label>Tema <select value={set.theme} onChange={(e) => p({ theme: e.target.value as 'dark' | 'light' })}><option value="dark">Escuro</option><option value="light">Claro</option></select></label>
    <label><input type="checkbox" checked={set.insp} onChange={(e) => p({ insp: e.target.checked })} /> Inspeção WCA de 15s</label>
    <label><input type="checkbox" checked={!!set.cubeAuto} onChange={(e) => p({ cubeAuto: e.target.checked })} /> Salvar automaticamente o solve detectado pelo Smart Cube (somente sem GAN Timer conectado)</label>
    <label>Tempo de preparação (ms) <input type="number" min={0} max={1500} step={50} value={set.hold} onChange={(e) => p({ hold: +e.target.value })} style={{ width: 90 }} /></label>
    <label>Servidor multiplayer <input value={set.serverUrl} onChange={(e) => p({ serverUrl: e.target.value })} style={{ width: 260 }} /></label></div></>);
}
