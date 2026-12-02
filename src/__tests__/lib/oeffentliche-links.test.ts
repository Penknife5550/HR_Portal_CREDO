/**
 * Katalog der Ganzseiten-Zustaende oeffentlicher Link-Seiten (U5a) und die
 * Abbildung der Schnittstellen-Antworten auf einen Grund.
 *
 * Die Faelle sind die echten Fehlertexte der heutigen Schnittstellen
 * (Inventur 02.12.2026) — sie bleiben unveraendert, die Seiten zeigen nur
 * nicht mehr ihren Wortlaut.
 */
import { LINK_GRUENDE, LINK_TEXTE, istFertigGrund, linkGrund } from "@/lib/oeffentliche-links";
import { kontaktAdresseOderLeer } from "@/lib/oeffentlicher-kontakt";

jest.mock("@/lib/db", () => ({ prisma: {} }));

describe("LINK_TEXTE", () => {
  it.each(LINK_GRUENDE)("%s hat Titel und Satz in Sie-Form, mit Umlauten", (grund) => {
    const { titel, satz } = LINK_TEXTE[grund];
    expect(titel.length).toBeGreaterThan(5);
    expect(satz.length).toBeGreaterThan(20);
    for (const t of [titel, satz]) {
      expect(t).not.toMatch(/\b(du|dich|dein)\b/i);
      expect(t).not.toMatch(/gueltig|zurueck|koennen|muessen|fuer|bestaet/i);
      expect(t).not.toMatch(/token/i);
    }
  });

  it("nur abgegeben und zurückgezogen sind Erfolgsmeldungen", () => {
    expect(LINK_GRUENDE.filter(istFertigGrund)).toEqual(["ZURUECKGEZOGEN", "BEREITS_ABGEGEBEN"]);
  });
});

describe("linkGrund", () => {
  it.each([
    [404, "Token nicht gefunden", "UNBEKANNT"],
    [404, "Ungültiger Link", "UNBEKANNT"],
    [404, "Ungueltiger Link", "UNBEKANNT"],
    [404, "Token ungültig", "UNBEKANNT"],
    [403, "Token abgelaufen", "ABGELAUFEN"],
    [410, "Link ist abgelaufen", "ABGELAUFEN"],
    [410, "Token ungültig oder abgelaufen", "ABGELAUFEN"],
    [404, "Token ungültig oder abgelaufen", "UNBEKANNT"],
    [410, "Der Link ist abgelaufen. Bitte fordern Sie einen neuen an.", "ABGELAUFEN"],
    [403, "Vorgang abgelaufen", "VORGANG_BEENDET"],
    [403, "Vorgang bereits abgeschlossen", "VORGANG_BEENDET"],
    [410, "Dieser Vorgang kann nicht mehr bearbeitet werden.", "VORGANG_BEENDET"],
    [410, "Dieser Vorgang wurde abgebrochen. Bitte keine weiteren Schritte unternehmen.", "VORGANG_BEENDET"],
    [410, "Dieser Link ist nicht mehr gültig (Verfahren bereits abgeschlossen oder beendet).", "VORGANG_BEENDET"],
    [410, "Exit-Interview wurde bereits abgeschlossen", "BEREITS_ABGEGEBEN"],
    [410, "Diese Bewertung kann nicht mehr bearbeitet werden", "BEREITS_ABGEGEBEN"],
    [410, "Dieser Antrag wurde bereits eingereicht", "BEREITS_ABGEGEBEN"],
    [409, "Diese Einwilligung wurde bereits beantwortet.", "BEREITS_ABGEGEBEN"],
    [410, "Genehmigung wurde bereits abgegeben", "BEREITS_ABGEGEBEN"],
    [403, "Exit-Interview wurde noch nicht freigeschaltet", "NOCH_NICHT_FREI"],
    [410, "Dieser Link wurde durch einen neueren ersetzt.", "ERSETZT"],
    [429, "Zu viele Anfragen. Bitte warten Sie.", "ZU_VIELE"],
    [500, "Interner Serverfehler", "NETZ"],
    [0, null, "NETZ"],
    [400, "Ungueltiger Request-Body", "UNBEKANNT"],
  ] as const)("%i „%s“ → %s", (status, text, grund) => {
    expect(linkGrund(status, text)).toBe(grund);
  });
});

describe("kontaktAdresseOderLeer", () => {
  it("nimmt eine einzelne Adresse, sonst nichts", () => {
    expect(kontaktAdresseOderLeer(" personal@beispiel.de ")).toBe("personal@beispiel.de");
    expect(kontaktAdresseOderLeer("")).toBe("");
    expect(kontaktAdresseOderLeer(null)).toBe("");
    expect(kontaktAdresseOderLeer("a@b.de, c@d.de")).toBe("");
    expect(kontaktAdresseOderLeer("Personal <a@b.de>")).toBe("");
    expect(kontaktAdresseOderLeer("kein-at.de")).toBe("");
  });
});
