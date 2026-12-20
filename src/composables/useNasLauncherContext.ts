import { useNasLauncherContext as useLauncherContext } from '@valeriogc/nas-base-app';
import { setLocale } from '@/i18n';
import { shell } from '@/services/nasShell';

/** Launcher context bound to the app bridge and message catalogue */
export function useNasLauncherContext() {
  return useLauncherContext({ shell, onLocaleChange: setLocale });
}
