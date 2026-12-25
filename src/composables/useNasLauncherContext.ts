import { useNasLauncherContext as useLauncherContext } from '@valeriogc/nas-base-app';
import { setLocale } from '@/i18n';
import { shell } from '@/services/nasShell';

export function useNasLauncherContext() {
  return useLauncherContext({ shell, onLocaleChange: setLocale });
}
