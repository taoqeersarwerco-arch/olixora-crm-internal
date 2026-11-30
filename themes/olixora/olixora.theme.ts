// The olixora theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in olixora.settings.json and the generated olixora.settings.ts;
// change them with `astryx experimental theme editor set olixora ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {olixoraSettings} from './olixora.settings';

export const olixoraTheme = defineTheme({
  extends: olixoraSettings,
  name: 'olixora',
});
