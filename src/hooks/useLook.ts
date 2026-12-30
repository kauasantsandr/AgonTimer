import { useEffect, useSyncExternalStore } from 'react';
import type { Settings } from '../types';
import { accentVars, modelOf } from '../lib/appearance';
import { FONTS, cleanLook, lookNum, lookVars } from '../lib/look';
import { bgImage } from '../lib/bgImage';
let applied: string[] = [];
/** Uma folha do Google Fonts por fonte escolhida; Rubik e JetBrains Mono já vêm no HTML. */
function loadFont(name: string | undefined) {
  if (!name || !FONTS.includes(name) || name === 'Rubik') return; const id = 'font-' + name.replace(/ /g, '-'); if (document.getElementById(id)) return;
  const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}:wght@400;500;600&display=swap`; document.head.append(l);
}
/** Aplica tema, destaque e personalização no documento. */
export function useLook(set: Settings, /** tamanho do scramble na sessão atual, em % */ scrSize = 100) {
  const img = useSyncExternalStore(bgImage.subscribe, bgImage.get);
  useEffect(() => { if (set.look?.image) void bgImage.load(); }, [set.look?.image]);
  useEffect(() => { const st = document.documentElement.style; if (scrSize === 100) st.removeProperty('--ss'); else st.setProperty('--ss', String(scrSize / 100)); }, [scrSize]);
  useEffect(() => {
    const el = document.documentElement, l = cleanLook(set.look), { ac, on } = accentVars(set.accent, set.theme);
    el.dataset.theme = set.theme; el.dataset.motion = l.motion ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'smooth'); el.dataset.cube = modelOf(set.cube); if (l.font) el.dataset.font = 'own'; else delete el.dataset.font; for (const [k, on] of [['sfont', l.statFont], ['wfont', l.widgetFont], ['border', l.bdW]] as const) if (on) el.dataset[k] = ''; else delete el.dataset[k]; if (set.contrast) el.dataset.contrast = 'more'; else delete el.dataset.contrast;
    const v: Record<string, string> = { ...(set.accent && set.accent !== 'azul' ? { '--ac': ac, '--on-ac': on } : {}), ...(set.pbColor ? { '--pb': set.pbColor } : {}), ...lookVars(l), ...(l.image && img ? { '--img': `url("${img}")` } : {}) };
    for (const k of applied) if (!(k in v)) el.style.removeProperty(k); for (const [k, x] of Object.entries(v)) el.style.setProperty(k, x); applied = Object.keys(v);
    if (l.image && img) el.dataset.image = 'on'; else delete el.dataset.image; const n = (k: 'opSide' | 'opHist' | 'opStage' | 'opTray' | 'opScr') => lookNum(l, k) > 0, areas = [n('opSide') && 'side', !n('opSide') && n('opHist') && 'hist', n('opStage') && 'stage', n('opTray') && 'tray', n('opScr') && 'scr'].filter(Boolean).join(' '); // só onde há painel: sem fundo, não há o que desfocar
    if (v['--glass'] && areas) el.dataset.glass = areas; else delete el.dataset.glass;
    for (const f of [l.font, l.timeFont, l.statFont, l.widgetFont]) loadFont(f);
  }, [set.cube, set.theme, set.accent, set.contrast, set.look, set.pbColor, img]);
}
