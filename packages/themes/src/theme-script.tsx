// Server-safe: render inside <head> before stylesheets.
import { themeScript, type ContrastPreference, type CookieNames, type ModePreference } from './config.js';

export function ThemeScript(props: { cookies?: Partial<CookieNames>; defaultMode?: ModePreference; defaultContrast?: ContrastPreference; nonce?: string }) {
  return <script nonce={props.nonce} dangerouslySetInnerHTML={{ __html: themeScript(props) }} />;
}
