import { Globe } from "lucide-react";
import { SUPPORTED_LANGUAGES, useLanguage, type LanguageCode } from "@/lib/i18n";

export function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="lang-selector-wrap">
      <Globe size={14} className="lang-selector-icon" aria-hidden="true" />
      <select
        className="lang-selector"
        aria-label={t("lang.selectLabel")}
        value={language}
        onChange={(e) => setLanguage(e.target.value as LanguageCode)}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName} ({lang.code.toUpperCase()})
          </option>
        ))}
      </select>
    </div>
  );
}
