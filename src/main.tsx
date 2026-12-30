import './styles.css';
import { LOCALE, loadDict } from './lib/i18n';
document.documentElement.lang = LOCALE;
// O app só é avaliado depois do idioma: há textos traduzidos em constantes de módulo.
void loadDict().then(() => import('./boot'));
