/**
 * @jest-environment jsdom
 */

/**
 * Reiter „Fragebogen“ der neuen Onboarding-Detailseite (Feinplan Onboarding
 * 3.3, Tag 4): Abschnitte als Gruppen, Stand aus der Spur, Erklärung des
 * Arbeitnehmers, „Daten bearbeiten …“ nur mit Recht.
 *
 * Die RV-Fristen-Karte und der Bearbeiten-Dialog sind unverändert eingebunden
 * und haben eigene Tests — hier Attrappen.
 */
import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { ReiterFragebogen } from "@/app/(portal)/vorgaenge/onboarding/[id]/reiter-fragebogen";
import type { DetailData } from "@/app/(portal)/vorgaenge/onboarding/[id]/typen";
import { axeVerstoesse } from "../hilfen/axe";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("@/app/(portal)/vorgaenge/onboarding/[id]/rv-fristen-card", () => ({
  RvFristenCard: ({ canEdit }: { canEdit: boolean }) => (
    <div>
      <h3>Rentenversicherung</h3>
      <p data-rv-bearbeiten={String(canEdit)}>Attrappe RV</p>
    </div>
  ),
}));
jest.mock("@/app/(portal)/vorgaenge/onboarding/[id]/edit-personal-data-modal", () => ({
  EditPersonalDataModal: () => <div role="dialog" aria-label="Daten bearbeiten" />,
}));

function personalData(teil: Record<string, unknown> = {}) {
  return {
    firstName: "Anna",
    lastName: "Beispiel",
    isComplete: true,
    currentStep: 9,
    salutation: "Frau",
    title: null,
    birthName: null,
    birthDate: "1990-04-12",
    birthPlace: "Minden",
    birthCountry: "Deutschland",
    nationality: "deutsch",
    maritalStatus: "verheiratet",
    severelyDisabled: false,
    disabilityDegree: null,
    street: "Musterweg",
    houseNumber: "3",
    zipCode: "32423",
    city: "Minden",
    country: "Deutschland",
    phone: null,
    mobile: null,
    emailPrivate: null,
    iban: "DE00 0000 0000 0000 0000 00",
    bic: null,
    bankName: null,
    accountHolder: "Anna Beispiel",
    socialSecurityNumber: null,
    healthInsuranceName: null,
    healthInsuranceType: "gesetzlich",
    parentStatus: true,
    taxId: null,
    taxClass: "IV",
    taxAllowance: null,
    childAllowance: 1,
    religion: "ev",
    highestSchoolDegree: "abitur_fachabitur",
    highestProfessionalDegree: "master_diplom",
    hasOtherEmployment: false,
    otherEmployerName: null,
    otherWeeklyHours: null,
    employerType: "nein",
    hasMinijob: null,
    minijobRvBefreiung: null,
    bornAfter1971: true,
    masernschutzProvided: true,
    dsgvoAccepted: true,
    dsgvoAcceptedAt: "2027-01-02T23:30:00.000Z",
    erklaerungAccepted: true,
    erklaerungAcceptedAt: "2027-01-02T23:30:00.000Z",
    erklaerungOrt: "Minden",
    erklaerungVersion: "2026-09",
    erklaerungIp: "203.0.113.7",
    erklaerungPruefsumme: "ab12cd34",
    erklaerungUserAgent: null,
    children: [{ id: "k1", firstName: "Ben", lastName: "Beispiel", birthDate: "2020-06-01", taxAllowance: true }],
    ...teil,
  };
}

function vorgang(teil: Record<string, unknown> = {}): DetailData {
  return {
    id: "onb-1",
    status: "SUBMITTED",
    questionnaireType: "STANDARD",
    submittedAt: "2027-01-02T23:30:00.000Z",
    fragebogenFortschritt: { position: 9, total: 9, titel: "Abschluss", prozent: 100 },
    personalData: personalData(),
    ...teil,
  } as unknown as DetailData;
}

function zeigen(teil: Record<string, unknown> = {}, { darfBearbeiten = true, gesperrt = false } = {}) {
  return render(
    <ReiterFragebogen data={vorgang(teil)} darfBearbeiten={darfBearbeiten} gesperrt={gesperrt} onGespeichert={jest.fn()} />,
  );
}

const gruppe = (name: string) => screen.getByRole("region", { name });
function zeile(gruppenName: string, label: string): string {
  const el = within(gruppe(gruppenName)).getByText(label).parentElement as HTMLElement;
  return el.lastElementChild?.textContent ?? "";
}

it("ohne Angaben: Leerzustand, keine Gruppen", () => {
  zeigen({ personalData: null, submittedAt: null });
  expect(screen.getByText("Noch keine Angaben")).toBeInTheDocument();
  expect(screen.queryByRole("region")).toBeNull();
});

it("Stand aus der Spur, Datum in deutscher Zeit (23:30 UTC = nächster Tag)", () => {
  zeigen();
  expect(zeile("Fragebogen", "Stand")).toBe("Eingereicht am 03.01.2027");
});

it("offen: der Fortschritt, auch wenn `isComplete` gesetzt wäre (Altfall andersherum)", () => {
  zeigen({
    submittedAt: null,
    fragebogenFortschritt: { position: 4, total: 9, titel: "Sozialversicherung", prozent: 44 },
    personalData: personalData({ isComplete: false }),
  });
  expect(zeile("Fragebogen", "Stand")).toBe("Schritt 4 von 9 · Sozialversicherung");
  // Die Erklärung gehört zu einem eingereichten Fragebogen.
  expect(screen.queryByRole("region", { name: "Erklärung des Arbeitnehmers" })).toBeNull();
});

it("Erklärung des Arbeitnehmers mit Zeitpunkt und Ort in deutscher Zeit", () => {
  zeigen();
  expect(zeile("Erklärung des Arbeitnehmers", "Bestätigt am")).toBe("03.01.2027, 00:30 in Minden");
  expect(zeile("Erklärung des Arbeitnehmers", "Prüfsumme (SHA-256)")).toBe("ab12cd34");
});

it("eingereicht ohne gespeicherte Erklärung: Hinweis statt Gruppe", () => {
  zeigen({ personalData: personalData({ erklaerungAccepted: false }) });
  expect(screen.getByRole("region", { name: "Keine gespeicherte Erklärung" })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Erklärung des Arbeitnehmers" })).toBeNull();
});

it("Werte aus den Tabellen, nie der Rohwert („nein“ heißt „Weiß ich nicht“)", () => {
  zeigen();
  expect(zeile("Weitere Beschäftigung", "Arbeitgebertyp")).toBe("Weiß ich nicht");
  expect(zeile("Persönliche Daten", "Familienstand")).toBe("Verheiratet");
  expect(zeile("Persönliche Daten", "Geburtsdatum")).toBe("12.04.1990");
  expect(zeile("Persönliche Daten", "Titel")).toBe("—");
  expect(zeile("Kinder", "Kind 1")).toBe("Ben Beispiel · geboren am 01.06.2020 · Kinderfreibetrag: ja");
});

describe("„Daten bearbeiten …“", () => {
  it("mit Recht: öffnet den Dialog; die RV-Karte darf bearbeiten", () => {
    zeigen();
    fireEvent.click(screen.getByRole("button", { name: "Daten bearbeiten …" }));
    expect(screen.getByRole("dialog", { name: "Daten bearbeiten" })).toBeInTheDocument();
    expect(document.querySelector("[data-rv-bearbeiten]")).toHaveAttribute("data-rv-bearbeiten", "true");
  });

  it("ohne Recht: kein Knopf, RV-Karte nur lesen", () => {
    zeigen({}, { darfBearbeiten: false });
    expect(screen.queryByRole("button", { name: "Daten bearbeiten …" })).toBeNull();
    expect(document.querySelector("[data-rv-bearbeiten]")).toHaveAttribute("data-rv-bearbeiten", "false");
  });

  it("während die Seite auf den neuen Stand wartet: gesperrt", () => {
    zeigen({}, { gesperrt: true });
    const knopf = screen.getByRole("button", { name: "Daten bearbeiten …" });
    expect(knopf).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(knopf);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

it("axe: keine Verstöße", async () => {
  const { container } = zeigen();
  expect(await axeVerstoesse(container)).toEqual([]);
});
