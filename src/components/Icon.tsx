/** Ícones do app: um traço só, 20×20, na cor do texto. */
const P = {
  timer: 'M10 6.5V11l2.5 1.5M8 2.5h4M10 4.5a6.75 6.75 0 1 0 0 13.5 6.75 6.75 0 0 0 0-13.5', stats: 'M3 16.5h14M5.5 13.5v-4M10 13.5v-9M14.5 13.5V7', train: 'M10 2.5 16.5 6v8L10 17.5 3.5 14V6zM3.5 6 10 9.5 16.5 6M10 9.5v8',
  battle: 'M7 9a2.75 2.75 0 1 0 0-5.5A2.75 2.75 0 0 0 7 9M2 16.5c.3-3 2.2-4.8 5-4.8s4.7 1.8 5 4.8M13 3.8a2.75 2.75 0 0 1 0 5M15 12c1.8.7 2.8 2.3 3 4.5', devices: 'm5.5 6.5 9 7L10 17V3l4.5 3.5-9 7', cloud: 'M6 15.5a3.5 3.5 0 0 1-.5-7 4.75 4.75 0 0 1 9.2 1A3.05 3.05 0 0 1 14.5 15.5z',
  settings: 'M3 6h7M14 6h3M3 14h3M10 14h7M12 4v4M8 12v4', left: 'M3.5 4h13v12h-13zM8 4v12', tray: 'M3.5 4h13v12h-13zM3.5 11h13', expand: 'M11.5 3.5h5v5M8.5 16.5h-5v-5M16.5 3.5l-5.5 5.5M3.5 16.5 9 11', close: 'm5 5 10 10M15 5 5 15', plus: 'M10 4v12M4 10h12',
  more: 'M4.2 10a.5.5 0 1 0 1 0 .5.5 0 0 0-1 0M9.5 10a.5.5 0 1 0 1 0 .5.5 0 0 0-1 0M14.8 10a.5.5 0 1 0 1 0 .5.5 0 0 0-1 0', hide: 'M4.5 7.5 10 13l5.5-5.5', prev: 'M12.5 4.5 7 10l5.5 5.5', next: 'M7.5 4.5 13 10l-5.5 5.5', copy: 'M7 7h9.5v9.5H7zM4 13H3.5V3.5H13V4', pin: 'M7 3h6l-.8 5.5 2.8 3H5l2.8-3zM10 11.5V17', trash: 'M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l.7 11h7.6l.7-11', grip: 'M7.5 5v.01M12.5 5v.01M7.5 10v.01M12.5 10v.01M7.5 15v.01M12.5 15v.01',
  clip: 'M7.5 4H5v13h10V4h-2.5M7.5 2.75h5v2.75h-5z', filter: 'M3 4.5h14l-5.5 6.5v5l-3-1.5V11z', share: 'M10 12.5v-9M6.5 6.5 10 3l3.5 3.5M4 11v5.5h12V11', edit: 'm4 16 .7-3L13 4.7l2.3 2.3L7 15.3z', list: 'M4 5.5h12M4 10h12M4 14.5h7', refresh: 'M16 10a6 6 0 1 1-1.8-4.3L16 7.5M16 3.5v4h-4',
} as const;
export type IconName = keyof typeof P;
export const Icon = ({ name, size = 18 }: { name: IconName; size?: number }) => <svg className="ico" viewBox="0 0 20 20" width={size} height={size} aria-hidden="true"><path d={P[name]} /></svg>;
