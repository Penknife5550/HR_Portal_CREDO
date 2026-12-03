"use client";

/**
 * Statusseite unter dem Fragebogen-Link nach der Abgabe (UX-Umbau U5b,
 * Feinplan 4.5). Rechnet nichts selbst: Zeilen und Ueberschrift kommen aus
 * `src/lib/fragebogen-stand.ts`, die Daten aus dem Block `stand` der API.
 *
 * Kein Knopf „Nachreichen": Der Link einer Nachforderung liegt nur als Hash
 * in der Datenbank (Paket 4, Regel 2) — die Seite nennt die Frist und
 * verweist auf die E-Mail.
 */
import { Check } from "lucide-react";
import { FormularRahmen } from "@/components/oeffentlich/formular-rahmen";
import { KontaktZeile } from "@/components/oeffentlich/link-zustand";
import { Gruppe, Zeile } from "@/components/ui/gruppe";
import { Hinweis } from "@/components/ui/hinweis";
import { Statuspille } from "@/components/ui/statuspille";
import { formatDatumDE } from "@/lib/format";
import { fragebogenStandTitel, fragebogenStationen, type FragebogenStand } from "@/lib/fragebogen-stand";

export function FragebogenStatusSeite({
  titel,
  unterzeile,
  stand,
}: {
  titel: string;
  unterzeile?: string;
  stand: FragebogenStand;
}) {
  return (
    <FormularRahmen titel={titel} unterzeile={unterzeile} breite="schmal">
      <div data-fragebogen-stand="" className="space-y-6">
        <section className="rounded-xl bg-card px-6 py-8 text-center ring-1 ring-hairline">
          <span
            aria-hidden="true"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ok-soft text-ok"
          >
            <Check className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-ink wrap-break-word">{fragebogenStandTitel(stand)}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">
            Vielen Dank! Sie müssen im Fragebogen nichts mehr tun. Hier sehen Sie, wie weit Ihr Vorgang ist.
          </p>
        </section>

        {stand.nachforderungFrist &&
          (stand.nachforderungFristVorbei ? (
            <Hinweis ton="wait" titel="Angeforderte Unterlagen fehlen noch">
              Die Frist war der {formatDatumDE(stand.nachforderungFrist)}. Solange der Link aus der E-Mail noch
              gilt, können Sie die Unterlagen dort hochladen – sonst melden Sie sich bitte bei der
              Personalabteilung.
            </Hinweis>
          ) : (
            <Hinweis ton="wait" titel="Die Personalabteilung bittet um weitere Unterlagen">
              Den Link zum Hochladen haben Sie per E-Mail bekommen. Bitte reichen Sie die Unterlagen bis zum{" "}
              {formatDatumDE(stand.nachforderungFrist)} ein.
            </Hinweis>
          ))}

        <Gruppe titel="Stand Ihres Vorgangs">
          {fragebogenStationen(stand).map((station) => (
            <Zeile key={station.titel} label={station.titel}>
              {station.zustand === "laeuft" ? (
                <Statuspille ton="wait">{station.wert}</Statuspille>
              ) : station.zustand === "erledigt" ? (
                // Erledigtes als Text mit Haken statt als Pille: „erledigt am
                // TT.MM.JJJJ" braeche am Handy in der Pille um.
                // Haken im Textfluss: Er bricht mit dem ersten Wort um.
                <span>
                  <Check aria-hidden="true" className="mr-1 inline h-4 w-4 align-[-3px] text-ok" />
                  {station.wert}
                </span>
              ) : (
                station.wert
              )}
            </Zeile>
          ))}
        </Gruppe>

        <div className="text-center">
          <KontaktZeile />
        </div>
      </div>
    </FormularRahmen>
  );
}
