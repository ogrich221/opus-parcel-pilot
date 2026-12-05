import { describe, expect, it, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LanguageProvider, SUPPORTED_LANGUAGES, useLanguage } from "@/lib/i18n";
import { LanguageSelector } from "@/components/LanguageSelector";

function Probe() {
  const { language, t } = useLanguage();
  return (
    <div>
      <LanguageSelector />
      <span data-testid="lang">{language}</span>
      <span data-testid="track-btn">{t("tracking.button")}</span>
    </div>
  );
}

describe("Live 15-language selector", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = "en";
  });

  it("provides exactly 15 non-African languages", () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(15);
    const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
    expect(new Set(codes).size).toBe(15);
    for (const africanCode of ["sw", "am", "ha", "yo", "zu", "af", "ar", "so", "ig", "xh"]) {
      expect(codes).not.toContain(africanCode);
    }
  });

  it("updates UI text, html lang, and localStorage live on selection", () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );

    const select = screen.getByRole("combobox", { name: /Select language/i });
    expect(select.querySelectorAll("option")).toHaveLength(15);
    expect(screen.getByTestId("track-btn")).toHaveTextContent("Track");

    fireEvent.change(select, { target: { value: "es" } });
    expect(screen.getByTestId("lang")).toHaveTextContent("es");
    expect(screen.getByTestId("track-btn")).toHaveTextContent("Rastrear");
    expect(document.documentElement.lang).toBe("es");
    expect(window.localStorage.getItem("opus_language")).toBe("es");

    fireEvent.change(select, { target: { value: "ja" } });
    expect(screen.getByTestId("lang")).toHaveTextContent("ja");
    expect(screen.getByTestId("track-btn")).toHaveTextContent("追跡");
    expect(document.documentElement.lang).toBe("ja");
  });
});
