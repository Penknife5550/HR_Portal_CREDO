/**
 * CREDO HR-Portal – Standard-E-Mail-Vorlagen
 *
 * Diese Vorlagen werden verwendet wenn:
 * 1. Noch keine DB-Vorlage gespeichert wurde
 * 2. Als Ausgangsbasis für den Admin
 *
 * Variablen: {{schluessel}} werden beim Versand ersetzt.
 */

export interface EmailTemplateDefinition {
  event: string;
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  variables: { key: string; description: string }[];
}

/**
 * Factory fuer einfache HR-Status-Benachrichtigungen im CREDO-CI
 * (Badge + Text + Vorgangs-Box). Fuer Vorlagen ohne Magic-Link/Button.
 */
function hrStatusNotification(opts: {
  event: string;
  name: string;
  subject: string;
  badge: string;
  badgeBg: string;
  badgeText: string;
  heading: string;
  text: string;
  extraVariables?: { key: string; description: string }[];
}): EmailTemplateDefinition {
  return {
    event: opts.event,
    name: opts.name,
    subject: opts.subject,
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:${opts.badgeBg};border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:${opts.badgeText};font-weight:bold;font-size:14px;">${opts.badge}</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">${opts.heading}</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            ${opts.text}
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `${opts.subject}

${opts.text.replace(/<[^>]+>/g, "")}
Vorgang: {{vorgangsnummer}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      ...(opts.extraVariables ?? []),
    ],
  };
}

const BASE_EMAIL_TEMPLATES: EmailTemplateDefinition[] = [
  // =============================================
  // Mitarbeiter-Einladung (Magic Link Fragebogen)
  // =============================================
  {
    event: "onboarding-created",
    name: "Einladung Mitarbeiter (Personalfragebogen)",
    subject: "Willkommen bei {{einrichtung}} – Ihr Personalfragebogen (bis {{ablaufdatum}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">Herzlich willkommen{{#vorname}}, {{vorname}}{{/vorname}}!</h2>
          {{#neuer_link}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 18px;">
            <tr><td style="background-color:#f9fafb;border-left:4px solid #575756;padding:13px 16px;">
              <p style="margin:0;color:#2d2d2d;font-size:14px;line-height:1.6;"><strong>Neuer Link:</strong> Ihr bisheriger Link zum Personalfragebogen gilt nicht mehr. Bitte nutzen Sie den Link in dieser E-Mail. Was Sie schon eingetragen haben, bleibt gespeichert.</p>
            </td></tr>
          </table>{{/neuer_link}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Schön, dass Sie zu <strong>{{einrichtung}}</strong> kommen. Damit zu Ihrem Start alles bereitliegt – vom Arbeitsvertrag bis zur pünktlichen Gehaltszahlung – benötigen wir einmalig einige Angaben von Ihnen.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Bitte füllen Sie dazu den <strong>Personalfragebogen</strong> aus. Ihre Daten werden verschlüsselt übertragen und vertraulich behandelt.
          </p>

          <!-- Frist & Dauer -->
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 22px;">
            <tr><td style="background-color:#f9fafb;border-left:4px solid #575756;padding:13px 16px;">
              <p style="margin:0;color:#2d2d2d;font-size:14px;line-height:1.6;"><strong>Bitte ausfüllen bis:</strong> {{ablaufdatum}}<br><span style="color:#6b7280;">Dauer: ca. 10 Minuten</span></p>
            </td></tr>
          </table>

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Personalfragebogen ausfüllen →
              </a>
            </td></tr>
          </table>

          <p style="color:#6b7280;font-size:12px;line-height:1.5;margin:0 0 6px;">
            Falls der Button nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:
          </p>
          <p style="margin:0 0 24px;"><a href="{{link}}" style="color:#575756;font-size:12px;word-break:break-all;text-decoration:underline;">{{link}}</a></p>

          <!-- Das halten Sie bereit -->
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 24px;">
            <tr><td style="background-color:#f9fafb;border:1px solid #eceef1;border-radius:8px;padding:16px 20px;">
              <p style="margin:0 0 10px;color:#2d2d2d;font-size:14px;font-weight:bold;">Das halten Sie am besten bereit</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.9;">› IBAN Ihrer Bankverbindung<br>› Steuer-Identifikationsnummer (Steuer-ID)<br>› Sozialversicherungsnummer<br>› Name Ihrer Krankenkasse<br>› Nachweis Ihres Masernschutzes (z.&nbsp;B. Impfausweis)</p>
            </td></tr>
          </table>

          <!-- So geht es weiter -->
          <p style="color:#2d2d2d;font-size:14px;font-weight:bold;margin:0 0 6px;">So geht es weiter</p>
          <p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 24px;">
            Nach dem Absenden müssen Sie nichts weiter tun. Wir prüfen Ihre Angaben und melden uns, falls noch etwas fehlt. Alles Weitere besprechen wir an Ihrem ersten Arbeitstag.
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Haben Sie Fragen? Schreiben Sie uns gern an <a href="mailto:personalbuchhaltung@fes-minden.de" style="color:#575756;text-decoration:underline;">personalbuchhaltung@fes-minden.de</a>
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
          <p style="margin:0;color:#bbbbbb;font-size:11px;text-align:center;">{{einrichtung}}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Herzlich willkommen{{#vorname}}, {{vorname}}{{/vorname}}!
{{#neuer_link}}
Neuer Link: Ihr bisheriger Link zum Personalfragebogen gilt nicht mehr. Bitte nutzen Sie den Link in dieser E-Mail. Was Sie schon eingetragen haben, bleibt gespeichert.
{{/neuer_link}}
Schön, dass Sie zu {{einrichtung}} kommen. Damit zu Ihrem Start alles bereitliegt – vom Arbeitsvertrag bis zur pünktlichen Gehaltszahlung – benötigen wir einmalig einige Angaben von Ihnen.

Bitte füllen Sie dazu den Personalfragebogen aus. Ihre Daten werden verschlüsselt übertragen und vertraulich behandelt.

Bitte ausfüllen bis: {{ablaufdatum}} (Dauer: ca. 10 Minuten)

Personalfragebogen öffnen:
{{link}}

Das halten Sie am besten bereit:
- IBAN Ihrer Bankverbindung
- Steuer-Identifikationsnummer (Steuer-ID)
- Sozialversicherungsnummer
- Name Ihrer Krankenkasse
- Nachweis Ihres Masernschutzes (z. B. Impfausweis)

So geht es weiter: Nach dem Absenden müssen Sie nichts weiter tun. Wir prüfen Ihre Angaben und melden uns, falls noch etwas fehlt.

Haben Sie Fragen? Schreiben Sie uns gern an personalbuchhaltung@fes-minden.de.

CREDO Gruppe – Freie Evangelische Schulen
{{einrichtung}}`,
    variables: [
      {
        key: "{{vorname}}",
        description:
          "Vorname (aus ‚Neuer Vorgang‘ oder dem Fragebogen; kann leer sein – für die Anrede {{#vorname}}…{{/vorname}} verwenden)",
      },
      { key: "{{nachname}}", description: "Nachname (kann leer sein)" },
      { key: "{{email}}", description: "E-Mail der neuen Person" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Link zum Personalfragebogen" },
      { key: "{{ablaufdatum}}", description: "Ablaufdatum des Links" },
      {
        key: "{{neuer_link}}",
        description:
          "„ja“, wenn die Personalabteilung einen neuen Fragebogen-Link sendet – der bisherige gilt dann nicht mehr; sonst leer (Block {{#neuer_link}}…{{/neuer_link}})",
      },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (z.B. 2026-GYM-001)" },
    ],
  },

  // =============================================
  // Vorgesetzten-Einladung (Einstellungsmodalitaeten)
  // =============================================
  {
    event: "supervisor-link-created",
    name: "Einladung Vorgesetzter (Einstellungsmodalitäten)",
    subject: "Einstellungsmodalitäten für {{mitarbeiter_name}} – bitte ausfüllen",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">Bitte ergänzen Sie die Einstellungsmodalitäten</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Für <strong>{{mitarbeiter_name}}</strong> fehlen bei {{einrichtung}} noch die Einstellungsmodalitäten. Mit Ihren Angaben kann die Personalabteilung den Arbeitsvertrag erstellen.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Das Ausfüllen dauert nur wenige Minuten. Sie können sofort beginnen, unabhängig davon, ob der Personalfragebogen schon ausgefüllt ist.
          </p>
          {{#ablaufdatum}}
          <!-- Frist -->
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 22px;">
            <tr><td style="background-color:#f9fafb;border-left:4px solid #575756;padding:13px 16px;">
              <p style="margin:0;color:#2d2d2d;font-size:14px;line-height:1.6;"><strong>Bitte ausfüllen bis:</strong> {{ablaufdatum}}</p>
            </td></tr>
          </table>
          {{/ablaufdatum}}

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Einstellungsmodalitäten ausfüllen →
              </a>
            </td></tr>
          </table>

          <p style="color:#6b7280;font-size:12px;line-height:1.5;margin:0 0 6px;">
            Falls der Button nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:
          </p>
          <p style="margin:0 0 24px;"><a href="{{link}}" style="color:#575756;font-size:12px;word-break:break-all;text-decoration:underline;">{{link}}</a></p>

          <!-- Eckdaten -->
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 24px;">
            <tr><td style="background-color:#f9fafb;border:1px solid #eceef1;border-radius:8px;padding:16px 20px;">
              <p style="margin:0 0 10px;color:#2d2d2d;font-size:14px;font-weight:bold;">Diese Eckdaten werden abgefragt</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.9;">› Stellenbezeichnung (wird in den Arbeitsvertrag übernommen)<br>› Vertragsbeginn, ggf. Befristung<br>› Arbeitszeit (Wochenstunden)<br>› Vergütung (Entgeltgruppe/Stufe oder Festgehalt)</p>
            </td></tr>
          </table>
          {{#ausstattung_angeboten}}
          <!-- Ausstattung & Zugaenge (nur, wenn das Formular den Schritt zeigt) -->
          <p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 24px;">Im Formular können Sie auch angeben, was zum Arbeitsbeginn bereitstehen soll.</p>
          {{/ausstattung_angeboten}}

          <!-- So geht es weiter -->
          <p style="color:#2d2d2d;font-size:14px;font-weight:bold;margin:0 0 6px;">So geht es weiter</p>
          <p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 24px;">
            Nach dem Absenden übernimmt die Personalabteilung alles Weitere – Sie müssen nichts ausdrucken oder zurücksenden.
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Bei Rückfragen erreichen Sie uns unter <a href="mailto:personalbuchhaltung@fes-minden.de" style="color:#575756;text-decoration:underline;">personalbuchhaltung@fes-minden.de</a>
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
          <p style="margin:0;color:#bbbbbb;font-size:11px;text-align:center;">{{einrichtung}}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Bitte ergänzen Sie die Einstellungsmodalitäten

Für {{mitarbeiter_name}} fehlen bei {{einrichtung}} noch die Einstellungsmodalitäten. Mit Ihren Angaben kann die Personalabteilung den Arbeitsvertrag erstellen. Das dauert nur wenige Minuten. Sie können sofort beginnen, unabhängig davon, ob der Personalfragebogen schon ausgefüllt ist.

{{#ablaufdatum}}Bitte ausfüllen bis: {{ablaufdatum}}

{{/ablaufdatum}}Formular öffnen:
{{link}}

Diese Eckdaten werden abgefragt:
- Stellenbezeichnung (wird in den Arbeitsvertrag übernommen)
- Vertragsbeginn, ggf. Befristung
- Arbeitszeit (Wochenstunden)
- Vergütung (Entgeltgruppe/Stufe oder Festgehalt)

{{#ausstattung_angeboten}}Im Formular können Sie auch angeben, was zum Arbeitsbeginn bereitstehen soll.

{{/ausstattung_angeboten}}So geht es weiter: Nach dem Absenden übernimmt die Personalabteilung alles Weitere.

Bei Rückfragen erreichen Sie uns unter personalbuchhaltung@fes-minden.de.

CREDO Gruppe – Freie Evangelische Schulen
{{einrichtung}}`,
    variables: [
      {
        key: "{{mitarbeiter_name}}",
        description:
          "Name der neuen Person; ohne Namen ‚die neue Mitarbeiterin / den neuen Mitarbeiter‘ (Akkusativ – nur nach ‚für‘ verwenden)",
      },
      { key: "{{email}}", description: "E-Mail der Führungskraft" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Link zu den Einstellungsmodalitäten" },
      {
        key: "{{ablaufdatum}}",
        description: "Ablaufdatum des Links (für den Block {{#ablaufdatum}}…{{/ablaufdatum}})",
      },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      {
        key: "{{ausstattung_angeboten}}",
        description:
          "„ja“, wenn das Formular den Schritt „Ausstattung & Zugänge“ zeigt, sonst leer (für den Block {{#ausstattung_angeboten}}…{{/ausstattung_angeboten}})",
      },
    ],
  },

  // =============================================
  // Vertragsende – Einladung Vorgesetzter (Vertragsverlaengerung, Strang A)
  // =============================================
  {
    event: "contract-end-supervisor-link",
    name: "Einladung Vorgesetzter (Vertragsverlängerung)",
    // Seit die Fuehrungskraft SELBST ueber die Uebernahme entscheidet (Ja/Nein
    // im Formular, Nein mit Begruendung), setzt diese Mail die Verlaengerung
    // nicht mehr voraus: Betreff, Text und Knopf bitten um die Entscheidung,
    // die Vertragsdaten sind der Ja-Fall. Wortwahl wie in der Erinnerung
    // (contract-end-supervisor-reminder), damit beide Mails zusammenpassen.
    subject: "Vertragsverlängerung für {{mitarbeiter_name}} – Ihre Entscheidung erbeten",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">Bitte entscheiden Sie über die Weiterbeschäftigung</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Der befristete Vertrag von <strong>{{mitarbeiter_name}}</strong> bei {{einrichtung}} läuft aus. Bitte teilen Sie uns mit, ob der/die Mitarbeiter:in über das Vertragsende hinaus weiterbeschäftigt werden soll.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Bei „Ja“ erfassen Sie im selben Formular gleich die Vertragsdaten für die Verlängerung – mit Ihren Angaben erstellt die Personalabteilung den neuen Vertrag. Bei „Nein“ genügt eine kurze Begründung. Das Ausfüllen dauert nur wenige Minuten.
          </p>

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Jetzt entscheiden →
              </a>
            </td></tr>
          </table>

          <p style="color:#6b7280;font-size:12px;line-height:1.5;margin:0 0 6px;">
            Falls der Button nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:
          </p>
          <p style="margin:0 0 24px;"><a href="{{link}}" style="color:#575756;font-size:12px;word-break:break-all;text-decoration:underline;">{{link}}</a></p>

          <!-- Eckdaten -->
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 24px;">
            <tr><td style="background-color:#f9fafb;border:1px solid #eceef1;border-radius:8px;padding:16px 20px;">
              <p style="margin:0 0 10px;color:#2d2d2d;font-size:14px;font-weight:bold;">Bei Weiterbeschäftigung werden diese Eckdaten abgefragt</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.9;">› Neuer Vertragsbeginn, ggf. Befristung<br>› Arbeitszeit (Wochenstunden)<br>› Vergütung (Entgeltgruppe/Stufe)<br>› Stellenbezeichnung</p>
            </td></tr>
          </table>

          <p style="color:#2d2d2d;font-size:14px;font-weight:bold;margin:0 0 6px;">So geht es weiter</p>
          <p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 24px;">
            Nach dem Absenden übernimmt die Personalabteilung alles Weitere – Sie müssen nichts ausdrucken oder zurücksenden. Der Link ist bis zum {{ablaufdatum}} gültig.
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Bei Rückfragen erreichen Sie uns unter <a href="mailto:personalbuchhaltung@fes-minden.de" style="color:#575756;text-decoration:underline;">personalbuchhaltung@fes-minden.de</a>
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
          <p style="margin:0;color:#bbbbbb;font-size:11px;text-align:center;">{{einrichtung}}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Bitte entscheiden Sie über die Weiterbeschäftigung

Der befristete Vertrag von {{mitarbeiter_name}} bei {{einrichtung}} läuft aus. Bitte teilen Sie uns mit, ob der/die Mitarbeiter:in über das Vertragsende hinaus weiterbeschäftigt werden soll.

Bei „Ja“ erfassen Sie im selben Formular gleich die Vertragsdaten für die Verlängerung – mit Ihren Angaben erstellt die Personalabteilung den neuen Vertrag. Bei „Nein“ genügt eine kurze Begründung. Das dauert nur wenige Minuten.

Formular öffnen:
{{link}}

Bei Weiterbeschäftigung werden diese Eckdaten abgefragt:
- Neuer Vertragsbeginn, ggf. Befristung
- Arbeitszeit (Wochenstunden)
- Vergütung (Entgeltgruppe/Stufe)
- Stellenbezeichnung

So geht es weiter: Nach dem Absenden übernimmt die Personalabteilung alles Weitere. Der Link ist bis zum {{ablaufdatum}} gültig.

Bei Rückfragen erreichen Sie uns unter personalbuchhaltung@fes-minden.de.

CREDO Gruppe – Freie Evangelische Schulen
{{einrichtung}}`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Vollständiger Name des Mitarbeiters" },
      { key: "{{supervisorEmail}}", description: "E-Mail des Vorgesetzten" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Link zum Entscheidungs-/Vertragsdaten-Formular" },
      { key: "{{ablaufdatum}}", description: "Gültig-bis-Datum des Links" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (VE-...)" },
    ],
  },

  // =============================================
  // Erinnerung an Vorgesetzten (Vertragsende-Anfrage offen)
  // =============================================
  {
    event: "contract-end-supervisor-reminder",
    name: "Erinnerung Vorgesetzter (Vertragsende-Anfrage offen)",
    subject: "Erinnerung: Vertragsverlängerung für {{mitarbeiter_name}} – Rückmeldung erbeten",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fff3c9;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#8a6d00;font-weight:bold;font-size:14px;">Erinnerung · {{dringlichkeit}}</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">Ihre Rückmeldung wird noch benötigt</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            der befristete Vertrag von <strong>{{mitarbeiter_name}}</strong> bei {{einrichtung}} endet am <strong>{{vertragsende}}</strong>. Ihre Anfrage zur Weiterbeschäftigung ist seit {{tage_offen}} Tagen offen.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Bitte entscheiden Sie über das Formular, ob der/die Mitarbeiter:in weiterbeschäftigt wird – und erfassen Sie bei Übernahme gleich die neuen Vertragsdaten.
          </p>

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Jetzt entscheiden →
              </a>
            </td></tr>
          </table>

          <p style="color:#6b7280;font-size:12px;line-height:1.5;margin:0 0 6px;">
            Falls der Button nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:
          </p>
          <p style="margin:0 0 24px;"><a href="{{link}}" style="color:#575756;font-size:12px;word-break:break-all;text-decoration:underline;">{{link}}</a></p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Bei Rückfragen erreichen Sie uns unter <a href="mailto:personalbuchhaltung@fes-minden.de" style="color:#575756;text-decoration:underline;">personalbuchhaltung@fes-minden.de</a>
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
          <p style="margin:0;color:#bbbbbb;font-size:11px;text-align:center;">{{einrichtung}}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Erinnerung – Ihre Rückmeldung wird noch benötigt

Der befristete Vertrag von {{mitarbeiter_name}} bei {{einrichtung}} endet am {{vertragsende}}. Ihre Anfrage zur Weiterbeschäftigung ist seit {{tage_offen}} Tagen offen.

Bitte entscheiden Sie über das Formular, ob der/die Mitarbeiter:in weiterbeschäftigt wird – und erfassen Sie bei Übernahme gleich die neuen Vertragsdaten:
{{link}}

Bei Rückfragen erreichen Sie uns unter personalbuchhaltung@fes-minden.de.

CREDO Gruppe – Freie Evangelische Schulen
{{einrichtung}}`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Vollständiger Name des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Link zum Entscheidungs-/Vertragsdaten-Formular" },
      { key: "{{vertragsende}}", description: "Datum des Vertragsendes" },
      { key: "{{tage_offen}}", description: "Tage seit Versand der Anfrage" },
      { key: "{{dringlichkeit}}", description: "Ampel-Stufe (Kritisch/Warnung/Beobachten)" },
    ],
  },

  // =============================================
  // Eskalation an HR (Vorgesetzter reagiert trotz Erinnerungen nicht)
  // =============================================
  {
    event: "contract-end-eskalation",
    name: "Eskalation an HR (Vorgesetzter reagiert nicht)",
    subject: "ESKALATION: Keine Rückmeldung zur Vertragsverlängerung {{mitarbeiter_name}} ({{dringlichkeit}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fde3e3;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#b3121a;font-weight:bold;font-size:14px;">Eskalation · {{dringlichkeit}}</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">Führungskraft reagiert nicht — Vorgang wird kritisch</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            zur Übernahme-Anfrage für <strong>{{mitarbeiter_name}}</strong> ({{einrichtung}}, Vorgang {{displayId}}) liegt trotz <strong>{{anzahl_erinnerungen}} Erinnerungen</strong> keine Rückmeldung von <strong>{{supervisorEmail}}</strong> vor. Die Anfrage ist seit {{tage_offen}} Tagen offen, der Vertrag endet am <strong>{{vertragsende}}</strong>.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Bitte fassen Sie persönlich nach. Achtung Entfristungsrisiko (§15 Abs. 5 TzBfG): Bei Weiterarbeit ohne rechtzeitigen neuen Vertrag gilt das Arbeitsverhältnis als unbefristet verlängert.
          </p>

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Vorgang im Portal öffnen →
              </a>
            </td></tr>
          </table>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Diese Eskalation wird je Anfrage nur einmal versendet.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
          <p style="margin:0;color:#bbbbbb;font-size:11px;text-align:center;">{{einrichtung}}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `ESKALATION – Führungskraft reagiert nicht

Zur Übernahme-Anfrage für {{mitarbeiter_name}} ({{einrichtung}}, Vorgang {{displayId}}) liegt trotz {{anzahl_erinnerungen}} Erinnerungen keine Rückmeldung von {{supervisorEmail}} vor. Die Anfrage ist seit {{tage_offen}} Tagen offen, der Vertrag endet am {{vertragsende}}.

Bitte fassen Sie persönlich nach. Achtung Entfristungsrisiko (§15 Abs. 5 TzBfG): Bei Weiterarbeit ohne rechtzeitigen neuen Vertrag gilt das Arbeitsverhältnis als unbefristet verlängert.

Vorgang im Portal: {{portalLink}}

Diese Eskalation wird je Anfrage nur einmal versendet.

CREDO Gruppe – Freie Evangelische Schulen
{{einrichtung}}`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Vollständiger Name des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{displayId}}", description: "Vorgangsnummer (VE-...)" },
      { key: "{{supervisorEmail}}", description: "E-Mail der Führungskraft" },
      { key: "{{anzahl_erinnerungen}}", description: "Anzahl der bisherigen Erinnerungen" },
      { key: "{{tage_offen}}", description: "Tage seit Versand der Anfrage" },
      { key: "{{vertragsende}}", description: "Datum des Vertragsendes" },
      { key: "{{dringlichkeit}}", description: "Ampel-Stufe (Kritisch/Warnung/Beobachten)" },
      { key: "{{portalLink}}", description: "Link zur Vorgangs-Detailseite im Portal" },
    ],
  },

  // =============================================
  // Woechentlicher HR-Hinweis: kritische Vorgaenge ohne versendete Anfrage
  // =============================================
  {
    event: "contract-end-unbearbeitet",
    name: "Woechentlicher HR-Hinweis (Vertragsende ohne Anfrage)",
    subject: "Vertragsende: {{anzahl}} Vorgänge ohne Vorgesetzten-Anfrage",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">Vertragsende-Monitoring</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fff3c9;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#8a6d00;font-weight:bold;font-size:14px;">Wöchentlicher Hinweis</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">{{anzahl}} Vertragsende-Vorgänge warten auf die Vorgesetzten-Anfrage</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            für die folgenden Vorgänge in den Ampel-Stufen Kritisch/Warnung wurde noch keine Anfrage an die Führungskraft versendet:
          </p>
          <ul style="color:#374151;font-size:14px;line-height:1.8;margin:0 0 22px;padding-left:20px;">{{liste_html}}</ul>

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Vorgänge im Portal öffnen →
              </a>
            </td></tr>
          </table>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Dieser Hinweis kommt einmal wöchentlich, solange unbearbeitete kritische Vorgänge vorliegen.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Wöchentlicher Hinweis – {{anzahl}} Vertragsende-Vorgänge ohne Vorgesetzten-Anfrage

Für die folgenden Vorgänge in den Ampel-Stufen Kritisch/Warnung wurde noch keine Anfrage an die Führungskraft versendet:

{{liste_text}}

Vorgänge im Portal: {{portalLink}}

Dieser Hinweis kommt einmal wöchentlich, solange unbearbeitete kritische Vorgänge vorliegen.

CREDO Gruppe – Freie Evangelische Schulen`,
    variables: [
      { key: "{{anzahl}}", description: "Anzahl der unbearbeiteten Vorgänge" },
      { key: "{{liste_text}}", description: "Liste der Vorgänge (Text, eine Zeile je Vorgang)" },
      { key: "{{liste_html}}", description: "Liste der Vorgänge (HTML-Listenpunkte)" },
      { key: "{{portalLink}}", description: "Link zur Vertragsende-Übersicht im Portal" },
    ],
  },

  // =============================================
  // Bestaetigungs-E-Mail an Mitarbeiter (nach Fragebogen-Einreichung)
  // =============================================
  {
    event: "questionnaire-confirmation-employee",
    name: "Eingangsbestaetigung Mitarbeiter (Fragebogen eingereicht)",
    subject: "Ihre Unterlagen sind bei uns eingegangen – {{einrichtung}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Erfolgreich eingegangen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Vielen Dank, {{vorname}}!</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Wir bestätigen hiermit den Eingang Ihres Personalfragebogens. Ihre Unterlagen wurden erfolgreich an unsere Personalabteilung übermittelt.
          </p>

          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-transform:uppercase;font-weight:bold;">Ihre Bestätigungs-ID</p>
              <p style="margin:0;color:#1a1a2e;font-size:15px;font-weight:bold;">{{vorgangsnummer}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Einrichtung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
            </td></tr>
          </table>

          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            <strong>Wie geht es weiter?</strong><br>
            Unsere Personalabteilung prüft Ihre Angaben und wird sich bei Rückfragen direkt bei Ihnen melden. Sie müssen nichts weiter tun.
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Bitte bewahren Sie diese E-Mail als Nachweis auf.<br>
            Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            &copy; CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Vielen Dank, {{vorname}}!

Wir bestätigen den Eingang Ihres Personalfragebogens.

Bestätigungs-ID: {{vorgangsnummer}}
Einrichtung: {{einrichtung}}

Wie geht es weiter?
Unsere Personalabteilung prüft Ihre Angaben und meldet sich bei Rückfragen.

Bitte bewahren Sie diese E-Mail als Nachweis auf.

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer / Bestaetigungs-ID" },
    ],
  },

  // =============================================
  // Fragebogen eingereicht (HR-Benachrichtigung)
  // =============================================
  {
    event: "questionnaire-completed",
    name: "Fragebogen eingereicht (HR-Benachrichtigung)",
    subject: "Fragebogen eingereicht – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <table cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
            <tr><td style="background-color:#eef6e3;border-radius:6px;padding:8px 16px;"><span style="color:#41671a;font-weight:bold;font-size:14px;">✓ Fragebogen eingereicht</span></td></tr>
          </table>
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">Personalfragebogen vollständig</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Der Personalfragebogen für <strong>{{mitarbeiter_name}}</strong> wurde soeben ausgefüllt und eingereicht.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 22px;">
            <tr><td style="background-color:#f9fafb;border:1px solid #eceef1;border-radius:8px;padding:4px 0;">
              <table cellpadding="0" cellspacing="0" style="width:100%;">
                <tr><td style="padding:13px 18px 6px;">
                  <p style="margin:0 0 2px;color:#9ca3af;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;font-weight:bold;">Vorgang</p>
                  <p style="margin:0;color:#2d2d2d;font-size:15px;font-weight:bold;">{{vorgangsnummer}}</p>
                </td></tr>
                <tr><td style="padding:0 18px 6px;">
                  <p style="margin:0 0 2px;color:#9ca3af;font-size:11px;">Mitarbeiter</p>
                  <p style="margin:0;color:#374151;font-size:14px;">{{mitarbeiter_name}} · {{email}}</p>
                </td></tr>
                <tr><td style="padding:0 18px 13px;">
                  <p style="margin:0 0 2px;color:#9ca3af;font-size:11px;">Einrichtung</p>
                  <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
          {{#modalitaeten_eingereicht}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;">
            <tr><td style="background-color:#eef6e3;border-left:3px solid #41671a;border-radius:6px;padding:14px 18px;">
              <p style="margin:0;color:#41671a;font-size:14px;line-height:1.6;">
                Die Einstellungsmodalitäten der Führungskraft liegen bereits vor. <strong>Der Vorgang ist bereit zur Prüfung.</strong>
              </p>
            </td></tr>
          </table>{{/modalitaeten_eingereicht}}
          {{#ohne_vorgesetzten_link}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;">
            <tr><td style="background-color:#eef6e3;border-left:3px solid #41671a;border-radius:6px;padding:14px 18px;">
              <p style="margin:0;color:#41671a;font-size:14px;line-height:1.6;">
                Für diesen Vorgang ist kein Vorgesetzten-Link vergeben. <strong>Der Vorgang ist bereit zur Prüfung.</strong>
              </p>
            </td></tr>
          </table>{{/ohne_vorgesetzten_link}}
          {{#modalitaeten_offen}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;">
            <tr><td style="background-color:#fef3c7;border-left:3px solid #b45309;border-radius:6px;padding:14px 18px;">
              <p style="margin:0;color:#92400e;font-size:14px;line-height:1.6;">
                Die Einstellungsmodalitäten der Führungskraft stehen noch aus. Der Vorgang ist prüfbar, sobald sie eingegangen sind.
              </p>
            </td></tr>
          </table>{{/modalitaeten_offen}}
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Sie können den Vorgang im HR-Portal öffnen und weiterbearbeiten.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;"><strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Fragebogen eingereicht – {{vorgangsnummer}}

Der Personalfragebogen für {{mitarbeiter_name}} wurde soeben ausgefüllt und eingereicht.

Vorgang: {{vorgangsnummer}}
Mitarbeiter: {{mitarbeiter_name}} · {{email}}
Einrichtung: {{einrichtung}}
{{#modalitaeten_eingereicht}}
Die Einstellungsmodalitäten der Führungskraft liegen bereits vor. Der Vorgang ist bereit zur Prüfung.
{{/modalitaeten_eingereicht}}{{#ohne_vorgesetzten_link}}
Für diesen Vorgang ist kein Vorgesetzten-Link vergeben. Der Vorgang ist bereit zur Prüfung.
{{/ohne_vorgesetzten_link}}{{#modalitaeten_offen}}
Die Einstellungsmodalitäten der Führungskraft stehen noch aus. Der Vorgang ist prüfbar, sobald sie eingegangen sind.
{{/modalitaeten_offen}}
Sie können den Vorgang im HR-Portal öffnen und weiterbearbeiten.

CREDO HR-Portal`,
    variables: [
      {
        key: "{{mitarbeiter_name}}",
        description:
          "Vollständiger Name des Mitarbeiters (ohne Namen die neutrale Bezeichnung – nie die E-Mail-Adresse)",
      },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      {
        key: "{{modalitaeten_eingereicht}}",
        description:
          "„ja“, wenn die Einstellungsmodalitäten schon vorliegen – der Vorgang ist dann bereit zur Prüfung (für {{#modalitaeten_eingereicht}}…{{/modalitaeten_eingereicht}})",
      },
      {
        key: "{{modalitaeten_offen}}",
        description:
          "„ja“, wenn ein Vorgesetzten-Link vergeben ist, die Modalitäten aber noch fehlen (für {{#modalitaeten_offen}}…{{/modalitaeten_offen}})",
      },
      {
        key: "{{ohne_vorgesetzten_link}}",
        description:
          "„ja“, wenn für den Vorgang kein Vorgesetzten-Link vergeben ist (z. B. Ehrenamt) – der Vorgang ist dann bereit zur Prüfung (für {{#ohne_vorgesetzten_link}}…{{/ohne_vorgesetzten_link}})",
      },
    ],
  },

  // =============================================
  // Vorgesetzter hat ausgefuellt (HR-Benachrichtigung)
  // =============================================
  {
    event: "supervisor-completed",
    name: "Einstellungsmodalitäten eingereicht (HR-Benachrichtigung)",
    // „für {{mitarbeiter_name}}": Ohne Namen setzt der Aufrufer
    // MITARBEITER_NEUTRAL („die neue Mitarbeiterin / den neuen Mitarbeiter") —
    // ein Akkusativ, der nur nach „für" traegt. Im parallelen Ablauf ist
    // „noch kein Name" der Regelfall, weil die Fuehrungskraft oft vor der
    // Person abgibt. Dieselbe Bauform nutzt supervisor-link-created.
    subject: "Einstellungsmodalitäten für {{mitarbeiter_name}} eingereicht ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <table cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
            <tr><td style="background-color:#eef6e3;border-radius:6px;padding:8px 16px;"><span style="color:#41671a;font-weight:bold;font-size:14px;">✓ Einstellungsmodalitäten vollständig</span></td></tr>
          </table>
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">Einstellungsmodalitäten eingegangen</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Die Einstellungsmodalitäten für <strong>{{mitarbeiter_name}}</strong> wurden von der Führungskraft eingereicht.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 22px;">
            <tr><td style="background-color:#f9fafb;border:1px solid #eceef1;border-radius:8px;padding:4px 0;">
              <table cellpadding="0" cellspacing="0" style="width:100%;">
                <tr><td style="padding:13px 18px 6px;">
                  <p style="margin:0 0 2px;color:#9ca3af;font-size:11px;text-transform:uppercase;letter-spacing:0.5px;font-weight:bold;">Vorgang</p>
                  <p style="margin:0;color:#2d2d2d;font-size:15px;font-weight:bold;">{{vorgangsnummer}}</p>
                </td></tr>
                <tr><td style="padding:0 18px 6px;">
                  <p style="margin:0 0 2px;color:#9ca3af;font-size:11px;">Mitarbeiter</p>
                  <p style="margin:0;color:#374151;font-size:14px;">{{mitarbeiter_name}}</p>
                </td></tr>
                <tr><td style="padding:0 18px 13px;">
                  <p style="margin:0 0 2px;color:#9ca3af;font-size:11px;">Einrichtung</p>
                  <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
          {{#ausstattung_kurz}}<p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 20px;">Ausstattung: {{ausstattung_kurz}}</p>{{/ausstattung_kurz}}
          {{#fragebogen_eingereicht}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;">
            <tr><td style="background-color:#eef6e3;border-left:3px solid #41671a;border-radius:6px;padding:14px 18px;">
              <p style="margin:0;color:#41671a;font-size:14px;line-height:1.6;">
                Der Personalfragebogen liegt bereits vor. <strong>Der Vorgang ist bereit zur Prüfung.</strong>
              </p>
            </td></tr>
          </table>{{/fragebogen_eingereicht}}
          {{#fragebogen_offen}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;">
            <tr><td style="background-color:#fef3c7;border-left:3px solid #b45309;border-radius:6px;padding:14px 18px;">
              <p style="margin:0;color:#92400e;font-size:14px;line-height:1.6;">
                Der Personalfragebogen steht noch aus. Der Vorgang ist prüfbar, sobald er eingegangen ist.
              </p>
            </td></tr>
          </table>{{/fragebogen_offen}}
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Sie können den Vorgang im HR-Portal öffnen.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;"><strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Einstellungsmodalitäten eingegangen – {{vorgangsnummer}}

Die Einstellungsmodalitäten für {{mitarbeiter_name}} wurden von der Führungskraft eingereicht.

Vorgang: {{vorgangsnummer}}
Mitarbeiter: {{mitarbeiter_name}}
Einrichtung: {{einrichtung}}
{{#ausstattung_kurz}}Ausstattung: {{ausstattung_kurz}}
{{/ausstattung_kurz}}{{#fragebogen_eingereicht}}
Der Personalfragebogen liegt bereits vor. Der Vorgang ist bereit zur Prüfung.
{{/fragebogen_eingereicht}}{{#fragebogen_offen}}
Der Personalfragebogen steht noch aus. Der Vorgang ist prüfbar, sobald er eingegangen ist.
{{/fragebogen_offen}}
Sie können den Vorgang im HR-Portal öffnen.

CREDO HR-Portal`,
    variables: [
      {
        key: "{{mitarbeiter_name}}",
        description:
          "Vollständiger Name des Mitarbeiters (ohne Namen die neutrale Bezeichnung – nie die E-Mail-Adresse)",
      },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      {
        key: "{{fragebogen_eingereicht}}",
        description:
          "„ja“, wenn der Personalfragebogen schon vorliegt – der Vorgang ist dann bereit zur Prüfung (für {{#fragebogen_eingereicht}}…{{/fragebogen_eingereicht}})",
      },
      {
        key: "{{fragebogen_offen}}",
        description:
          "„ja“, solange der Personalfragebogen aussteht (für {{#fragebogen_offen}}…{{/fragebogen_offen}})",
      },
      {
        key: "{{ausstattung_kurz}}",
        description:
          "Ausstattung & Zugänge in Kurzform, z. B. „6 Positionen für 3 Stellen“ – nur Zahlen, nie Bemerkungen; leer, wenn nichts gewählt ist (für den Block {{#ausstattung_kurz}}…{{/ausstattung_kurz}})",
      },
    ],
  },

  // =============================================
  // Erinnerung Mitarbeiter (Fragebogen nicht ausgefuellt)
  // =============================================
  {
    event: "employee-reminder",
    name: "Erinnerung Mitarbeiter (Fragebogen ausstehend)",
    subject: "Erinnerung: Ihr Personalfragebogen ist noch offen – {{einrichtung}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">⏰ Erinnerung</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Ihr Personalfragebogen wartet auf Sie</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Hallo{{#vorname}} {{vorname}}{{/vorname}}, wir haben festgestellt, dass Ihr Personalfragebogen seit <strong>{{tage_offen}} Tagen</strong> noch nicht vollständig ausgefüllt wurde.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Bitte füllen Sie den Fragebogen zeitnah aus, damit wir Ihre Einstellung reibungslos vorbereiten können.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#f59e0b;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Jetzt Fragebogen ausfüllen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
            Falls der Button nicht funktioniert:
          </p>
          <p style="color:#2563eb;font-size:12px;word-break:break-all;margin:0 0 24px;">{{link}}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            © CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Erinnerung: Ihr Personalfragebogen wartet auf Sie

Hallo{{#vorname}} {{vorname}}{{/vorname}}, Ihr Personalfragebogen ist seit {{tage_offen}} Tagen offen.

Bitte fuellen Sie ihn zeitnah aus:
{{link}}

Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      {
        key: "{{vorname}}",
        description:
          "Vorname (aus ‚Neuer Vorgang‘ oder dem Fragebogen; kann leer sein – für die Anrede {{#vorname}}…{{/vorname}} verwenden)",
      },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Link zum Personalfragebogen" },
      { key: "{{tage_offen}}", description: "Anzahl Tage seit Einladung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Erinnerung Vorgesetzter (Einstellungsmodalitaeten ausstehend)
  // =============================================
  {
    event: "supervisor-reminder",
    // Name identisch mit dem Katalog (events.ts) — der Test events-catalog
    // erzwingt das. Betreff und Text mit Umlauten wie die Einladung
    // (supervisor-link-created), zu der diese Mail die Erinnerung ist.
    name: "Erinnerung Vorgesetzter (Modalitäten ausstehend)",
    subject: "Erinnerung: Einstellungsmodalitäten für {{mitarbeiter_name}} offen",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">⏰ Erinnerung</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Einstellungsmodalitäten ausstehend</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Die Einstellungsmodalitäten für <strong>{{mitarbeiter_name}}</strong> sind seit <strong>{{tage_offen}} Tagen</strong> offen.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Bitte füllen Sie das Formular zeitnah aus, damit die Personalabteilung den Arbeitsvertrag vorbereiten kann.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#f59e0b;border-radius:8px;">
              <a href="{{supervisor_link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Einstellungsmodalitäten ausfüllen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
            Falls der Button nicht funktioniert:
          </p>
          <p style="color:#2563eb;font-size:12px;word-break:break-all;margin:0 0 24px;">{{supervisor_link}}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            © CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Erinnerung: Einstellungsmodalitäten ausstehend

Die Einstellungsmodalitäten für {{mitarbeiter_name}} sind seit {{tage_offen}} Tagen offen.

Bitte füllen Sie das Formular aus:
{{supervisor_link}}

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Vollständiger Name des neuen Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Vorgesetzten" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{supervisor_link}}", description: "Link zum Vorgesetzten-Formular" },
      { key: "{{tage_offen}}", description: "Anzahl Tage seit Einreichung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Onboarding: Aufgaben fuer eine Abteilung bzw. die Fuehrungskraft
  // (Paket 5) — vier Vorlagen
  //
  // Gegenstueck zu den vier Offboarding-Vorlagen weiter unten; dieselben
  // Regeln gelten unveraendert:
  //   - Ausloeser und Payload stehen in src/lib/abteilungsaufgaben-dienst.ts
  //     (zuweisungsPayload, erinnerungsPayload) und
  //     src/lib/abteilungsaufgaben-uebergaenge.ts (aufgabeErledigtMelden,
  //     abteilungFertigMelden); der gemeinsame Teil kommt aus
  //     src/lib/onboarding-abteilung-mail.ts.
  //   - Empfaenger ist eine Abteilung ODER die Fuehrungskraft des Vorgangs
  //     (Schluessel VORGESETZTER, dann {{abteilung}} = "Führungskraft").
  //     Angesprochen ist "Sie" — das traegt beide Empfaenger.
  //   - {{aufgabenliste_html}} und {{kommentar}} sind schon maskiert und
  //     gehoeren ins HTML; die Rohtexte {{aufgabenliste}} und
  //     {{kommentar_text}} nur in den Textteil. Im HTML maskiert der Mailer
  //     sie trotzdem (FREITEXT_VARIABLEN), falls ein Admin sie dort einsetzt.
  //   - Bedingungsbloecke brauchen einen nicht leeren Wert; die Merker
  //     (erneut_gesendet, neuer_link, ist_fuehrungskraft, ist_info,
  //     ist_warnung, ist_eskalation, ist_ueberfaellig) sind "ja" oder "".
  //     Bloecke nie verschachteln — renderTemplate loest nur eine Ebene auf.
  //
  // Zwei Unterschiede zum Offboarding:
  //   - {{abteilung}} steht NIE im Satzsubjekt und nie hinter einer
  //     Praeposition ohne Artikel: Der Wert ist ein Anzeigename aus den
  //     Einstellungen ("Datenschutzbeauftragte/r", "Verwaltung / Sekretariat",
  //     "Fuehrungskraft"), und "Fuer Datenschutzbeauftragte/r sind ..." ist
  //     kein deutscher Satz. Loesung wie im Offboarding: Der Satz spricht die
  //     Empfaenger mit "Sie" an, die Zustaendigkeit steht in Klammern
  //     ("zustaendig: {{abteilung}}") oder in einer Label-Zeile.
  //   - Bezug ist der DIENSTBEGINN, nie ein Austritt. {{vertragsbeginn}} ist
  //     TT.MM.JJJJ; {{mitarbeiter_name}} ist NIE leer und NIE eine Adresse
  //     (ohne Namen steht dort "die neue Mitarbeiterin / den neuen
  //     Mitarbeiter" — deshalb ueberall "für …", nie "von …").
  //   - Nur die Zuweisungsmail kennt die Zusatzangaben
  //     {{stellenbezeichnung}}, {{betriebsstaette}} und
  //     {{ansprechpartner_email}}, und auch die nur, wenn
  //     ONBOARDING_ZUSATZFELDER sie dem Schluessel erlaubt (Datensparsamkeit,
  //     src/lib/abteilungsaufgaben.ts). Nicht erlaubte Felder fehlen ganz —
  //     deshalb stehen sie in Bedingungsbloecken, sonst bliebe eine leere
  //     Zeile "Betriebsstätte:" stehen. Ein Admin darf sie in dieser Vorlage
  //     auch weglassen; was NICHT geht, ist sie in eine der drei anderen
  //     Vorlagen zu setzen — dort liefert sie keine Aufrufstelle.
  //
  // Ausstattung & Zugaenge (Paket A3):
  //   - Bemerkung („Bemerkung der Führungskraft: …“) und „(eilt)“ baut der
  //     Code in {{aufgabenliste}}/{{aufgabenliste_html}} — sie stehen auch in
  //     einer gespeicherten Vorlage ohne „Zurücksetzen“.
  //   - Nur die Zuweisungsmail: {{angaben_html}} sind fertige, maskierte Zeilen
  //     des Infokastens (Angaben wie Unterrichtsfächer und der Hinweis der
  //     Führungskraft an die Stelle), {{angaben}} derselbe Inhalt roh fuer den
  //     Textteil; beide leer ohne Angaben. {{arbeitsort}} nur, wenn er von der
  //     Einrichtung abweicht (F15) — sonst stuende beim Hausmeister der
  //     Grundschule nur der Foerderverein.
  //   - Im Betreff von Zuweisung und Erinnerung gesperrt (betreffOhne):
  //     Aufgabenliste, Angaben, Nachtrag, Link.
  //   - Nachtrag (Regel 10, F7): {{#nachtrag}} mit {{nachtrag_liste_html}}
  //     (fertige, maskierte Liste „Neu/Geändert/Entfällt: …“) bzw.
  //     {{nachtrag_liste}} im Textteil — in JEDER Zuweisungsmail, sobald
  //     sich nach der Information etwas geaendert hat, und in „Nachtrag
  //     senden“. Die Aufgabenliste steht in {{#hat_offene_aufgaben}}: Ein
  //     Nachtrag, der nur „Entfällt“ meldet, hat keine offenen Aufgaben.
  //     Flach, nie verschachtelt (deshalb steht {{#arbeitsort}} VOR dem
  //     Block im Einleitungssatz, nicht darin).
  // =============================================
  {
    event: "onboarding-department-assigned",
    name: "Onboarding-Aufgaben für Abteilung zugewiesen",
    subject: "Onboarding-Aufgaben für {{abteilung}}: Dienstbeginn {{vertragsbeginn}} ({{einrichtung}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Neue Aufgaben</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Aufgaben zum Dienstbeginn</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag, bitte bereiten Sie den Dienstbeginn für <strong>{{mitarbeiter_name}}</strong> am {{vertragsbeginn}} in {{einrichtung}}{{#arbeitsort}} (Arbeitsort: {{arbeitsort}}){{/arbeitsort}} vor.{{#hat_offene_aufgaben}} Folgende Aufgaben sind für Sie vorgesehen (zuständig: {{abteilung}}):{{/hat_offene_aufgaben}}
          </p>
          {{#hat_offene_aufgaben}}{{aufgabenliste_html}}{{/hat_offene_aufgaben}}
          {{#nachtrag}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 16px;">
            <tr><td style="background-color:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:12px 16px;">
              <p style="margin:0 0 8px;color:#92400e;font-size:14px;font-weight:bold;">Ihre Aufgaben wurden seit der letzten Nachricht ergänzt oder geändert:</p>
              {{nachtrag_liste_html}}
            </td></tr>
          </table>{{/nachtrag}}
          {{#ist_fuehrungskraft}}<p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 16px;">
            Sie erhalten diese Aufgaben, weil Sie im Onboarding-Vorgang als Führungskraft eingetragen sind. Falls das nicht zutrifft, geben Sie bitte der Personalabteilung Bescheid.
          </p>{{/ist_fuehrungskraft}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vertragsbeginn</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vertragsbeginn}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgangsnummer</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
            {{#arbeitsort}}<tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Arbeitsort</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{arbeitsort}}</p>
            </td></tr>{{/arbeitsort}}
            {{#stellenbezeichnung}}<tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Stellenbezeichnung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{stellenbezeichnung}}</p>
            </td></tr>{{/stellenbezeichnung}}
            {{#betriebsstaette}}<tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Betriebsstätte</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{betriebsstaette}}</p>
            </td></tr>{{/betriebsstaette}}
            {{#ansprechpartner_email}}<tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Ansprechpartner (Führungskraft)</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{ansprechpartner_email}}</p>
            </td></tr>{{/ansprechpartner_email}}
            {{#angaben_html}}{{angaben_html}}{{/angaben_html}}
          </table>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Aufgaben öffnen und abhaken →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Der Link funktioniert ohne Anmeldung und ist bis {{ablaufdatum}} gültig. Bitte leiten Sie ihn nur innerhalb Ihres Bereichs weiter. Rückfragen beantwortet die Personalabteilung.
          </p>
          {{#erneut_gesendet}}<p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Diese Nachricht wurde erneut gesendet. Der Link ist unverändert.
          </p>{{/erneut_gesendet}}
          {{#neuer_link}}<p style="color:#92400e;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Dies ist ein neuer Link. Ein früher versendeter Link ist nicht mehr gültig.
          </p>{{/neuer_link}}
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Onboarding-Aufgaben für {{abteilung}}: Dienstbeginn {{vertragsbeginn}} ({{einrichtung}})

Bitte bereiten Sie den Dienstbeginn für {{mitarbeiter_name}} am {{vertragsbeginn}} in {{einrichtung}}{{#arbeitsort}} (Arbeitsort: {{arbeitsort}}){{/arbeitsort}} vor.{{#hat_offene_aufgaben}} Folgende Aufgaben sind für Sie vorgesehen (zuständig: {{abteilung}}):

{{aufgabenliste}}{{/hat_offene_aufgaben}}
{{#nachtrag}}
Ihre Aufgaben wurden seit der letzten Nachricht ergänzt oder geändert:
{{nachtrag_liste}}
{{/nachtrag}}{{#ist_fuehrungskraft}}
Sie erhalten diese Aufgaben, weil Sie im Onboarding-Vorgang als Führungskraft eingetragen sind. Falls das nicht zutrifft, geben Sie bitte der Personalabteilung Bescheid.
{{/ist_fuehrungskraft}}
Vertragsbeginn: {{vertragsbeginn}}
{{#arbeitsort}}Arbeitsort: {{arbeitsort}}
{{/arbeitsort}}{{#stellenbezeichnung}}Stellenbezeichnung: {{stellenbezeichnung}}
{{/stellenbezeichnung}}{{#betriebsstaette}}Betriebsstätte: {{betriebsstaette}}
{{/betriebsstaette}}{{#ansprechpartner_email}}Ansprechpartner (Führungskraft): {{ansprechpartner_email}}
{{/ansprechpartner_email}}{{#angaben}}{{angaben}}
{{/angaben}}
Aufgaben öffnen: {{link}}
Gültig bis {{ablaufdatum}}. Bitte leiten Sie den Link nur innerhalb Ihres Bereichs weiter.
{{#erneut_gesendet}}
Diese Nachricht wurde erneut gesendet. Der Link ist unverändert.
{{/erneut_gesendet}}{{#neuer_link}}
Dies ist ein neuer Link. Ein früher versendeter Link ist nicht mehr gültig.
{{/neuer_link}}
Vorgangsnummer: {{vorgangsnummer}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name der neuen Mitarbeiterin / des neuen Mitarbeiters – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (nie leer, nie eine E-Mail-Adresse)" },
      { key: "{{vorname}}", description: "Vorname (kann vor dem Fragebogen leer sein)" },
      { key: "{{nachname}}", description: "Nachname (kann vor dem Fragebogen leer sein)" },
      { key: "{{abteilung}}", description: "Zuständigkeit: Name der Abteilung bzw. „Führungskraft“" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{arbeitsort}}", description: "Arbeitsort, nur wenn er von der Einrichtung abweicht (z. B. die Grundschule, an der jemand des Fördervereins arbeitet), sonst leer (für {{#arbeitsort}}…{{/arbeitsort}})" },
      { key: "{{vertragsbeginn}}", description: "Vertragsbeginn / Dienstbeginn (TT.MM.JJJJ)" },
      { key: "{{link}}", description: "Link zu den Aufgaben (ohne Anmeldung) – nie im Betreff" },
      { key: "{{ablaufdatum}}", description: "Der Link ist gültig bis (TT.MM.JJJJ)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      { key: "{{aufgabenliste}}", description: "Aufgaben als Klartext, eine Zeile je Aufgabe („- Titel – fällig TT.MM.JJJJ“, bei kurzfristig angehobener Frist mit „(eilt)“), Hinweis und Bemerkung zur Position eingerückt darunter – für den Textteil, nie im Betreff" },
      { key: "{{aufgabenliste_html}}", description: "Dieselben Aufgaben als HTML-Liste, bereits maskiert – für den HTML-Teil" },
      { key: "{{anzahl_aufgaben}}", description: "Anzahl der gelisteten Aufgaben" },
      { key: "{{naechste_faelligkeit}}", description: "Früheste Fälligkeit der gelisteten Aufgaben (TT.MM.JJJJ, leer ohne Fälligkeit)" },
      { key: "{{stellenbezeichnung}}", description: "Stellenbezeichnung aus den Einstellungsmodalitäten – nur für Zuständigkeiten, die sie sehen dürfen, sonst leer (für {{#stellenbezeichnung}}…{{/stellenbezeichnung}})" },
      { key: "{{betriebsstaette}}", description: "Betriebsstätte aus den Einstellungsmodalitäten – nur für Zuständigkeiten, die sie sehen dürfen, sonst leer" },
      { key: "{{ansprechpartner_email}}", description: "E-Mail der Führungskraft des Vorgangs – nur für Zuständigkeiten, die sie sehen dürfen, sonst leer" },
      { key: "{{angaben}}", description: "Angaben aus „Ausstattung & Zugänge“ für diese Zuständigkeit (z. B. Unterrichtsfächer, Durchwahl) und der Hinweis der Führungskraft an sie, eine Zeile je Angabe – für den Textteil, nie im Betreff; leer ohne Angaben (für {{#angaben}}…{{/angaben}})" },
      { key: "{{angaben_html}}", description: "Dieselben Angaben als fertige Zeilen des Infokastens, bereits maskiert – für den HTML-Teil innerhalb der Tabelle (für {{#angaben_html}}…{{/angaben_html}})" },
      { key: "{{erneut_gesendet}}", description: "„ja“, wenn die Mail mit unverändertem Link erneut gesendet wird, sonst leer (für {{#erneut_gesendet}}…{{/erneut_gesendet}})" },
      { key: "{{neuer_link}}", description: "„ja“, wenn ein neuer Link vergeben wurde (Link erneuert oder Adresse geändert) – der alte gilt dann nicht mehr; sonst leer" },
      { key: "{{ist_fuehrungskraft}}", description: "„ja“, wenn die Mail an die Führungskraft geht, sonst leer" },
      { key: "{{hat_offene_aufgaben}}", description: "„ja“, wenn für die Zuständigkeit noch Aufgaben offen sind, sonst leer – ein Nachtrag, der nur „Entfällt“ meldet, hat keine Aufgabenliste (für {{#hat_offene_aufgaben}}…{{/hat_offene_aufgaben}})" },
      { key: "{{nachtrag}}", description: "„ja“, wenn sich seit der letzten Nachricht an die Zuständigkeit etwas geändert hat (Nachtrag oder erneute Mail), sonst leer (für {{#nachtrag}}…{{/nachtrag}})" },
      { key: "{{nachtrag_liste}}", description: "Die Änderungen als Klartext, eine Zeile je Aufgabe („Neu: …“, „Geändert: …“, „Entfällt: …“) – für den Textteil, nie im Betreff" },
      { key: "{{nachtrag_liste_html}}", description: "Dieselben Änderungen als HTML-Liste, bereits maskiert – für den HTML-Teil" },
    ],
  },

  // =============================================
  // Onboarding: Erinnerung offene Abteilungsaufgaben
  //
  // Knopf "Erinnern" und Abschnitt 3 des taeglichen Laufs
  // (/api/cron/reminders) senden denselben Aufbau. Die Stufe steckt in je
  // einem Merker, weil renderTemplate nicht vergleichen kann: ist_info (bald
  // faellig), ist_warnung (ueberfaellig), ist_eskalation (seit 3 Tagen und
  // mehr ueberfaellig). ist_ueberfaellig haengt an den Aufgaben, nicht an der
  // Stufe. Bewusst KEIN Satz, HR werde informiert — eine HR-Eskalation gibt
  // es nicht. Aufgaben ohne Faelligkeit loesen nie eine Erinnerung aus.
  // Paket A3: Die erste Erinnerung mit einer eilenden Ausstattungsaufgabe ist
  // hoechstens „Überfällig“ (eiltDeckeln, Regel 14); Angaben traegt die
  // Erinnerung bewusst nicht (nur die Zuweisungsmail).
  // =============================================
  {
    event: "onboarding-department-reminder",
    name: "Erinnerung: Offene Onboarding-Aufgaben",
    subject:
      "{{#ist_eskalation}}Dringend – {{/ist_eskalation}}Erinnerung: Onboarding-Aufgaben für {{abteilung}} – Dienstbeginn {{vertragsbeginn}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          {{#ist_info}}<div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Erinnerung</span>
          </div>{{/ist_info}}
          {{#ist_warnung}}<div style="display:inline-block;background-color:#ffedd5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#9a3412;font-weight:bold;font-size:14px;">Überfällig</span>
          </div>{{/ist_warnung}}
          {{#ist_eskalation}}<div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Dringend: überfällig</span>
          </div>{{/ist_eskalation}}
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Offene Aufgaben zum Dienstbeginn</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bitte denken Sie an die offenen Aufgaben für <strong>{{mitarbeiter_name}}</strong> (Dienstbeginn {{vertragsbeginn}}). Für Sie sind noch <strong>{{offene_aufgaben}}</strong> Aufgabe(n) offen (zuständig: {{abteilung}}):
          </p>
          {{aufgabenliste_html}}
          {{#ist_ueberfaellig}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 24px;">
            <tr><td style="background-color:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:12px 16px;">
              <p style="margin:0;color:#991b1b;font-size:14px;line-height:1.5;">{{ueberfaellige_aufgaben}} Aufgabe(n) sind überfällig, die älteste seit {{tage_ueberfaellig}} Tag(en). Bitte erledigen Sie sie umgehend oder geben Sie der Personalabteilung Bescheid.</p>
            </td></tr>
          </table>{{/ist_ueberfaellig}}
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#f59e0b;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Aufgaben öffnen und abhaken →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Der Link funktioniert ohne Anmeldung und ist bis {{ablaufdatum}} gültig. Bitte leiten Sie ihn nur innerhalb Ihres Bereichs weiter. Rückfragen beantwortet die Personalabteilung.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `{{#ist_eskalation}}Dringend – {{/ist_eskalation}}Erinnerung: Onboarding-Aufgaben für {{abteilung}} – Dienstbeginn {{vertragsbeginn}}

Bitte denken Sie an die offenen Aufgaben für {{mitarbeiter_name}} (Dienstbeginn {{vertragsbeginn}}). Für Sie sind noch {{offene_aufgaben}} Aufgabe(n) offen (zuständig: {{abteilung}}):

{{aufgabenliste}}
{{#ist_ueberfaellig}}
{{ueberfaellige_aufgaben}} Aufgabe(n) sind überfällig, die älteste seit {{tage_ueberfaellig}} Tag(en). Bitte erledigen Sie sie umgehend oder geben Sie der Personalabteilung Bescheid.
{{/ist_ueberfaellig}}
Aufgaben öffnen: {{link}}
Gültig bis {{ablaufdatum}}. Bitte leiten Sie den Link nur innerhalb Ihres Bereichs weiter.

Vorgangsnummer: {{vorgangsnummer}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name der neuen Mitarbeiterin / des neuen Mitarbeiters – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (nie leer, nie eine E-Mail-Adresse)" },
      { key: "{{abteilung}}", description: "Zuständigkeit: Name der erinnerten Abteilung bzw. „Führungskraft“" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vertragsbeginn}}", description: "Vertragsbeginn / Dienstbeginn (TT.MM.JJJJ)" },
      { key: "{{offene_aufgaben}}", description: "Anzahl der offenen Aufgaben dieser Zuständigkeit" },
      { key: "{{aufgabenliste}}", description: "Offene Aufgaben als Klartext, eine Zeile je Aufgabe (bei kurzfristig angehobener Frist mit „(eilt)“), Hinweis und Bemerkung zur Position eingerückt darunter – für den Textteil, nie im Betreff" },
      { key: "{{aufgabenliste_html}}", description: "Dieselben Aufgaben als HTML-Liste, bereits maskiert – für den HTML-Teil" },
      { key: "{{anzahl_aufgaben}}", description: "Anzahl der gelisteten (offenen) Aufgaben" },
      { key: "{{naechste_faelligkeit}}", description: "Früheste Fälligkeit der offenen Aufgaben (TT.MM.JJJJ, leer ohne Fälligkeit)" },
      { key: "{{ueberfaellige_aufgaben}}", description: "Anzahl der überfälligen Aufgaben (leer, wenn nichts überfällig ist)" },
      { key: "{{tage_ueberfaellig}}", description: "So viele Tage ist die älteste überfällige Aufgabe überfällig (leer, wenn nichts überfällig ist)" },
      { key: "{{ist_ueberfaellig}}", description: "„ja“, wenn mindestens eine Aufgabe überfällig ist, sonst leer (für {{#ist_ueberfaellig}}…{{/ist_ueberfaellig}})" },
      { key: "{{ist_info}}", description: "„ja“ bei der Stufe „Erinnerung“ (bald fällig), sonst leer" },
      { key: "{{ist_warnung}}", description: "„ja“ bei der Stufe „Überfällig“, sonst leer" },
      { key: "{{ist_eskalation}}", description: "„ja“ bei der Stufe „Dringend“ (seit 3 Tagen oder länger überfällig), sonst leer" },
      { key: "{{ist_fuehrungskraft}}", description: "„ja“, wenn die Mail an die Führungskraft geht, sonst leer" },
      { key: "{{link}}", description: "Link zu den Aufgaben (ohne Anmeldung) – nie im Betreff" },
      { key: "{{ablaufdatum}}", description: "Der Link ist gültig bis (TT.MM.JJJJ)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Onboarding: Aufgabe erledigt oder kommentiert (an HR)
  //
  // Ausloeser ist AUSSCHLIESSLICH der Link der Abteilung — hakt HR im Portal
  // ab, meldet das Portal HR nichts an sich selbst (Entscheidung Paket 5).
  // Paket A3 (E-A17): Auch ein reiner Kommentar der Stelle (geaendert, nicht
  // leer) geht ans HR-Postfach; abhaken und kommentieren zugleich gibt genau
  // EINE Mail. Empfaenger ist `{{hr_postfach}}` (Katalog-Default; ein An-Feld
  // der gespeicherten Vorlage geht vor). Genau einer der Merker
  // {{ist_erledigt}} / {{nur_kommentar}} ist „ja“ — die Bloecke stehen
  // nebeneinander, nie ineinander. {{meldung_kurz}} traegt den Betreff
  // („erledigt“, „erledigt, mit Kommentar“, „kommentiert“). Kommentar und
  // Aufgabenliste nie im Betreff (betreffOhne, F19).
  // {{kommentar}} ist schon maskiert (Zeilenumbrueche als <br>),
  // {{kommentar_text}} ist der Rohtext und steht NUR im Textteil.
  // Stufe 2 (A4, G9): Zeile „Vermerkt“ im flachen Block {{#ausgabe_vermerk}}
  // (artneutral: der Wert sagt selbst „übergeben …“ bzw. bei einem Zugang
  // „eingerichtet …“)
  // – im HTML {{ausgabe_vermerk_html}} (maskiert), im Text {{ausgabe_vermerk}}
  // (roh); ohne Vermerk faellt die Zeile weg. Beide nie im Betreff
  // (betreffOhne). Nach dem Deploy: „Text auf Standard zurücksetzen“, sonst
  // fehlt nur die Zeile.
  // =============================================
  {
    event: "onboarding-task-completed",
    name: "Onboarding-Aufgabe erledigt",
    subject: "Onboarding-Aufgabe {{meldung_kurz}}: {{aufgabe}} ({{abteilung}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          {{#ist_erledigt}}<div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Aufgabe erledigt</span>
          </div>{{/ist_erledigt}}
          {{#nur_kommentar}}<div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Rückmeldung zur Aufgabe</span>
          </div>{{/nur_kommentar}}
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">{{aufgabe}}</h2>
          {{#ist_erledigt}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Die Aufgabe „{{aufgabe}}“ für {{mitarbeiter_name}} wurde als erledigt markiert.
          </p>{{/ist_erledigt}}
          {{#nur_kommentar}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Zur Aufgabe „{{aufgabe}}“ für {{mitarbeiter_name}} hat die zuständige Stelle einen Kommentar hinterlassen. Bitte prüfen Sie, ob von Ihrer Seite etwas zu tun ist.
          </p>{{/nur_kommentar}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Zuständigkeit</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{abteilung}}</p>
            </td></tr>
            {{#ist_erledigt}}<tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Erledigt über</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{erledigt_ueber}}</p>
            </td></tr>{{/ist_erledigt}}
            {{#nur_kommentar}}<tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Gemeldet über</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{erledigt_ueber}}</p>
            </td></tr>{{/nur_kommentar}}
            {{#ausgabe_vermerk}}<tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vermerkt</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.5;">{{ausgabe_vermerk_html}}</p>
            </td></tr>{{/ausgabe_vermerk}}
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vertragsbeginn</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vertragsbeginn}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgangsnummer</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Noch offen im Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{offene_aufgaben}} Aufgabe(n)</p>
            </td></tr>
          </table>
          {{#kommentar}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 24px;">
            <tr><td style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 16px;">
              <p style="margin:0 0 4px;color:#1e40af;font-size:12px;font-weight:bold;">Kommentar der Abteilung:</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.5;">{{kommentar}}</p>
            </td></tr>
          </table>{{/kommentar}}
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Onboarding-Aufgabe {{meldung_kurz}}: {{aufgabe}} ({{abteilung}})

{{#ist_erledigt}}Die Aufgabe „{{aufgabe}}“ für {{mitarbeiter_name}} wurde als erledigt markiert.
{{/ist_erledigt}}{{#nur_kommentar}}Zur Aufgabe „{{aufgabe}}“ für {{mitarbeiter_name}} hat die zuständige Stelle einen Kommentar hinterlassen. Bitte prüfen Sie, ob von Ihrer Seite etwas zu tun ist.
{{/nur_kommentar}}
Zuständigkeit: {{abteilung}}
{{#ist_erledigt}}Erledigt über: {{erledigt_ueber}}
{{/ist_erledigt}}{{#nur_kommentar}}Gemeldet über: {{erledigt_ueber}}
{{/nur_kommentar}}{{#ausgabe_vermerk}}Vermerkt: {{ausgabe_vermerk}}
{{/ausgabe_vermerk}}Vertragsbeginn: {{vertragsbeginn}}
Vorgangsnummer: {{vorgangsnummer}}
Noch offen im Vorgang: {{offene_aufgaben}} Aufgabe(n)
{{#kommentar_text}}
Kommentar der Abteilung: {{kommentar_text}}
{{/kommentar_text}}
CREDO HR-Portal`,
    variables: [
      { key: "{{aufgabe}}", description: "Titel der Aufgabe" },
      { key: "{{abteilung}}", description: "Zuständigkeit der Aufgabe bzw. „Führungskraft“" },
      { key: "{{meldung_kurz}}", description: "Für den Betreff: „erledigt“, „erledigt, mit Kommentar“ oder „kommentiert“" },
      { key: "{{ist_erledigt}}", description: "„ja“, wenn die Stelle die Aufgabe abgehakt hat, sonst leer (für {{#ist_erledigt}}…{{/ist_erledigt}})" },
      { key: "{{nur_kommentar}}", description: "„ja“, wenn die Stelle nur einen Kommentar hinterlassen hat (ohne Abhaken), sonst leer (für {{#nur_kommentar}}…{{/nur_kommentar}})" },
      { key: "{{mitarbeiter_name}}", description: "Name der neuen Mitarbeiterin / des neuen Mitarbeiters – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (nie leer, nie eine E-Mail-Adresse)" },
      { key: "{{erledigt_ueber}}", description: "„Link der Abteilung“ bzw. „Link der Führungskraft“" },
      { key: "{{kommentar}}", description: "Kommentar der Abteilung für den HTML-Teil, bereits maskiert (Zeilenumbrüche als <br>); leer ohne Kommentar (für {{#kommentar}}…{{/kommentar}}) – nie im Betreff" },
      { key: "{{kommentar_text}}", description: "Kommentar der Abteilung als Rohtext – nur für den Textteil (im HTML-Teil wird er maskiert), nie im Betreff" },
      { key: "{{ausgabe_vermerk}}", description: "Vermerk der Stelle (Übergabe bzw. Einrichtung) als Rohtext, je noch ausgegebenem Stück eine Zeile („FES-IPAD-0412 · übergeben 28.01.2027“, bei einem Zugang „eingerichtet …“); leer ohne Vermerk (für {{#ausgabe_vermerk}}…{{/ausgabe_vermerk}}) – nur für den Textteil, nie im Betreff" },
      { key: "{{ausgabe_vermerk_html}}", description: "Vermerk der Stelle für den HTML-Teil, bereits maskiert (Zeilenumbrüche als <br>) – nie im Betreff" },
      { key: "{{hr_postfach}}", description: "HR-Postfach (Antwortadresse in den SMTP-Einstellungen) – Standard-Empfänger" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vertragsbeginn}}", description: "Vertragsbeginn / Dienstbeginn (TT.MM.JJJJ)" },
      { key: "{{offene_aufgaben}}", description: "Anzahl der im ganzen Vorgang noch offenen Aufgaben" },
      { key: "{{offene_aufgaben_abteilung}}", description: "Anzahl der noch offenen Aufgaben dieser Zuständigkeit" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Onboarding: Abteilung vollstaendig abgeschlossen (Bestaetigung)
  //
  // Genau einmal beim Uebergang auf "fertig" ueber den Link
  // (abteilungsaufgaben-uebergaenge.ts), nie beim Abhaken im Portal. Der Text
  // ist neutral formuliert, weil die Bestaetigung auch an die Fuehrungskraft
  // geht (VORGESETZTER) — eine EINZELNE Person, keine Abteilung: "Ihnen
  // zugewiesenen Aufgaben ({{abteilung}})" statt "Aufgaben fuer {{abteilung}}".
  // {{abteilung}} steht nie im Satzsubjekt, weil "Datenschutzbeauftragte/r"
  // und "Verwaltung / Sekretariat" dort einen Artikel braeuchten (wie in den
  // Offboarding-Vorlagen geloest).
  // =============================================
  {
    event: "onboarding-department-completed",
    name: "Onboarding: Abteilung abgeschlossen (Bestaetigung)",
    subject: "Danke – alle Onboarding-Aufgaben für {{abteilung}} erledigt ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Aufgaben erledigt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Alle Ihre Aufgaben sind erledigt</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Vielen Dank. Alle <strong>{{anzahl_aufgaben}}</strong> Ihnen zugewiesenen Aufgaben ({{abteilung}}) zum Dienstbeginn am {{vertragsbeginn}} in {{einrichtung}} sind erledigt. Die Personalabteilung sieht Ihre Rückmeldung im Portal.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Danke – alle Onboarding-Aufgaben für {{abteilung}} erledigt ({{vorgangsnummer}})

Vielen Dank. Alle {{anzahl_aufgaben}} Ihnen zugewiesenen Aufgaben ({{abteilung}}) zum Dienstbeginn am {{vertragsbeginn}} in {{einrichtung}} sind erledigt. Die Personalabteilung sieht Ihre Rückmeldung im Portal.

Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.

CREDO HR-Portal`,
    variables: [
      { key: "{{abteilung}}", description: "Zuständigkeit: Name der Abteilung bzw. „Führungskraft“" },
      { key: "{{anzahl_aufgaben}}", description: "Anzahl der erledigten Aufgaben dieser Zuständigkeit" },
      { key: "{{vertragsbeginn}}", description: "Vertragsbeginn / Dienstbeginn (TT.MM.JJJJ)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{mitarbeiter_name}}", description: "Name der neuen Mitarbeiterin / des neuen Mitarbeiters – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (nie leer, nie eine E-Mail-Adresse)" },
      { key: "{{email}}", description: "E-Mail der Abteilungs-Kontaktperson (Empfänger)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      { key: "{{ist_fuehrungskraft}}", description: "„ja“, wenn die Bestätigung an die Führungskraft geht, sonst leer" },
    ],
  },

  // =============================================
  // Onboarding: Absage an eine Abteilung (Paket A3, E-A20)
  //
  // Nur per HR-Knopf „Stellen über die Absage informieren…“, nachdem der
  // Vorgang als abgelaufen markiert ist (EXPIRED) — je informierter Stelle
  // EINE Mail an die Adresse, die informiert wurde (F16). Sie nennt die schon
  // erledigten Aufgaben (F17, {{erledigte_liste_html}} fertig und maskiert,
  // {{erledigte_liste}} roh nur im Textteil), damit Zugaenge geloescht und
  // Ausgegebenes zurueckgenommen werden. BEWUSST ohne Link: Der Vorgang ist
  // abgelaufen, der Link antwortet 410. Wie die uebrigen Onboarding-Vorlagen
  // steht {{abteilung}} nur in Klammern, {{mitarbeiter_name}} nur nach „für“
  // (Akkusativ — die neutrale Bezeichnung lautet „den neuen Mitarbeiter“).
  // Seit Stufe 2 (A4, G10) dazu die Stuecke, die die Stelle laut Portal noch
  // ausgegeben hat ({{ausgaben_liste_html}} fertig und maskiert,
  // {{ausgaben_liste}} roh nur im Textteil, Kennungen nie im Betreff); neue
  // Aufgaben gibt es dafuer nicht, die Ruecknahme vermerkt HR in der Karte.
  // Nur flache Bloecke ({{#hat_erledigte}}, {{#hat_ausgaben}}, {{#arbeitsort}}).
  // =============================================
  {
    event: "onboarding-department-abgesagt",
    name: "Onboarding: Absage an Abteilung",
    subject: "Absage: Onboarding für {{mitarbeiter_name}} entfällt ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Abgesagt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Der Dienstbeginn am {{vertragsbeginn}} entfällt</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag,
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            das Onboarding für {{mitarbeiter_name}} in {{einrichtung}}{{#arbeitsort}} (Arbeitsort: {{arbeitsort}}){{/arbeitsort}} findet nicht statt. Die Ihnen dafür zugewiesenen Aufgaben (zuständig: {{abteilung}}) entfallen, und der Link zu Ihren Aufgaben ist nicht mehr aktiv.
          </p>
          {{#hat_erledigte}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 12px;">
            Folgendes hatten Sie bereits erledigt. Bitte machen Sie es rückgängig – etwa Zugänge löschen oder sperren und Ausgegebenes zurücknehmen:
          </p>
          {{erledigte_liste_html}}{{/hat_erledigte}}
          {{#hat_ausgaben}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 12px;">
            Laut Portal ausgegeben – bitte zurücknehmen bzw. sperren:
          </p>
          <p style="margin:0 0 16px;padding:12px 16px;background-color:#f9fafb;border-radius:8px;color:#374151;font-size:14px;line-height:1.6;">{{ausgaben_liste_html}}</p>{{/hat_ausgaben}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 20px;">
            Für noch offene Aufgaben ist nichts mehr zu tun.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 20px;">
            <tr><td style="padding:16px 18px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">{{einrichtung}} · {{vorgangsnummer}}</p>
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Geplanter Dienstbeginn</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vertragsbeginn}}</p>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Bei Fragen wenden Sie sich bitte an die Personalabteilung.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Absage: Onboarding für {{mitarbeiter_name}} entfällt ({{vorgangsnummer}})

Guten Tag,

das Onboarding für {{mitarbeiter_name}} in {{einrichtung}}{{#arbeitsort}} (Arbeitsort: {{arbeitsort}}){{/arbeitsort}} findet nicht statt. Die Ihnen dafür zugewiesenen Aufgaben (zuständig: {{abteilung}}) entfallen, und der Link zu Ihren Aufgaben ist nicht mehr aktiv.
{{#hat_erledigte}}
Folgendes hatten Sie bereits erledigt. Bitte machen Sie es rückgängig – etwa Zugänge löschen oder sperren und Ausgegebenes zurücknehmen:

{{erledigte_liste}}
{{/hat_erledigte}}{{#hat_ausgaben}}
Laut Portal ausgegeben – bitte zurücknehmen bzw. sperren:

{{ausgaben_liste}}
{{/hat_ausgaben}}
Für noch offene Aufgaben ist nichts mehr zu tun.

Vorgang: {{einrichtung}} · {{vorgangsnummer}}
Geplanter Dienstbeginn: {{vertragsbeginn}}

Bei Fragen wenden Sie sich bitte an die Personalabteilung.

Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.

CREDO HR-Portal`,
    variables: [
      { key: "{{abteilung}}", description: "Zuständigkeit: Name der Abteilung bzw. „Führungskraft“ (wie bei der Information)" },
      { key: "{{mitarbeiter_name}}", description: "Name der neuen Mitarbeiterin / des neuen Mitarbeiters – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (nie leer, nie eine E-Mail-Adresse)" },
      { key: "{{vertragsbeginn}}", description: "Geplanter Vertragsbeginn / Dienstbeginn (TT.MM.JJJJ)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{arbeitsort}}", description: "Arbeitsort, nur wenn er von der Einrichtung abweicht, sonst leer (für {{#arbeitsort}}…{{/arbeitsort}})" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      { key: "{{erledigte_liste}}", description: "Schon erledigte Aufgaben dieser Stelle als Klartext, eine Zeile je Aufgabe (nur Titel) – für den Textteil, nie im Betreff" },
      { key: "{{erledigte_liste_html}}", description: "Dieselben Aufgaben als HTML-Liste, bereits maskiert – für den HTML-Teil, nie im Betreff" },
      { key: "{{anzahl_erledigt}}", description: "Anzahl der schon erledigten Aufgaben dieser Stelle" },
      { key: "{{hat_erledigte}}", description: "„ja“, wenn die Stelle schon etwas erledigt hat, sonst leer (für {{#hat_erledigte}}…{{/hat_erledigte}})" },
      { key: "{{ausgaben_liste}}", description: "Was die Stelle laut Portal noch ausgegeben bzw. eingerichtet hat, als Klartext, eine Zeile je Stück („Dienst-Laptop/PC · FES-NB-0412 · übergeben 28.09.2026“) – für den Textteil, nie im Betreff" },
      { key: "{{ausgaben_liste_html}}", description: "Dieselben Stücke für den HTML-Teil, bereits maskiert (Zeilenumbrüche als <br>) – nie im Betreff" },
      { key: "{{hat_ausgaben}}", description: "„ja“, wenn die Stelle laut Portal noch etwas ausgegeben hat, sonst leer (für {{#hat_ausgaben}}…{{/hat_ausgaben}})" },
      { key: "{{email}}", description: "Adresse, an die die Stelle informiert wurde (Empfänger)" },
      { key: "{{ist_fuehrungskraft}}", description: "„ja“, wenn die Absage an die Führungskraft geht, sonst leer" },
    ],
  },

  // =============================================
  // Onboarding: Ausstattung noch offen (Sammelmail an HR, Paket A3, E-A18)
  //
  // Lauf „Onboarding-Erinnerungen“, Abschnitt 4 (src/lib/ausstattung-lauf.ts):
  // am Werktag vor Dienstbeginn je Vorgang EINE Mail an das HR-Postfach
  // (`{{hr_postfach}}`, Katalog-Default) mit allen noch offenen
  // Ausstattungs- und Hinweis-Aufgaben — nur Titel und Stelle, nie
  // Bemerkung, Angabe oder Hinweistext; die Fuehrungskraft nicht in Kopie.
  // {{offene_liste_html}} ist fertig und maskiert, {{offene_liste}} der
  // Rohtext nur fuer den Textteil. Liste und Portal-Link nie im Betreff.
  // =============================================
  {
    event: "onboarding-ausstattung-offen",
    name: "Onboarding: Ausstattung noch offen (HR)",
    subject: "Noch offene Ausstattung für {{mitarbeiter_name}} – Dienstbeginn {{vertragsbeginn}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Ausstattung noch offen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Dienstbeginn am {{vertragsbeginn}}</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag,
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            am {{vertragsbeginn}} beginnt der Dienst für {{mitarbeiter_name}}. Aus „Ausstattung &amp; Zugänge“ sind noch <strong>{{anzahl_offen}}</strong> Aufgabe(n) nicht erledigt:
          </p>
          {{offene_liste_html}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 20px;">
            <tr><td style="padding:16px 18px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">{{einrichtung}} · {{vorgangsnummer}}</p>
              {{#arbeitsort}}<p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Arbeitsort</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">{{arbeitsort}}</p>{{/arbeitsort}}
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Dienstbeginn</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vertragsbeginn}}</p>
            </td></tr>
          </table>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 20px;">
            Bitte klären Sie mit den zuständigen Stellen, was bis zum Dienstbeginn noch bereitsteht, und vereinbaren Sie, wo nötig, eine Übergangslösung.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Vorgang im Portal öffnen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Diese Meldung kommt je Vorgang einmal, am Werktag vor Dienstbeginn. Bemerkungen und Hinweise der Führungskraft stehen nur im Portal (Reiter Checkliste, Karte „Ausstattung &amp; Zugänge“).
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Noch offene Ausstattung für {{mitarbeiter_name}} – Dienstbeginn {{vertragsbeginn}} ({{vorgangsnummer}})

Guten Tag,

am {{vertragsbeginn}} beginnt der Dienst für {{mitarbeiter_name}}. Aus „Ausstattung & Zugänge“ sind noch {{anzahl_offen}} Aufgabe(n) nicht erledigt:

{{offene_liste}}

Vorgang: {{einrichtung}} · {{vorgangsnummer}}
{{#arbeitsort}}Arbeitsort: {{arbeitsort}}
{{/arbeitsort}}Dienstbeginn: {{vertragsbeginn}}

Bitte klären Sie mit den zuständigen Stellen, was bis zum Dienstbeginn noch bereitsteht, und vereinbaren Sie, wo nötig, eine Übergangslösung.

Vorgang im Portal öffnen: {{portalLink}}

Diese Meldung kommt je Vorgang einmal, am Werktag vor Dienstbeginn. Bemerkungen und Hinweise der Führungskraft stehen nur im Portal (Reiter Checkliste, Karte „Ausstattung & Zugänge“).

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name der neuen Mitarbeiterin / des neuen Mitarbeiters – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (nie leer, nie eine E-Mail-Adresse)" },
      { key: "{{vertragsbeginn}}", description: "Vertragsbeginn / Dienstbeginn (TT.MM.JJJJ)" },
      { key: "{{anzahl_offen}}", description: "Anzahl der noch offenen Ausstattungs- und Hinweis-Aufgaben" },
      { key: "{{offene_liste}}", description: "Offene Aufgaben als Klartext, eine Zeile je Aufgabe („Titel – Stelle“, ohne Bemerkungen) – für den Textteil, nie im Betreff" },
      { key: "{{offene_liste_html}}", description: "Dieselben Aufgaben als HTML-Liste, bereits maskiert – für den HTML-Teil, nie im Betreff" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{arbeitsort}}", description: "Arbeitsort, nur wenn er von der Einrichtung abweicht, sonst leer (für {{#arbeitsort}}…{{/arbeitsort}})" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      { key: "{{portalLink}}", description: "Link zum Vorgang im Portal (Reiter Checkliste) – nie im Betreff" },
      { key: "{{hr_postfach}}", description: "HR-Postfach (Antwortadresse in den SMTP-Einstellungen) – Standard-Empfänger" },
    ],
  },

  // =============================================
  // Offboarding: Neuer Vorgang erstellt
  //
  // Fuer alle Offboarding-Vorlagen gilt: {{vorname}}, {{nachname}},
  // {{einrichtung}} und {{austrittsdatum}} (TT.MM.JJJJ) liefert jede
  // Aufrufstelle ueber offboardingMailFelder (src/lib/offboarding-mail.ts).
  // Aliase fuer die englischen Feldnamen stehen in extractVariables
  // (src/lib/mailer.ts). Bis September 2026 blieben diese Platzhalter leer,
  // weil Vorlagen und Aufrufer verschiedene Namen benutzten — wer hier einen
  // neuen Platzhalter einfuehrt, prueft ihn gegen ALLE Aufrufer
  // (Test: src/__tests__/api/offboarding-mails.test.ts).
  // =============================================
  {
    event: "offboarding-created",
    name: "Neuer Offboarding-Vorgang erstellt",
    subject: "Neuer Offboarding-Vorgang: {{vorname}} {{nachname}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Offboarding gestartet</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Neuer Offboarding-Vorgang</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Für <strong>{{vorname}} {{nachname}}</strong> wurde ein Offboarding-Vorgang angelegt.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Mitarbeiter</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorname}} {{nachname}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Austrittsdatum</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{austrittsdatum}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Einrichtung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Neuer Offboarding-Vorgang: {{vorname}} {{nachname}}

Austrittsdatum: {{austrittsdatum}}
Einrichtung: {{einrichtung}}

CREDO HR-Portal`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{austrittsdatum}}", description: "Geplantes Austrittsdatum" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Offboarding: Aufgaben fuer eine Abteilung bzw. die Fuehrungskraft
  // (Paket 1b)
  //
  // Fuer die drei Vorlagen der Abteilungsaufgaben (zugewiesen, Erinnerung,
  // erledigt) gilt zusaetzlich:
  //   - Ausloeser und Payload stehen in src/lib/abteilungsaufgaben-dienst.ts
  //     (zuweisungsPayload, erinnerungsPayload) und
  //     src/lib/abteilungsaufgaben-uebergaenge.ts (aufgabeErledigtMelden).
  //   - Empfaenger ist eine Abteilung ODER die Fuehrungskraft des Vorgangs
  //     (Schluessel VORGESETZTER, dann {{abteilung}} = "Führungskraft"). Der
  //     Text setzt {{abteilung}} deshalb nie hinter einen Artikel: "für
  //     IT-Abteilung" fehlt der Artikel, "für die Führungskraft" passte nicht
  //     zur Abteilung. Die Zustaendigkeit steht in Klammern ("zuständig: …"),
  //     angesprochen ist "Sie" — das traegt beide Empfaenger.
  //   - {{aufgabenliste_html}} und {{kommentar}} sind schon maskiert
  //     (aufgabenlisteMailFelder, kommentarMailFelder) und gehoeren ins HTML;
  //     die Rohtexte {{aufgabenliste}} und {{kommentar_text}} nur in den
  //     Textteil. Im HTML maskiert der Mailer sie trotzdem (FREITEXT_VARIABLEN),
  //     falls ein Admin sie dort einsetzt.
  //   - Bedingungsbloecke brauchen einen nicht leeren Wert; die Merker
  //     (erneut_gesendet, neuer_link, ist_fuehrungskraft, ist_info,
  //     ist_warnung, ist_eskalation, ist_ueberfaellig) sind "ja" oder "".
  //     Bloecke nie verschachteln — renderTemplate loest nur eine Ebene auf.
  // =============================================
  {
    event: "offboarding-department-assigned",
    name: "Offboarding-Aufgaben für Abteilung zugewiesen",
    subject: "Offboarding-Aufgaben für {{abteilung}}: {{vorname}} {{nachname}} (letzter Arbeitstag {{austrittsdatum}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Aufgaben zugewiesen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Offboarding-Aufgaben für {{abteilung}}</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Rahmen des Austritts von <strong>{{vorname}} {{nachname}}</strong> ({{einrichtung}}) sind folgende Aufgaben für Sie vorgesehen (zuständig: {{abteilung}}):
          </p>
          {{aufgabenliste_html}}
          {{#ist_fuehrungskraft}}<p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 16px;">
            Sie erhalten diese Aufgaben, weil Sie im Austrittsvorgang als Führungskraft eingetragen sind. Falls das nicht zutrifft, geben Sie bitte der Personalabteilung Bescheid.
          </p>{{/ist_fuehrungskraft}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Letzter Arbeitstag</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{austrittsdatum}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgangsnummer</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Aufgaben öffnen und abhaken →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Der Link funktioniert ohne Anmeldung und ist bis {{ablaufdatum}} gültig. Bitte leiten Sie ihn nur innerhalb Ihres Bereichs weiter.
          </p>
          {{#erneut_gesendet}}<p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Diese Nachricht wurde erneut gesendet. Der Link ist unverändert.
          </p>{{/erneut_gesendet}}
          {{#neuer_link}}<p style="color:#92400e;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Dies ist ein neuer Link. Ein früher versendeter Link ist nicht mehr gültig.
          </p>{{/neuer_link}}
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Offboarding-Aufgaben für {{abteilung}}: {{vorname}} {{nachname}} (letzter Arbeitstag {{austrittsdatum}})

Im Rahmen des Austritts von {{vorname}} {{nachname}} ({{einrichtung}}) sind folgende Aufgaben für Sie vorgesehen (zuständig: {{abteilung}}):

{{aufgabenliste}}
{{#ist_fuehrungskraft}}
Sie erhalten diese Aufgaben, weil Sie im Austrittsvorgang als Führungskraft eingetragen sind. Falls das nicht zutrifft, geben Sie bitte der Personalabteilung Bescheid.
{{/ist_fuehrungskraft}}
Letzter Arbeitstag: {{austrittsdatum}}

Aufgaben öffnen und abhaken: {{link}}
Der Link funktioniert ohne Anmeldung und ist bis {{ablaufdatum}} gültig. Bitte leiten Sie ihn nur innerhalb Ihres Bereichs weiter.
{{#erneut_gesendet}}
Diese Nachricht wurde erneut gesendet. Der Link ist unverändert.
{{/erneut_gesendet}}{{#neuer_link}}
Dies ist ein neuer Link. Ein früher versendeter Link ist nicht mehr gültig.
{{/neuer_link}}
Vorgangsnummer: {{vorgangsnummer}}

CREDO HR-Portal`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{abteilung}}", description: "Zuständigkeit: Name der Abteilung bzw. „Führungskraft“" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{austrittsdatum}}", description: "Letzter Arbeitstag (TT.MM.JJJJ)" },
      { key: "{{link}}", description: "Link zu den Aufgaben (ohne Anmeldung)" },
      { key: "{{ablaufdatum}}", description: "Der Link ist gültig bis (TT.MM.JJJJ)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
      { key: "{{aufgabenliste}}", description: "Aufgaben als Klartext, eine Zeile je Aufgabe („- Titel – fällig TT.MM.JJJJ“) – für den Textteil" },
      { key: "{{aufgabenliste_html}}", description: "Dieselben Aufgaben als HTML-Liste, bereits maskiert – für den HTML-Teil" },
      { key: "{{anzahl_aufgaben}}", description: "Anzahl der gelisteten Aufgaben" },
      { key: "{{naechste_faelligkeit}}", description: "Früheste Fälligkeit der gelisteten Aufgaben (TT.MM.JJJJ, leer ohne Fälligkeit)" },
      { key: "{{erneut_gesendet}}", description: "„ja“, wenn die Mail mit unverändertem Link erneut gesendet wird, sonst leer (für {{#erneut_gesendet}}…{{/erneut_gesendet}})" },
      { key: "{{neuer_link}}", description: "„ja“, wenn ein neuer Link vergeben wurde (Link erneuert oder Adresse geändert) – der alte gilt dann nicht mehr; sonst leer" },
      { key: "{{ist_fuehrungskraft}}", description: "„ja“, wenn die Mail an die Führungskraft geht, sonst leer" },
    ],
  },

  // =============================================
  // Offboarding: Aufgabe erledigt (an HR)
  //
  // Geht nur hinaus, wenn in der Vorlage ein An-Feld steht (Katalog to: "").
  // Ausloeser: die Abteilung hakt ueber ihren Link ab, oder HR hakt im Portal
  // eine Aufgabe einer Link-Abteilung ab — genau einmal je Wechsel offen →
  // erledigt. {{kommentar}} ist schon maskiert (Zeilenumbrueche als <br>),
  // {{kommentar_text}} ist der Rohtext und steht NUR im Textteil.
  // =============================================
  {
    event: "offboarding-task-completed",
    name: "Offboarding-Aufgabe erledigt",
    subject: "Aufgabe erledigt: {{aufgabe}} ({{vorname}} {{nachname}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Aufgabe erledigt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">{{aufgabe}}</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Die Offboarding-Aufgabe <strong>{{aufgabe}}</strong> für <strong>{{vorname}} {{nachname}}</strong> wurde als erledigt markiert.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Abteilung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{abteilung}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Erledigt über</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{erledigt_ueber}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Noch offen im Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{offene_aufgaben}} Aufgabe(n)</p>
            </td></tr>
          </table>
          {{#kommentar}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 24px;">
            <tr><td style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 16px;">
              <p style="margin:0 0 4px;color:#1e40af;font-size:12px;font-weight:bold;">Kommentar der Abteilung:</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.5;">{{kommentar}}</p>
            </td></tr>
          </table>{{/kommentar}}
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Aufgabe erledigt: {{aufgabe}} ({{vorname}} {{nachname}})

Abteilung: {{abteilung}}
Erledigt über: {{erledigt_ueber}}
Noch offen im Vorgang: {{offene_aufgaben}} Aufgabe(n)
{{#kommentar_text}}
Kommentar der Abteilung: {{kommentar_text}}
{{/kommentar_text}}
CREDO HR-Portal`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{aufgabe}}", description: "Name der erledigten Aufgabe" },
      { key: "{{abteilung}}", description: "Zuständige Abteilung der Aufgabe bzw. „Führungskraft“" },
      { key: "{{erledigt_ueber}}", description: "„Link der Abteilung“, „Link der Führungskraft“ oder „Portal“" },
      { key: "{{kommentar}}", description: "Kommentar der Abteilung für den HTML-Teil, bereits maskiert (Zeilenumbrüche als <br>); leer ohne Kommentar (für {{#kommentar}}…{{/kommentar}})" },
      { key: "{{kommentar_text}}", description: "Kommentar der Abteilung als Rohtext – nur für den Textteil (im HTML-Teil wird er maskiert)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{offene_aufgaben}}", description: "Anzahl der im ganzen Vorgang noch offenen Aufgaben" },
      { key: "{{offene_aufgaben_abteilung}}", description: "Anzahl der noch offenen Aufgaben dieser Abteilung" },
      { key: "{{austrittsdatum}}", description: "Letzter Arbeitstag (TT.MM.JJJJ)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Offboarding: Erinnerung offene Aufgaben
  //
  // Knopf "Erinnern" und taeglicher Lauf senden denselben Aufbau
  // (erinnerungsPayload). Die Stufe steckt in je einem Merker, weil
  // renderTemplate nicht vergleichen kann: ist_info (bald faellig),
  // ist_warnung (ueberfaellig), ist_eskalation (seit 3 Tagen und mehr
  // ueberfaellig). ist_ueberfaellig haengt an den Aufgaben, nicht an der Stufe.
  // Bewusst KEIN Satz, HR werde informiert — eine HR-Eskalation gibt es nicht.
  // =============================================
  {
    event: "offboarding-reminder",
    name: "Erinnerung: Offene Offboarding-Aufgaben",
    subject: "{{#ist_eskalation}}Dringend – {{/ist_eskalation}}Erinnerung: Offboarding-Aufgaben für {{abteilung}} ({{vorname}} {{nachname}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          {{#ist_info}}<div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Erinnerung</span>
          </div>{{/ist_info}}
          {{#ist_warnung}}<div style="display:inline-block;background-color:#ffedd5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#9a3412;font-weight:bold;font-size:14px;">Überfällig</span>
          </div>{{/ist_warnung}}
          {{#ist_eskalation}}<div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Dringend: überfällig</span>
          </div>{{/ist_eskalation}}
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Offene Offboarding-Aufgaben</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Für den Austritt von <strong>{{vorname}} {{nachname}}</strong> am {{austrittsdatum}} sind für Sie noch <strong>{{offene_aufgaben}}</strong> Aufgabe(n) offen (zuständig: {{abteilung}}):
          </p>
          {{aufgabenliste_html}}
          {{#ist_ueberfaellig}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 24px;">
            <tr><td style="background-color:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:12px 16px;">
              <p style="margin:0;color:#991b1b;font-size:14px;line-height:1.5;">{{ueberfaellige_aufgaben}} Aufgabe(n) sind überfällig, die älteste seit {{tage_ueberfaellig}} Tag(en). Bitte erledigen Sie sie umgehend oder geben Sie der Personalabteilung Bescheid.</p>
            </td></tr>
          </table>{{/ist_ueberfaellig}}
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#f59e0b;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Aufgaben öffnen und abhaken →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Der Link funktioniert ohne Anmeldung und ist bis {{ablaufdatum}} gültig.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `{{#ist_eskalation}}Dringend – {{/ist_eskalation}}Erinnerung: Offboarding-Aufgaben für {{abteilung}} ({{vorname}} {{nachname}})

Für den Austritt von {{vorname}} {{nachname}} am {{austrittsdatum}} sind für Sie noch {{offene_aufgaben}} Aufgabe(n) offen (zuständig: {{abteilung}}):

{{aufgabenliste}}
{{#ist_ueberfaellig}}
{{ueberfaellige_aufgaben}} Aufgabe(n) sind überfällig, die älteste seit {{tage_ueberfaellig}} Tag(en). Bitte erledigen Sie sie umgehend oder geben Sie der Personalabteilung Bescheid.
{{/ist_ueberfaellig}}
Aufgaben öffnen und abhaken: {{link}}
Der Link funktioniert ohne Anmeldung und ist bis {{ablaufdatum}} gültig.

CREDO HR-Portal`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{abteilung}}", description: "Zuständigkeit: Name der erinnerten Abteilung bzw. „Führungskraft“" },
      { key: "{{austrittsdatum}}", description: "Letzter Arbeitstag (TT.MM.JJJJ)" },
      { key: "{{offene_aufgaben}}", description: "Anzahl der offenen Aufgaben dieser Abteilung" },
      { key: "{{aufgabenliste}}", description: "Offene Aufgaben als Klartext, eine Zeile je Aufgabe („- Titel – fällig TT.MM.JJJJ“) – für den Textteil" },
      { key: "{{aufgabenliste_html}}", description: "Dieselben Aufgaben als HTML-Liste, bereits maskiert – für den HTML-Teil" },
      { key: "{{anzahl_aufgaben}}", description: "Anzahl der gelisteten (offenen) Aufgaben" },
      { key: "{{naechste_faelligkeit}}", description: "Früheste Fälligkeit der offenen Aufgaben (TT.MM.JJJJ, leer ohne Fälligkeit)" },
      { key: "{{ueberfaellige_aufgaben}}", description: "Anzahl der überfälligen Aufgaben (leer, wenn nichts überfällig ist)" },
      { key: "{{tage_ueberfaellig}}", description: "So viele Tage ist die älteste überfällige Aufgabe überfällig (leer, wenn nichts überfällig ist)" },
      { key: "{{ist_ueberfaellig}}", description: "„ja“, wenn mindestens eine Aufgabe überfällig ist, sonst leer (für {{#ist_ueberfaellig}}…{{/ist_ueberfaellig}})" },
      { key: "{{ist_info}}", description: "„ja“ bei der Stufe „Erinnerung“ (bald fällig), sonst leer" },
      { key: "{{ist_warnung}}", description: "„ja“ bei der Stufe „Überfällig“, sonst leer" },
      { key: "{{ist_eskalation}}", description: "„ja“ bei der Stufe „Dringend“ (seit 3 Tagen oder länger überfällig), sonst leer" },
      { key: "{{ist_fuehrungskraft}}", description: "„ja“, wenn die Mail an die Führungskraft geht, sonst leer" },
      { key: "{{link}}", description: "Link zu den Aufgaben (ohne Anmeldung)" },
      { key: "{{ablaufdatum}}", description: "Der Link ist gültig bis (TT.MM.JJJJ)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Offboarding: Vorgang abgeschlossen
  // =============================================
  {
    event: "offboarding-completed",
    name: "Offboarding abgeschlossen",
    subject: "Offboarding abgeschlossen: {{vorname}} {{nachname}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Abgeschlossen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Offboarding abgeschlossen</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Das Offboarding von <strong>{{vorname}} {{nachname}}</strong> wurde abgeschlossen.
          </p>
          {{#offene_aufgaben_beim_abschluss}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 16px;">
            <tr><td style="background-color:#fffbeb;border:1px solid #fcd34d;border-radius:8px;padding:12px 16px;">
              <p style="margin:0;color:#92400e;font-size:14px;line-height:1.5;">Hinweis: Beim Abschluss waren noch <strong>{{offene_aufgaben_beim_abschluss}}</strong> Aufgabe(n) der Checkliste offen. Bitte prüfen Sie im Vorgang, ob sie noch erledigt werden müssen.</p>
            </td></tr>
          </table>{{/offene_aufgaben_beim_abschluss}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Mitarbeiter</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorname}} {{nachname}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Austrittsdatum</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{austrittsdatum}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Einrichtung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Offboarding abgeschlossen: {{vorname}} {{nachname}}

Austrittsdatum: {{austrittsdatum}}
Einrichtung: {{einrichtung}}
{{#offene_aufgaben_beim_abschluss}}
Hinweis: Beim Abschluss waren noch {{offene_aufgaben_beim_abschluss}} Aufgabe(n) der Checkliste offen. Bitte prüfen Sie im Vorgang, ob sie noch erledigt werden müssen.
{{/offene_aufgaben_beim_abschluss}}
CREDO HR-Portal`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{austrittsdatum}}", description: "Austrittsdatum" },
      { key: "{{offene_aufgaben_beim_abschluss}}", description: "Anzahl offener Checklisten-Aufgaben beim Abschluss (leer, wenn alles erledigt ist; für den Bedingungsblock {{#offene_aufgaben_beim_abschluss}}…{{/offene_aufgaben_beim_abschluss}})" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Offboarding: Abteilung vollstaendig abgeschlossen
  //
  // Paket 1b: Die englischen Platzhalter {{employeeName}}, {{departmentName}}
  // und {{organizationName}} bleiben (sie kommen ueber den generischen
  // Durchreich in extractVariables an). Neu ist, WANN die Mail kommt: genau
  // einmal beim Uebergang auf "fertig" ueber den Link
  // (abteilungsaufgaben-uebergaenge.ts), nie beim Abhaken im Portal.
  // Der Text ist neutral formuliert, weil die Bestaetigung auch an die
  // Fuehrungskraft geht (VORGESETZTER): "Ihre Aufgaben (Führungskraft)" statt
  // "Aufgaben der Abteilung Führungskraft".
  // =============================================
  {
    event: "offboarding-department-completed",
    name: "Offboarding: Abteilung abgeschlossen (Bestaetigung)",
    subject: "Offboarding-Aufgaben erledigt: {{employeeName}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{organizationName}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Aufgaben erledigt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Alle Ihre Aufgaben sind erledigt</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Vielen Dank. Im Rahmen des Offboardings von <strong>{{employeeName}}</strong> sind alle Ihnen zugewiesenen Aufgaben (<strong>{{departmentName}}</strong>) als erledigt markiert.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Es sind keine weiteren Schritte Ihrerseits erforderlich. Diese E-Mail dient als Bestätigung.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Offboarding-Aufgaben erledigt: {{employeeName}}

Vielen Dank. Im Rahmen des Offboardings von {{employeeName}} sind alle Ihnen zugewiesenen Aufgaben ({{departmentName}}) erledigt.

Es sind keine weiteren Schritte Ihrerseits erforderlich.

CREDO HR-Portal`,
    variables: [
      { key: "{{employeeName}}", description: "Name des ausscheidenden Mitarbeiters" },
      { key: "{{departmentName}}", description: "Name der Abteilung bzw. „Führungskraft“" },
      { key: "{{organizationName}}", description: "Name der Einrichtung" },
      { key: "{{email}}", description: "E-Mail der Abteilungs-Kontaktperson (Empfaenger)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{anzahl_aufgaben}}", description: "Anzahl der erledigten Aufgaben dieser Abteilung" },
      { key: "{{ist_fuehrungskraft}}", description: "„ja“, wenn die Bestätigung an die Führungskraft geht, sonst leer" },
    ],
  },

  // =============================================
  // Exit-Interview: Einladung an ausscheidende:n Mitarbeiter:in
  // =============================================
  {
    event: "exit-interview-invited",
    name: "Exit-Interview: Einladung",
    subject: "Einladung zum Exit-Interview – {{einrichtung}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Ihre Meinung ist uns wichtig</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Anlaesslich Ihres Ausscheidens moechten wir Sie zu einem kurzen, vertraulichen Exit-Interview einladen. Ihre Rueckmeldung hilft uns, uns als Arbeitgeber weiterzuentwickeln.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Die Teilnahme ist freiwillig und Ihre Antworten werden vertraulich behandelt. Der Zugang ist <strong>bis zum {{ablaufdatum}}</strong> gültig.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Exit-Interview starten →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
            Falls der Button nicht funktioniert, kopieren Sie bitte diesen Link in Ihren Browser:
          </p>
          <p style="color:#2563eb;font-size:12px;word-break:break-all;margin:0 0 24px;">{{link}}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            © CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Einladung zum Exit-Interview

Anlaesslich Ihres Ausscheidens moechten wir Sie zu einem kurzen, vertraulichen Exit-Interview einladen.

Die Teilnahme ist freiwillig (gültig bis {{ablaufdatum}}):
{{link}}

Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters (Empfaenger)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Magic-Link zum Exit-Interview" },
      { key: "{{ablaufdatum}}", description: "Ablaufdatum des Links" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Neuer Vorgang angelegt
  // =============================================
  {
    event: "psi-created",
    name: "Verbeamtung: Vorgang angelegt",
    subject: "Verbeamtungsvorgang angelegt – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Verbeamtung gestartet</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Neuer Verbeamtungsvorgang</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Für <strong>{{mitarbeiter_name}}</strong> wurde ein Verbeamtungsvorgang (PSI) angelegt. Das Verfahren wird nun gemaess den festgelegten Phasen begleitet.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-transform:uppercase;font-weight:bold;">Vorgang</p>
              <p style="margin:0;color:#1a1a2e;font-size:15px;font-weight:bold;">{{vorgangsnummer}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Einrichtung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Neuer Verbeamtungsvorgang – {{vorgangsnummer}}

Für {{mitarbeiter_name}} wurde ein Verbeamtungsvorgang (PSI) angelegt.

Einrichtung: {{einrichtung}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Phase abgeschlossen
  // =============================================
  {
    event: "psi-phase-completed",
    name: "Verbeamtung: Phase abgeschlossen",
    subject: "Verbeamtung – Phase abgeschlossen: {{phaseName}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Phase abgeschlossen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">{{phaseName}}</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Verbeamtungsvorgang von <strong>{{mitarbeiter_name}}</strong> wurde die Phase <strong>{{phaseName}}</strong> abgeschlossen.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Verbeamtung – Phase abgeschlossen: {{phaseName}}

Vorgang: {{vorgangsnummer}}
Mitarbeiter: {{mitarbeiter_name}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{phaseName}}", description: "Bezeichnung der abgeschlossenen Phase" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Vorgang abgeschlossen (Beiratsentscheidung)
  // =============================================
  {
    event: "psi-completed",
    name: "Verbeamtung: Vorgang abgeschlossen",
    subject: "Verbeamtung abgeschlossen – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Abgeschlossen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Verbeamtungsvorgang abgeschlossen</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Der Verbeamtungsvorgang von <strong>{{mitarbeiter_name}}</strong> wurde mit einer Beiratsentscheidung abgeschlossen.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Entscheidung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{decisionType}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Verbeamtung abgeschlossen – {{vorgangsnummer}}

Der Verbeamtungsvorgang von {{mitarbeiter_name}} wurde abgeschlossen.
Entscheidung: {{decisionType}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{decisionType}}", description: "Art der Beiratsentscheidung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Beurteilung angefordert (an Gutachter:in)
  // =============================================
  {
    event: "psi-assessment-requested",
    name: "Verbeamtung: Beurteilung angefordert",
    subject: "Bitte um Beurteilung – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Beurteilung erbeten</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Rahmen des Verbeamtungsverfahrens von <strong>{{mitarbeiter_name}}</strong> bitten wir Sie um Ihre Beurteilung.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Bitte füllen Sie den Beurteilungsbogen über den nachstehenden Link aus. Der Zugang ist <strong>bis zum {{ablaufdatum}}</strong> gültig.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Beurteilung ausfüllen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
            Falls der Button nicht funktioniert, kopieren Sie bitte diesen Link:
          </p>
          <p style="color:#2563eb;font-size:12px;word-break:break-all;margin:0 0 24px;">{{link}}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Beurteilung erbeten – {{mitarbeiter_name}}

Im Rahmen des Verbeamtungsverfahrens bitten wir Sie um Ihre Beurteilung.

Bitte füllen Sie den Beurteilungsbogen aus (gültig bis {{ablaufdatum}}):
{{link}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des zu beurteilenden Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail der Gutachterin / des Gutachters (Empfaenger)" },
      { key: "{{recipientName}}", description: "Name der Gutachterin / des Gutachters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Magic-Link zum Beurteilungsbogen" },
      { key: "{{ablaufdatum}}", description: "Ablaufdatum des Links" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Beurteilung eingereicht (HR-Benachrichtigung)
  // =============================================
  {
    event: "psi-assessment-completed",
    name: "Verbeamtung: Beurteilung eingereicht",
    subject: "Beurteilung eingegangen – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Beurteilung eingegangen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Beurteilung eingereicht</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Die angeforderte Beurteilung im Verbeamtungsvorgang von <strong>{{mitarbeiter_name}}</strong> wurde eingereicht.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Beurteilung eingegangen – {{vorgangsnummer}}

Die angeforderte Beurteilung im Verbeamtungsvorgang von {{mitarbeiter_name}} wurde eingereicht.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des beurteilten Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{recipientName}}", description: "Name der Gutachterin / des Gutachters" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Beurteilung freigegeben (an Beschaeftigte:n)
  // =============================================
  {
    event: "psi-assessment-released",
    name: "Verbeamtung: Beurteilung freigegeben",
    subject: "Ihre Beurteilung liegt vor – bitte bestaetigen ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Ihre Beurteilung liegt vor</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Rahmen Ihres Verbeamtungsverfahrens wurde eine Beurteilung für Sie freigegeben. Bitte nehmen Sie diese zur Kenntnis und bestaetigen Sie den Erhalt.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Der Zugang ist <strong>bis zum {{ablaufdatum}}</strong> gültig.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Beurteilung ansehen &amp; bestaetigen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
            Falls der Button nicht funktioniert, kopieren Sie bitte diesen Link:
          </p>
          <p style="color:#2563eb;font-size:12px;word-break:break-all;margin:0 0 24px;">{{link}}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Ihre Beurteilung liegt vor – {{vorgangsnummer}}

Im Rahmen Ihres Verbeamtungsverfahrens wurde eine Beurteilung freigegeben. Bitte nehmen Sie diese zur Kenntnis und bestaetigen Sie den Erhalt (gültig bis {{ablaufdatum}}):
{{link}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters (Empfaenger)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Bestaetigungs-Link (ackLink)" },
      { key: "{{ablaufdatum}}", description: "Ablaufdatum des Links" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Beurteilung zur Kenntnis genommen (HR-Benachrichtigung)
  // =============================================
  {
    event: "psi-assessment-acknowledged",
    name: "Verbeamtung: Beurteilung zur Kenntnis genommen",
    subject: "Beurteilung bestaetigt – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Zur Kenntnis genommen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Beurteilung bestaetigt</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            <strong>{{mitarbeiter_name}}</strong> hat die freigegebene Beurteilung zur Kenntnis genommen und den Erhalt bestaetigt.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Beurteilung bestaetigt – {{vorgangsnummer}}

{{mitarbeiter_name}} hat die freigegebene Beurteilung zur Kenntnis genommen.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Beurteilung archiviert (HR-Benachrichtigung)
  // =============================================
  {
    event: "psi-assessment-archived",
    name: "Verbeamtung: Beurteilung archiviert",
    subject: "Beurteilung archiviert – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#e5e7eb;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#374151;font-weight:bold;font-size:14px;">Archiviert</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Beurteilung archiviert</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Die Beurteilung im Verbeamtungsvorgang von <strong>{{mitarbeiter_name}}</strong> wurde archiviert. Es sind keine weiteren Schritte erforderlich.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Beurteilung archiviert – {{vorgangsnummer}}

Die Beurteilung im Verbeamtungsvorgang von {{mitarbeiter_name}} wurde archiviert.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Verbeamtung / PSI: Fristen-Warnung (Sammelmail an HR)
  //
  // Nennt die einzelnen Hinweise. Vorher stand hier nur eine Zahl — die
  // zudem falsch beschriftet war: {{totalWarnings}} zaehlt HINWEISE, nicht
  // Vorgaenge (ein Vorgang kann mehrere haben). Die Liste kommt fertig
  // gebaut und maskiert aus src/lib/psi-fristen-mail.ts; die Vorlage setzt
  // sie nur ein. Markup im bisherigen Aufbau, die CI-Umfaerbung unten
  // (applyCredoCi) greift wie bei allen Vorlagen.
  // =============================================
  {
    event: "psi-deadline-warning",
    name: "Verbeamtung: Fristen-Warnung (HR-Sammelmail)",
    subject: "Verbeamtung: {{totalWarnings}} Frist(en) erfordern Aufmerksamkeit",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Fristen-Warnung</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Offene Fristen im Verbeamtungsverfahren</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im täglichen Fristen-Lauf wurden <strong>{{totalWarnings}}</strong> fristrelevante Hinweise in <strong>{{anzahl_vorgaenge}}</strong> Verbeamtungsvorgang/-vorgängen erkannt. Höchste Dringlichkeit: <strong>{{hoechste_dringlichkeit}}</strong>.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 16px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 12px;color:#6b7280;font-size:12px;">Überfällig: {{anzahl_ueberfaellig}} · Dringend: {{anzahl_dringend}} · Vorwarnung: {{anzahl_vorwarnung}}</p>
              {{warnungen_liste_html}}
            </td></tr>
          </table>
{{#weitere_warnungen}}
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 16px;">{{weitere_warnungen}}</p>
{{/weitere_warnungen}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Bitte prüfen Sie die betroffenen Vorgänge im HR-Portal und veranlassen Sie die erforderlichen Schritte.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Verbeamtung: Fristen-Warnung

Im täglichen Fristen-Lauf wurden {{totalWarnings}} fristrelevante Hinweise in {{anzahl_vorgaenge}} Vorgang/Vorgängen erkannt.
Höchste Dringlichkeit: {{hoechste_dringlichkeit}}
Überfällig: {{anzahl_ueberfaellig}} · Dringend: {{anzahl_dringend}} · Vorwarnung: {{anzahl_vorwarnung}}

{{warnungen_liste}}
{{#weitere_warnungen}}
{{weitere_warnungen}}
{{/weitere_warnungen}}

Bitte prüfen Sie die betroffenen Vorgänge im HR-Portal.

CREDO HR-Portal`,
    variables: [
      { key: "{{totalWarnings}}", description: "Anzahl der Hinweise (nicht der Vorgänge)" },
      { key: "{{anzahl_vorgaenge}}", description: "Anzahl der betroffenen Vorgänge" },
      { key: "{{hoechste_dringlichkeit}}", description: "Höchste Dringlichkeit (Überfällig/Dringend/Vorwarnung)" },
      { key: "{{anzahl_ueberfaellig}}", description: "Anzahl überfälliger Hinweise" },
      { key: "{{anzahl_dringend}}", description: "Anzahl dringender Hinweise" },
      { key: "{{anzahl_vorwarnung}}", description: "Anzahl der Vorwarnungen" },
      { key: "{{warnungen_liste_html}}", description: "Liste der Hinweise als <ul>, maskiert, mit Link in das Portal (HTML-Teil)" },
      { key: "{{warnungen_liste}}", description: "Liste der Hinweise, eine Zeile je Hinweis (Textteil)" },
      { key: "{{weitere_warnungen}}", description: "Satz zu nicht aufgeführten Hinweisen (ab 50); sonst leer" },
      { key: "{{#weitere_warnungen}}...{{/weitere_warnungen}}", description: "Block, der nur erscheint, wenn Hinweise weggelassen wurden" },
      { key: "{{topSeverity}}", description: "Höchste Dringlichkeit als Code (OVERDUE/URGENT/WARNING), für ältere Vorlagen" },
    ],
  },

  // =============================================
  // Elternzeit: Vorgang angelegt
  // =============================================
  {
    event: "elternzeit-angelegt",
    name: "Elternzeit: Vorgang angelegt",
    subject: "Elternzeit-Vorgang angelegt – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Elternzeit gestartet</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Neuer Elternzeit-Vorgang</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Für <strong>{{mitarbeiter_name}}</strong> wurde ein Elternzeit-Vorgang angelegt. Das Verfahren wird nun begleitet.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Einrichtung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Neuer Elternzeit-Vorgang – {{vorgangsnummer}}

Für {{mitarbeiter_name}} wurde ein Elternzeit-Vorgang angelegt.
Einrichtung: {{einrichtung}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: Antrag eingereicht (HR-Benachrichtigung)
  // =============================================
  {
    event: "elternzeit-antrag-eingereicht",
    name: "Elternzeit: Antrag eingereicht",
    subject: "Elternzeit-Antrag eingereicht – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Antrag eingereicht</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Elternzeit-Antrag eingegangen</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            <strong>{{mitarbeiter_name}}</strong> hat einen <strong>{{antragTyp}}en</strong> Elternzeit-Antrag eingereicht. Bitte pruefen Sie die Angaben im HR-Portal.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Elternzeit-Antrag eingereicht – {{vorgangsnummer}}

{{mitarbeiter_name}} hat einen {{antragTyp}}en Elternzeit-Antrag eingereicht.
Bitte pruefen Sie die Angaben im HR-Portal.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{antragTyp}}", description: "Art des Antrags (vorläufig / endgültig)" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: Antrags-Link versandt (an Antragsteller:in)
  // =============================================
  {
    event: "elternzeit-antrag-link-versandt",
    name: "Elternzeit: Antrags-Link versandt",
    subject: "Ihr Elternzeit-Antrag ({{antragTyp}}) – bitte ausfüllen",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Ihr Elternzeit-Antrag</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bitte füllen Sie Ihren <strong>{{antragTyp}}en</strong> Elternzeit-Antrag über den nachstehenden Link aus.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Der Zugang ist <strong>bis zum {{ablaufdatum}}</strong> gültig.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Antrag ausfüllen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
            Falls der Button nicht funktioniert, kopieren Sie bitte diesen Link:
          </p>
          <p style="color:#2563eb;font-size:12px;word-break:break-all;margin:0 0 24px;">{{link}}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Ihr Elternzeit-Antrag ({{antragTyp}})

Bitte füllen Sie Ihren {{antragTyp}}en Elternzeit-Antrag aus (gültig bis {{ablaufdatum}}):
{{link}}

Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.

CREDO HR-Portal`,
    variables: [
      { key: "{{email}}", description: "E-Mail des Empfaengers (recipientEmail)" },
      { key: "{{antragTyp}}", description: "Art des Antrags (vorläufig / endgültig)" },
      { key: "{{link}}", description: "Magic-Link zum Antragsformular" },
      { key: "{{ablaufdatum}}", description: "Ablaufdatum des Links" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: Leiter-Link versandt (an Einrichtungsleitung)
  // =============================================
  {
    event: "elternzeit-leiter-link-versandt",
    name: "Elternzeit: Leiter-Link versandt",
    subject: "Elternzeit – Stellungnahme der Einrichtungsleitung erbeten",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{organizationName}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Stellungnahme zur Elternzeit erbeten</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Rahmen eines Elternzeit-Vorgangs an Ihrer Einrichtung wird Ihre Stellungnahme als Einrichtungsleitung benoetigt.
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Bitte füllen Sie das Formular über den nachstehenden Link aus. Der Zugang ist <strong>bis zum {{ablaufdatum}}</strong> gültig.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#059669;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Stellungnahme abgeben →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 8px;">
            Falls der Button nicht funktioniert, kopieren Sie bitte diesen Link:
          </p>
          <p style="color:#2563eb;font-size:12px;word-break:break-all;margin:0 0 24px;">{{link}}</p>
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Stellungnahme zur Elternzeit erbeten

Im Rahmen eines Elternzeit-Vorgangs an Ihrer Einrichtung wird Ihre Stellungnahme als Einrichtungsleitung benoetigt.

Bitte füllen Sie das Formular aus (gültig bis {{ablaufdatum}}):
{{link}}

CREDO HR-Portal`,
    variables: [
      { key: "{{email}}", description: "E-Mail der Einrichtungsleitung (recipientEmail, Empfaenger)" },
      { key: "{{organizationName}}", description: "Name der Einrichtung" },
      { key: "{{link}}", description: "Magic-Link zum Leiter-Formular" },
      { key: "{{ablaufdatum}}", description: "Ablaufdatum des Links" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: Vorlaeufig genehmigt
  // =============================================
  {
    event: "elternzeit-vorl-genehmigt",
    name: "Elternzeit: Vorlaeufig genehmigt",
    subject: "Ihr Elternzeit-Antrag wurde vorlaeufig genehmigt ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Vorlaeufig genehmigt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Ihr Antrag wurde vorlaeufig genehmigt</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag {{mitarbeiter_name}}, Ihr Elternzeit-Antrag wurde <strong>vorlaeufig genehmigt</strong>. Die endgültige Bestaetigung erfolgt zu einem spaeteren Zeitpunkt.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Ihr Elternzeit-Antrag wurde vorlaeufig genehmigt – {{vorgangsnummer}}

Guten Tag {{mitarbeiter_name}}, Ihr Elternzeit-Antrag wurde vorlaeufig genehmigt. Die endgültige Bestaetigung erfolgt zu einem spaeteren Zeitpunkt.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters (Empfaenger)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: Endgueltig genehmigt
  // =============================================
  {
    event: "elternzeit-endg-genehmigt",
    name: "Elternzeit: Endgueltig genehmigt",
    subject: "Ihr Elternzeit-Antrag wurde genehmigt ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Genehmigt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Ihr Antrag wurde endgültig genehmigt</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag {{mitarbeiter_name}}, Ihr Elternzeit-Antrag wurde <strong>endgültig genehmigt</strong>. Die entsprechenden Unterlagen erhalten Sie gesondert.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Bei Fragen wenden Sie sich bitte an Ihre HR-Ansprechperson.<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Ihr Elternzeit-Antrag wurde genehmigt – {{vorgangsnummer}}

Guten Tag {{mitarbeiter_name}}, Ihr Elternzeit-Antrag wurde endgültig genehmigt. Die entsprechenden Unterlagen erhalten Sie gesondert.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters (Empfaenger)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: Vorlaeufig abgelehnt
  // =============================================
  {
    event: "elternzeit-vorl-abgelehnt",
    name: "Elternzeit: Vorlaeufig abgelehnt",
    subject: "Ihr Elternzeit-Antrag – Rueckmeldung ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Nicht genehmigt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Rueckmeldung zu Ihrem Elternzeit-Antrag</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag {{mitarbeiter_name}}, Ihr vorlaeufiger Elternzeit-Antrag konnte derzeit nicht genehmigt werden.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Begruendung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{ablehnungsgrund}}</p>
            </td></tr>
          </table>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bei Rueckfragen wenden Sie sich bitte an Ihre HR-Ansprechperson.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Rueckmeldung zu Ihrem Elternzeit-Antrag – {{vorgangsnummer}}

Guten Tag {{mitarbeiter_name}}, Ihr vorlaeufiger Elternzeit-Antrag konnte derzeit nicht genehmigt werden.

Begruendung: {{ablehnungsgrund}}

Bei Rueckfragen wenden Sie sich bitte an Ihre HR-Ansprechperson.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters (Empfaenger)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{ablehnungsgrund}}", description: "Begruendung der Ablehnung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: Endgueltig abgelehnt
  // =============================================
  {
    event: "elternzeit-endg-abgelehnt",
    name: "Elternzeit: Endgueltig abgelehnt",
    subject: "Ihr Elternzeit-Antrag – Rueckmeldung ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Nicht genehmigt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Rueckmeldung zu Ihrem Elternzeit-Antrag</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag {{mitarbeiter_name}}, Ihr endgültiger Elternzeit-Antrag konnte nicht genehmigt werden.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Begruendung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{ablehnungGrund}}</p>
            </td></tr>
          </table>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bei Rueckfragen wenden Sie sich bitte an Ihre HR-Ansprechperson.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Rueckmeldung zu Ihrem Elternzeit-Antrag – {{vorgangsnummer}}

Guten Tag {{mitarbeiter_name}}, Ihr endgültiger Elternzeit-Antrag konnte nicht genehmigt werden.

Begruendung: {{ablehnungGrund}}

Bei Rueckfragen wenden Sie sich bitte an Ihre HR-Ansprechperson.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters (Empfaenger)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{ablehnungGrund}}", description: "Begruendung der Ablehnung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: VBL-Information generiert (HR-Tracking)
  // =============================================
  {
    event: "elternzeit-vbl-generiert",
    name: "Elternzeit: VBL-Information generiert",
    subject: "Elternzeit: VBL-Information erstellt ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Dokument erstellt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">VBL-Information generiert</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Elternzeit-Vorgang <strong>{{vorgangsnummer}}</strong> wurde die VBL-Information als PDF generiert.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Elternzeit: VBL-Information erstellt – {{vorgangsnummer}}

Im Elternzeit-Vorgang {{vorgangsnummer}} wurde die VBL-Information als PDF generiert.

CREDO HR-Portal`,
    variables: [
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: AG-Bescheinigung generiert (HR-Tracking)
  // =============================================
  {
    event: "elternzeit-ag-bescheinigung-generiert",
    name: "Elternzeit: AG-Bescheinigung generiert",
    subject: "Elternzeit: AG-Bescheinigung erstellt ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Dokument erstellt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Arbeitgeber-Bescheinigung generiert</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Elternzeit-Vorgang <strong>{{vorgangsnummer}}</strong> wurde die Arbeitgeber-Bescheinigung als PDF generiert.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Elternzeit: AG-Bescheinigung erstellt – {{vorgangsnummer}}

Im Elternzeit-Vorgang {{vorgangsnummer}} wurde die Arbeitgeber-Bescheinigung als PDF generiert.

CREDO HR-Portal`,
    variables: [
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Elternzeit: BR-Detmold-Dokument generiert (HR-Tracking)
  // =============================================
  {
    event: "elternzeit-br-detmold-generiert",
    name: "Elternzeit: BR-Detmold-Dokument generiert",
    subject: "Elternzeit: BR-Detmold-Dokument erstellt ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Dokument erstellt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">BR-Detmold-Dokument generiert</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Elternzeit-Vorgang <strong>{{vorgangsnummer}}</strong> wurde das Dokument für die Bezirksregierung Detmold als PDF generiert.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Elternzeit: BR-Detmold-Dokument erstellt – {{vorgangsnummer}}

Im Elternzeit-Vorgang {{vorgangsnummer}} wurde das Dokument für die Bezirksregierung Detmold als PDF generiert.

CREDO HR-Portal`,
    variables: [
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{generiertAm}}", description: "Zeitpunkt der Generierung" },
    ],
  },

  // =============================================
  // Elternzeit: BR-Genehmigung eingegangen (HR-Tracking)
  // =============================================
  {
    event: "elternzeit-br-genehmigung-eingegangen",
    name: "Elternzeit: BR-Genehmigung eingegangen",
    subject: "Elternzeit: BR-Genehmigung eingegangen ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">BR-Genehmigung eingegangen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Genehmigung der Bezirksregierung</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Elternzeit-Vorgang <strong>{{vorgangsnummer}}</strong> ist die Genehmigung der Bezirksregierung eingegangen.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Aktenzeichen</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{aktenzeichen}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Elternzeit: BR-Genehmigung eingegangen – {{vorgangsnummer}}

Im Elternzeit-Vorgang {{vorgangsnummer}} ist die Genehmigung der Bezirksregierung eingegangen.
Aktenzeichen: {{aktenzeichen}}

CREDO HR-Portal`,
    variables: [
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{aktenzeichen}}", description: "Aktenzeichen der Bezirksregierung" },
      { key: "{{eingegangenAm}}", description: "Eingangsdatum der Genehmigung" },
    ],
  },

  // =============================================
  // Elternzeit: Frist eskaliert (HR-Eskalation)
  // =============================================
  {
    event: "elternzeit-frist-eskaliert",
    name: "Elternzeit: Frist eskaliert",
    subject: "Elternzeit-Frist eskaliert: {{bezeichnung}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Frist eskaliert</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">{{bezeichnung}}</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im Elternzeit-Vorgang <strong>{{vorgangsnummer}}</strong> ({{mitarbeiter_name}}) wurde eine Frist eskaliert. Bitte pruefen Sie den Vorgang im HR-Portal.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Dringlichkeit</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{severity}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Verbleibende Tage</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{verbleibendeTage}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Elternzeit-Frist eskaliert: {{bezeichnung}} – {{vorgangsnummer}}

Im Elternzeit-Vorgang {{vorgangsnummer}} ({{mitarbeiter_name}}) wurde eine Frist eskaliert.
Dringlichkeit: {{severity}}
Verbleibende Tage: {{verbleibendeTage}}

Bitte pruefen Sie den Vorgang im HR-Portal.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{bezeichnung}}", description: "Bezeichnung der eskalierten Frist" },
      { key: "{{severity}}", description: "Dringlichkeitsstufe" },
      { key: "{{verbleibendeTage}}", description: "Verbleibende Tage bis zur Frist" },
    ],
  },

  // =============================================
  // Mutterschutz: Vorgang angelegt
  // =============================================
  {
    event: "mutterschutz-angelegt",
    name: "Mutterschutz: Vorgang angelegt",
    subject: "Mutterschutz-Vorgang angelegt – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Mutterschutz gestartet</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Neuer Mutterschutz-Vorgang</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Für <strong>{{mitarbeiter_name}}</strong> wurde ein Mutterschutz-Vorgang angelegt. Das Verfahren wird nun begleitet.
          </p>
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{vorgangsnummer}}</p>
            </td></tr>
            <tr><td style="padding:0 16px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Einrichtung</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{einrichtung}}</p>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Neuer Mutterschutz-Vorgang – {{vorgangsnummer}}

Für {{mitarbeiter_name}} wurde ein Mutterschutz-Vorgang angelegt.
Einrichtung: {{einrichtung}}

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },

  // =============================================
  // Vertragsende: HR-Benachrichtigung (neuer Vorgang)
  // =============================================
  hrStatusNotification({
    event: "contract-end-created",
    name: "Neuer Vertragsende-Vorgang erstellt",
    subject: "Neuer Vertragsende-Vorgang: {{mitarbeiter_name}} ({{vorgangsnummer}})",
    badge: "Vertragsende",
    badgeBg: "#e0f3fb",
    badgeText: "#0a7ca6",
    heading: "Neuer Vertragsende-Vorgang",
    text: "Für <strong>{{mitarbeiter_name}}</strong> ({{einrichtung}}) wurde ein Vertragsende-Vorgang (<strong>{{vorgangsnummer}}</strong>) angelegt. Bitte entscheiden Sie im Portal über Übernahme (Vertragsverlängerung) oder Austritt (Offboarding).",
  }),

  // =============================================
  // Mutterschutz: Statuswechsel (HR-Benachrichtigungen)
  // =============================================
  hrStatusNotification({
    event: "mutterschutz-bad-beauftragt",
    name: "Mutterschutz: BAD beauftragt",
    subject: "Mutterschutz: BAD beauftragt – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    badge: "BAD beauftragt",
    badgeBg: "#dbeafe",
    badgeText: "#1e40af",
    heading: "Gefaehrdungsbeurteilung beauftragt",
    text: "Im Mutterschutz-Vorgang <strong>{{vorgangsnummer}}</strong> ({{mitarbeiter_name}}) wurde der Betriebsaerztliche Dienst (BAD) mit der Gefaehrdungsbeurteilung beauftragt.",
  }),
  hrStatusNotification({
    event: "mutterschutz-bad-abgeschlossen",
    name: "Mutterschutz: BAD abgeschlossen",
    subject: "Mutterschutz: BAD abgeschlossen – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    badge: "BAD abgeschlossen",
    badgeBg: "#d1fae5",
    badgeText: "#065f46",
    heading: "Gefaehrdungsbeurteilung abgeschlossen",
    text: "Im Mutterschutz-Vorgang <strong>{{vorgangsnummer}}</strong> ({{mitarbeiter_name}}) wurde die Gefaehrdungsbeurteilung durch den BAD abgeschlossen.",
  }),
  hrStatusNotification({
    event: "mutterschutz-aktiviert",
    name: "Mutterschutz: Aktiviert",
    subject: "Mutterschutz aktiv – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    badge: "Mutterschutz aktiv",
    badgeBg: "#dbeafe",
    badgeText: "#1e40af",
    heading: "Mutterschutz hat begonnen",
    text: "Der Mutterschutz im Vorgang <strong>{{vorgangsnummer}}</strong> ({{mitarbeiter_name}}) ist jetzt aktiv.",
  }),
  hrStatusNotification({
    event: "mutterschutz-beendet",
    name: "Mutterschutz: Beendet",
    subject: "Mutterschutz beendet – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    badge: "Beendet",
    badgeBg: "#e5e7eb",
    badgeText: "#374151",
    heading: "Mutterschutz-Vorgang beendet",
    text: "Der Mutterschutz-Vorgang <strong>{{vorgangsnummer}}</strong> ({{mitarbeiter_name}}) wurde beendet.",
  }),

  // =============================================
  // Elternzeit: Entscheidung der Einrichtungsleitung (HR-Benachrichtigungen)
  // =============================================
  hrStatusNotification({
    event: "elternzeit-leiter-genehmigt",
    name: "Elternzeit: Durch Leitung genehmigt",
    subject: "Elternzeit durch Leitung genehmigt – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    badge: "Genehmigt",
    badgeBg: "#d1fae5",
    badgeText: "#065f46",
    heading: "Genehmigung der Einrichtungsleitung",
    text: "Die Einrichtungsleitung ({{leiterName}}) hat den Elternzeit-Antrag im Vorgang <strong>{{vorgangsnummer}}</strong> ({{mitarbeiter_name}}) genehmigt.",
    extraVariables: [
      { key: "{{leiterName}}", description: "Name der Einrichtungsleitung" },
    ],
  }),
  hrStatusNotification({
    event: "elternzeit-leiter-abgelehnt",
    name: "Elternzeit: Durch Leitung abgelehnt",
    subject: "Elternzeit durch Leitung abgelehnt – {{mitarbeiter_name}} ({{vorgangsnummer}})",
    badge: "Abgelehnt",
    badgeBg: "#fee2e2",
    badgeText: "#991b1b",
    heading: "Ablehnung der Einrichtungsleitung",
    text: "Die Einrichtungsleitung ({{leiterName}}) hat den Elternzeit-Antrag im Vorgang <strong>{{vorgangsnummer}}</strong> ({{mitarbeiter_name}}) abgelehnt. Grund: {{ablehnungGrund}}",
    extraVariables: [
      { key: "{{leiterName}}", description: "Name der Einrichtungsleitung" },
      { key: "{{ablehnungGrund}}", description: "Begruendung der Ablehnung" },
    ],
  }),

  // =============================================
  // Starterpaket versandt (Onboarding-Abschluss, mit PDF-Anhang an MA)
  // =============================================
  {
    event: "onboarding-starter-packet-sent",
    name: "Starterpaket versandt (Onboarding-Abschluss)",
    subject: "Herzlich willkommen bei {{einrichtung}} – Ihr Starterpaket",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Herzlich willkommen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Willkommen im Team, {{vorname}}!</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            wir freuen uns sehr, Sie bei {{einrichtung}} begrüßen zu dürfen. Im Anhang dieser E-Mail finden Sie Ihr persönliches Starterpaket mit wichtigen Unterlagen rund um Ihren Start bei uns.
          </p>

          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-transform:uppercase;font-weight:bold;">Im Anhang ({{anzahlDokumente}})</p>
              <div style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{dokumentenliste_html}}</div>
            </td></tr>
          </table>

{{#nachricht}}
          <table cellpadding="0" cellspacing="0" style="width:100%;border-left:3px solid #FBC900;background-color:#fffbea;border-radius:4px;margin:0 0 24px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{nachricht_html}}</p>
            </td></tr>
          </table>
{{/nachricht}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bitte lesen Sie die Unterlagen in Ruhe durch und bewahren Sie sie auf. Bei Fragen ist Ihre HR-Ansprechperson gerne für Sie da.
          </p>

          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Mit freundlichen Grüßen<br>
            {{sachbearbeiter_name}}
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Vorgang: {{vorgangsnummer}}<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            &copy; CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Willkommen im Team, {{vorname}}!

wir freuen uns, Sie bei {{einrichtung}} begrüßen zu dürfen. Im Anhang dieser E-Mail finden Sie Ihr persönliches Starterpaket.

Im Anhang ({{anzahlDokumente}}):
{{dokumentenliste}}
{{#nachricht}}
{{nachricht}}
{{/nachricht}}
Bitte lesen Sie die Unterlagen in Ruhe durch und bewahren Sie sie auf.

Mit freundlichen Grüßen
{{sachbearbeiter_name}}

Vorgang: {{vorgangsnummer}}

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname des Mitarbeiters" },
      { key: "{{nachname}}", description: "Nachname des Mitarbeiters" },
      { key: "{{email}}", description: "E-Mail des Mitarbeiters" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{anzahlDokumente}}", description: "Anzahl der angehaengten Dokumente" },
      { key: "{{dokumentenliste}}", description: "Nummerierte Liste der Anhaenge (Textteil)" },
      { key: "{{dokumentenliste_html}}", description: "Liste der Anhaenge als <ol> (HTML-Teil)" },
      { key: "{{nachricht}}", description: "Persoenliche Nachricht aus dem Versand-Dialog (Textteil)" },
      { key: "{{nachricht_html}}", description: "Dieselbe Nachricht HTML-sicher, Umbrueche als <br>" },
      { key: "{{#nachricht}}...{{/nachricht}}", description: "Block, der nur erscheint, wenn eine Nachricht eingegeben wurde" },
      { key: "{{sachbearbeiter_name}}", description: "Wer versendet hat (Gruszformel)" },
    ],
  },

  // =============================================
  // Dokumentenpaket in den uebrigen drei Modulen (Phase 2)
  //
  // Aufbau bewusst gleich: dieselben Variablen, derselbe bedingte
  // Nachrichtenblock, je Modul ein eigenes Datum in einem eigenen bedingten
  // Block — fehlt das Datum im Vorgang, entfaellt der Satz, statt halb
  // dazustehen.
  // =============================================
  {
    event: "offboarding-documents-sent",
    name: "Unterlagen zum Austritt (Offboarding)",
    subject: "Ihre Unterlagen zum Austritt aus {{einrichtung}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#e5e7eb;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#374151;font-weight:bold;font-size:14px;">Unterlagen zum Austritt</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Guten Tag {{vorname}} {{nachname}},</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            im Anhang dieser E-Mail finden Sie die Unterlagen zu Ihrem Austritt aus {{einrichtung}}.{{#austrittsdatum}} Ihr Arbeitsverhältnis endet zum {{austrittsdatum}}.{{/austrittsdatum}}
          </p>

          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-transform:uppercase;font-weight:bold;">Im Anhang ({{anzahlDokumente}})</p>
              <div style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{dokumentenliste_html}}</div>
            </td></tr>
          </table>
{{#nachricht}}
          <table cellpadding="0" cellspacing="0" style="width:100%;border-left:3px solid #FBC900;background-color:#fffbea;border-radius:4px;margin:0 0 24px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{nachricht_html}}</p>
            </td></tr>
          </table>
{{/nachricht}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bitte bewahren Sie diese Unterlagen sorgfältig auf — die Bescheinigungen zur Sozialversicherung und für die Agentur für Arbeit brauchen Sie unter Umständen kurzfristig. Bei Rückfragen zu den Unterlagen wenden Sie sich gerne an uns.
          </p>

          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Mit freundlichen Grüßen<br>
            {{sachbearbeiter_name}}
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Vorgang: {{vorgangsnummer}}<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            &copy; CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Guten Tag {{vorname}} {{nachname}},

im Anhang dieser E-Mail finden Sie die Unterlagen zu Ihrem Austritt aus {{einrichtung}}.{{#austrittsdatum}} Ihr Arbeitsverhältnis endet zum {{austrittsdatum}}.{{/austrittsdatum}}

Im Anhang ({{anzahlDokumente}}):
{{dokumentenliste}}
{{#nachricht}}
{{nachricht}}
{{/nachricht}}
Bitte bewahren Sie diese Unterlagen sorgfältig auf — die Bescheinigungen zur Sozialversicherung und für die Agentur für Arbeit brauchen Sie unter Umständen kurzfristig.

Bei Rückfragen zu den Unterlagen wenden Sie sich gerne an uns.

Mit freundlichen Grüßen
{{sachbearbeiter_name}}

Vorgang: {{vorgangsnummer}}

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname der Person" },
      { key: "{{nachname}}", description: "Nachname der Person" },
      { key: "{{email}}", description: "E-Mail der Person" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{anzahlDokumente}}", description: "Anzahl der angehaengten Dokumente" },
      { key: "{{dokumentenliste}}", description: "Nummerierte Liste der Anhaenge (Textteil)" },
      { key: "{{dokumentenliste_html}}", description: "Liste der Anhaenge als <ol> (HTML-Teil)" },
      { key: "{{nachricht}}", description: "Persoenliche Nachricht aus dem Versand-Dialog (Textteil)" },
      { key: "{{nachricht_html}}", description: "Dieselbe Nachricht HTML-sicher, Umbrueche als <br>" },
      { key: "{{#nachricht}}...{{/nachricht}}", description: "Block, der nur bei eingegebener Nachricht erscheint" },
      { key: "{{austrittsdatum}}", description: "Datum aus dem Vorgang; leer, wenn keines hinterlegt ist" },
      { key: "{{#austrittsdatum}}...{{/austrittsdatum}}", description: "Block, der nur bei vorhandenem Datum erscheint" },
      { key: "{{sachbearbeiter_name}}", description: "Wer versendet hat (Gruszformel)" },
    ],
  },

  {
    event: "civil-service-documents-sent",
    name: "Unterlagen zur Verbeamtung",
    subject: "Unterlagen zu Ihrer Verbeamtung – {{einrichtung}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#dbeafe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#1e40af;font-weight:bold;font-size:14px;">Verbeamtungsverfahren</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Guten Tag {{vorname}} {{nachname}},</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            im Anhang dieser E-Mail finden Sie die Unterlagen zu Ihrem Verbeamtungsverfahren bei {{einrichtung}}.{{#probezeit_beginn}} Ihre Probezeit beginnt am {{probezeit_beginn}}.{{/probezeit_beginn}}
          </p>

          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-transform:uppercase;font-weight:bold;">Im Anhang ({{anzahlDokumente}})</p>
              <div style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{dokumentenliste_html}}</div>
            </td></tr>
          </table>
{{#nachricht}}
          <table cellpadding="0" cellspacing="0" style="width:100%;border-left:3px solid #FBC900;background-color:#fffbea;border-radius:4px;margin:0 0 24px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{nachricht_html}}</p>
            </td></tr>
          </table>
{{/nachricht}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bitte prüfen Sie die Unterlagen. Sofern Vordrucke auszufüllen oder zu unterschreiben sind, senden Sie diese bitte fristgerecht zurück. Bei Rückfragen wenden Sie sich gerne an uns.
          </p>

          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Mit freundlichen Grüßen<br>
            {{sachbearbeiter_name}}
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Vorgang: {{vorgangsnummer}}<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            &copy; CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Guten Tag {{vorname}} {{nachname}},

im Anhang dieser E-Mail finden Sie die Unterlagen zu Ihrem Verbeamtungsverfahren bei {{einrichtung}}.{{#probezeit_beginn}} Ihre Probezeit beginnt am {{probezeit_beginn}}.{{/probezeit_beginn}}

Im Anhang ({{anzahlDokumente}}):
{{dokumentenliste}}
{{#nachricht}}
{{nachricht}}
{{/nachricht}}
Bitte prüfen Sie die Unterlagen. Sofern Vordrucke auszufüllen oder zu unterschreiben sind, senden Sie diese bitte fristgerecht zurück.

Bei Rückfragen wenden Sie sich gerne an uns.

Mit freundlichen Grüßen
{{sachbearbeiter_name}}

Vorgang: {{vorgangsnummer}}

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname der Person" },
      { key: "{{nachname}}", description: "Nachname der Person" },
      { key: "{{email}}", description: "E-Mail der Person" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{anzahlDokumente}}", description: "Anzahl der angehaengten Dokumente" },
      { key: "{{dokumentenliste}}", description: "Nummerierte Liste der Anhaenge (Textteil)" },
      { key: "{{dokumentenliste_html}}", description: "Liste der Anhaenge als <ol> (HTML-Teil)" },
      { key: "{{nachricht}}", description: "Persoenliche Nachricht aus dem Versand-Dialog (Textteil)" },
      { key: "{{nachricht_html}}", description: "Dieselbe Nachricht HTML-sicher, Umbrueche als <br>" },
      { key: "{{#nachricht}}...{{/nachricht}}", description: "Block, der nur bei eingegebener Nachricht erscheint" },
      { key: "{{probezeit_beginn}}", description: "Datum aus dem Vorgang; leer, wenn keines hinterlegt ist" },
      { key: "{{#probezeit_beginn}}...{{/probezeit_beginn}}", description: "Block, der nur bei vorhandenem Datum erscheint" },
      { key: "{{sachbearbeiter_name}}", description: "Wer versendet hat (Gruszformel)" },
    ],
  },

  {
    event: "contract-renewal-documents-sent",
    name: "Unterlagen zur Vertragsverlaengerung",
    subject: "Ihre Vertragsverlängerung bei {{einrichtung}} – Unterlagen",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Vertragsverlängerung</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Guten Tag {{vorname}} {{nachname}},</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            wir freuen uns, dass Sie {{einrichtung}} erhalten bleiben. Im Anhang finden Sie die Unterlagen zu Ihrer Vertragsverlängerung.{{#vertragsende_neu}} Ihr Vertrag läuft nun bis zum {{vertragsende_neu}}.{{/vertragsende_neu}}
          </p>

          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-transform:uppercase;font-weight:bold;">Im Anhang ({{anzahlDokumente}})</p>
              <div style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{dokumentenliste_html}}</div>
            </td></tr>
          </table>
{{#nachricht}}
          <table cellpadding="0" cellspacing="0" style="width:100%;border-left:3px solid #FBC900;background-color:#fffbea;border-radius:4px;margin:0 0 24px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{nachricht_html}}</p>
            </td></tr>
          </table>
{{/nachricht}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bitte prüfen Sie die Unterlagen. Falls eine Ausfertigung unterschrieben zurückzusenden ist, finden Sie den Hinweis im jeweiligen Dokument. Bei Rückfragen wenden Sie sich gerne an uns.
          </p>

          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Mit freundlichen Grüßen<br>
            {{sachbearbeiter_name}}
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Vorgang: {{vorgangsnummer}}<br>
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            &copy; CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Guten Tag {{vorname}} {{nachname}},

wir freuen uns, dass Sie {{einrichtung}} erhalten bleiben. Im Anhang finden Sie die Unterlagen zu Ihrer Vertragsverlängerung.{{#vertragsende_neu}} Ihr Vertrag läuft nun bis zum {{vertragsende_neu}}.{{/vertragsende_neu}}

Im Anhang ({{anzahlDokumente}}):
{{dokumentenliste}}
{{#nachricht}}
{{nachricht}}
{{/nachricht}}
Bitte prüfen Sie die Unterlagen. Falls eine Ausfertigung unterschrieben zurückzusenden ist, finden Sie den Hinweis im jeweiligen Dokument.

Bei Rückfragen wenden Sie sich gerne an uns.

Mit freundlichen Grüßen
{{sachbearbeiter_name}}

Vorgang: {{vorgangsnummer}}

CREDO Gruppe – {{einrichtung}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname der Person" },
      { key: "{{nachname}}", description: "Nachname der Person" },
      { key: "{{email}}", description: "E-Mail der Person" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{anzahlDokumente}}", description: "Anzahl der angehaengten Dokumente" },
      { key: "{{dokumentenliste}}", description: "Nummerierte Liste der Anhaenge (Textteil)" },
      { key: "{{dokumentenliste_html}}", description: "Liste der Anhaenge als <ol> (HTML-Teil)" },
      { key: "{{nachricht}}", description: "Persoenliche Nachricht aus dem Versand-Dialog (Textteil)" },
      { key: "{{nachricht_html}}", description: "Dieselbe Nachricht HTML-sicher, Umbrueche als <br>" },
      { key: "{{#nachricht}}...{{/nachricht}}", description: "Block, der nur bei eingegebener Nachricht erscheint" },
      { key: "{{vertragsende_neu}}", description: "Datum aus dem Vorgang; leer, wenn keines hinterlegt ist" },
      { key: "{{#vertragsende_neu}}...{{/vertragsende_neu}}", description: "Block, der nur bei vorhandenem Datum erscheint" },
      { key: "{{sachbearbeiter_name}}", description: "Wer versendet hat (Gruszformel)" },
    ],
  },

  // =============================================
  // Befristete Nachweise: Fristerinnerung an HR
  //
  // Beide Vorlagen sind so gebaut, dass HR handeln kann, ohne erst das Portal
  // zu oeffnen: WER, WELCHES Papier, BIS WANN, WIE VIELE Tage — und was zu tun
  // ist. Der Link ist die Abkuerzung, nicht die Voraussetzung.
  //
  // `{{mitarbeiter_name}}` steht nur nach „für“ (auch als Label „Nachweis für“):
  // Ohne bekannten Namen setzt der Cron MITARBEITER_NEUTRAL ein, einen
  // Akkusativ („die neue Mitarbeiterin / den neuen Mitarbeiter“) — nach „von“
  // oder als Subjekt zerbraeche der Satz. Frueher stand dort die private
  // E-Mail-Adresse der Person im Betreff.
  //
  // Den neuen Nachweis holt HR ueber „Unterlagen nachfordern“ (Paket 4, Z3):
  // Im Onboarding kann HR selbst nichts hochladen, der fruehere Satz „dann
  // laden Sie diese als Nachweis hoch“ lief ins Leere. Die Erinnerung nennt
  // auch den Weg „Unbefristet“ (Z1, etwa die Niederlassungserlaubnis nach
  // einem befristeten Titel): Das Kennzeichen verdraengt jedes datierte
  // Dokument, der Lauf dokument-ablauf ueberspringt die Art dann. Der Satz
  // steht in `{{#nachforderung_moeglich}}`: Bei einem EXPIRED-Vorgang oder
  // offenem Fragebogen bietet das Portal die Nachforderung nicht an, dann
  // nennt `{{nachforderung_hinweis}}` den Grund und den Weg. Die Art im Satz
  // der Ablaufwarnung ist `{{dokument_typ}}` — der Lauf mahnt Aufenthaltstitel
  // UND Arbeitserlaubnis, und die Warnung endet nur mit einem Nachweis
  // DERSELBEN Art. Beide Vorlagen liegen in Produktion als gespeicherte
  // Zeilen — nach dem Deploy „Text auf Standard zurücksetzen“, sonst kommt
  // der neue Satz nicht an.
  // =============================================
  {
    event: "dokument-ablauf-warnung",
    name: "Befristeter Nachweis läuft ab (HR-Erinnerung)",
    subject: "Nachweis läuft ab: {{dokument_typ}} für {{mitarbeiter_name}} ({{dringlichkeit}})",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fff3c9;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#8a6d00;font-weight:bold;font-size:14px;">Fristerinnerung · {{dringlichkeit}}</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">{{dokument_typ}} für {{mitarbeiter_name}} läuft ab</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 20px;">
            der Nachweis <strong>{{dokument_typ}}</strong> für <strong>{{mitarbeiter_name}}</strong> gilt nur noch bis zum <strong>{{gueltig_bis}}</strong> — das sind noch <strong>{{tage_verbleibend}} Tage</strong>.
          </p>

          <!-- Daten -->
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 22px;">
            <tr><td style="padding:16px 18px;">
              <p style="margin:0 0 10px;color:#6b7280;font-size:12px;">Nachweis für</p>
              <p style="margin:0 0 16px;color:#374151;font-size:14px;">{{mitarbeiter_name}} · {{mitarbeiter_email}}<br>{{einrichtung}} · Vorgang {{vorgangsnummer}}</p>
              <p style="margin:0 0 10px;color:#6b7280;font-size:12px;">Dokument</p>
              <p style="margin:0 0 16px;color:#374151;font-size:14px;">{{dokument_typ}}<br><span style="color:#6b7280;font-size:13px;">{{dokument_datei}}</span></p>
              <p style="margin:0 0 10px;color:#6b7280;font-size:12px;">Frist</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{frist_text}}</p>
            </td></tr>
          </table>

          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Bitte stoßen Sie die Verlängerung jetzt an. Den Antrag stellt die beschäftigte Person selbst bei der Ausländerbehörde; von der Terminvergabe bis zum neuen Titel vergehen regelmäßig Wochen bis Monate.{{#nachforderung_moeglich}} Den neuen Nachweis fordern Sie anschließend im Vorgang über „Unterlagen nachfordern“ an; sobald Sie ihn <strong>mit seinem Ablaufdatum</strong> oder – etwa bei einer Niederlassungserlaubnis – als <strong>„Unbefristet“</strong> annehmen, endet diese Erinnerung.{{/nachforderung_moeglich}}{{#nachforderung_gesperrt}} {{nachforderung_hinweis}}{{/nachforderung_gesperrt}}
          </p>

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Vorgang im Portal öffnen →
              </a>
            </td></tr>
          </table>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Diese Erinnerung wiederholt sich in kürzer werdenden Abständen, je näher der Ablauf rückt (ab 90 Tagen monatlich, ab 42 Tagen alle zwei Wochen, ab 14 Tagen alle drei Tage). Sie endet, sobald ein Nachweis mit späterer Frist oder ein unbefristeter Nachweis im Vorgang liegt.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
          <p style="margin:0;color:#bbbbbb;font-size:11px;text-align:center;">{{einrichtung}}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Fristerinnerung ({{dringlichkeit}}) – {{dokument_typ}} für {{mitarbeiter_name}} läuft ab

Der Nachweis {{dokument_typ}} für {{mitarbeiter_name}} gilt nur noch bis zum {{gueltig_bis}} — das sind noch {{tage_verbleibend}} Tage.

Nachweis für: {{mitarbeiter_name}} · {{mitarbeiter_email}}
              {{einrichtung}} · Vorgang {{vorgangsnummer}}
Dokument:     {{dokument_typ}} ({{dokument_datei}})
Frist:        {{frist_text}}

Bitte stoßen Sie die Verlängerung jetzt an. Den Antrag stellt die beschäftigte Person selbst bei der Ausländerbehörde; von der Terminvergabe bis zum neuen Titel vergehen regelmäßig Wochen bis Monate.{{#nachforderung_moeglich}} Den neuen Nachweis fordern Sie anschließend im Vorgang über „Unterlagen nachfordern“ an; sobald Sie ihn mit seinem Ablaufdatum oder – etwa bei einer Niederlassungserlaubnis – als „Unbefristet“ annehmen, endet diese Erinnerung.{{/nachforderung_moeglich}}{{#nachforderung_gesperrt}} {{nachforderung_hinweis}}{{/nachforderung_gesperrt}}

Vorgang im Portal: {{portalLink}}

Diese Erinnerung wiederholt sich in kürzer werdenden Abständen, je näher der Ablauf rückt (ab 90 Tagen monatlich, ab 42 Tagen alle zwei Wochen, ab 14 Tagen alle drei Tage). Sie endet, sobald ein Nachweis mit späterer Frist oder ein unbefristeter Nachweis im Vorgang liegt.

CREDO Gruppe – Freie Evangelische Schulen
{{einrichtung}}`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Vollständiger Name der beschäftigten Person; ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (Akkusativ, daher nur nach „für“ einsetzen)" },
      { key: "{{mitarbeiter_email}}", description: "E-Mail der beschäftigten Person (nur zur Anzeige, NICHT als Empfänger gedacht)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{dokument_typ}}", description: "Art des Nachweises (z.B. Aufenthaltstitel)" },
      { key: "{{dokument_datei}}", description: "Bezeichnung des Nachweises ohne Dateinamen (z.B. „hochgeladen am 14.09.2026“)" },
      { key: "{{gueltig_bis}}", description: "Ablaufdatum des Nachweises (TT.MM.JJJJ)" },
      { key: "{{tage_verbleibend}}", description: "Verbleibende Kalendertage bis zum Ablauf" },
      { key: "{{frist_text}}", description: "Fertiger Satz zur Frist (z.B. „Läuft in 42 Tagen ab (20.10.2026)“)" },
      { key: "{{dringlichkeit}}", description: "Ampel-Stufe (Beobachten/Warnung/Kritisch)" },
      { key: "{{portalLink}}", description: "Link zur Vorgangs-Detailseite im Portal" },
      { key: "{{nachforderung_moeglich}}", description: "„ja“, wenn sich der Nachweis im Vorgang über „Unterlagen nachfordern“ anfordern lässt; sonst leer (Bedingungsblock)" },
      { key: "{{nachforderung_gesperrt}}", description: "„ja“, wenn das Portal die Nachforderung für diesen Vorgang nicht anbietet (Vorgang abgelaufen, Fragebogen offen); sonst leer (Bedingungsblock)" },
      { key: "{{nachforderung_hinweis}}", description: "Nur bei gesperrter Nachforderung: fertiger Satz mit Grund und Weg (z. B. „Die Person hat ihren Personalfragebogen noch nicht abgesendet …“)" },
    ],
  },

  {
    event: "dokument-abgelaufen",
    name: "Befristeter Nachweis ist abgelaufen (HR-Warnung)",
    subject: "ABGELAUFEN: {{dokument_typ}} für {{mitarbeiter_name}} (seit {{tage_ueberfaellig}} Tagen)",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#f7c9c9;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#7a0c12;font-weight:bold;font-size:14px;">Nachweis abgelaufen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:19px;margin:0 0 16px;">{{dokument_typ}} für {{mitarbeiter_name}} ist abgelaufen</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 20px;">
            der Nachweis <strong>{{dokument_typ}}</strong> für <strong>{{mitarbeiter_name}}</strong> galt bis zum <strong>{{gueltig_bis}}</strong> und ist seit <strong>{{tage_ueberfaellig}} Tagen</strong> abgelaufen. Ein gültiger Nachfolge-Nachweis liegt im Portal nicht vor.
          </p>

          <!-- Daten -->
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 22px;">
            <tr><td style="padding:16px 18px;">
              <p style="margin:0 0 10px;color:#6b7280;font-size:12px;">Nachweis für</p>
              <p style="margin:0 0 16px;color:#374151;font-size:14px;">{{mitarbeiter_name}} · {{mitarbeiter_email}}<br>{{einrichtung}} · Vorgang {{vorgangsnummer}}</p>
              <p style="margin:0 0 10px;color:#6b7280;font-size:12px;">Dokument</p>
              <p style="margin:0 0 16px;color:#374151;font-size:14px;">{{dokument_typ}}<br><span style="color:#6b7280;font-size:13px;">{{dokument_datei}}</span></p>
              <p style="margin:0 0 10px;color:#6b7280;font-size:12px;">Frist</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{frist_text}}</p>
            </td></tr>
          </table>

          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Bitte klären Sie <strong>umgehend</strong>, ob eine Verlängerung beantragt wurde: Wurde der Antrag rechtzeitig gestellt, gilt der bisherige Titel mit einer <strong>Fiktionsbescheinigung</strong> fort (§ 81 Abs. 4 AufenthG){{#nachforderung_moeglich}} — dann fordern Sie diese im Vorgang über „Unterlagen nachfordern“ an; sobald Sie sie als {{dokument_typ}} mit ihrem Ablaufdatum annehmen, endet die Warnung{{/nachforderung_moeglich}}.{{#nachforderung_gesperrt}} {{nachforderung_hinweis}}{{/nachforderung_gesperrt}} Liegt nichts vor, ist die Beschäftigung zu prüfen: Sie ist für den Arbeitgeber eine Ordnungswidrigkeit (§ 404 SGB III) und kann eine Straftat sein (§ 98 AufenthG).
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 22px;">
            Das Portal sperrt nichts. Der Nachweis ist auf „Abgelaufen“ gesetzt und der Vorgang rot markiert — die Bewertung und die Entscheidung bleiben bei Ihnen.
          </p>

          <!-- Button -->
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#575756;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 30px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Vorgang im Portal öffnen →
              </a>
            </td></tr>
          </table>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 18px;">
          <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0;">
            Diese Warnung wiederholt sich alle drei Tage und endet 180 Tage nach dem Ablauf. Die Markierung im Portal bleibt danach bestehen.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:18px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;text-align:center;line-height:1.5;">
            <strong style="color:#575756;">CREDO Gruppe</strong> – Freie Evangelische Schulen<br>lebensnah · wegweisend · christlich
          </p>
          <p style="margin:0;color:#bbbbbb;font-size:11px;text-align:center;">{{einrichtung}}</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `ABGELAUFEN – {{dokument_typ}} für {{mitarbeiter_name}}

Der Nachweis {{dokument_typ}} für {{mitarbeiter_name}} galt bis zum {{gueltig_bis}} und ist seit {{tage_ueberfaellig}} Tagen abgelaufen. Ein gültiger Nachfolge-Nachweis liegt im Portal nicht vor.

Nachweis für: {{mitarbeiter_name}} · {{mitarbeiter_email}}
              {{einrichtung}} · Vorgang {{vorgangsnummer}}
Dokument:     {{dokument_typ}} ({{dokument_datei}})
Frist:        {{frist_text}}

Bitte klären Sie umgehend, ob eine Verlängerung beantragt wurde: Wurde der Antrag rechtzeitig gestellt, gilt der bisherige Titel mit einer Fiktionsbescheinigung fort (§ 81 Abs. 4 AufenthG){{#nachforderung_moeglich}} — dann fordern Sie diese im Vorgang über „Unterlagen nachfordern“ an; sobald Sie sie als {{dokument_typ}} mit ihrem Ablaufdatum annehmen, endet die Warnung{{/nachforderung_moeglich}}.{{#nachforderung_gesperrt}} {{nachforderung_hinweis}}{{/nachforderung_gesperrt}} Liegt nichts vor, ist die Beschäftigung zu prüfen: Sie ist für den Arbeitgeber eine Ordnungswidrigkeit (§ 404 SGB III) und kann eine Straftat sein (§ 98 AufenthG).

Das Portal sperrt nichts. Der Nachweis ist auf "Abgelaufen" gesetzt und der Vorgang rot markiert — die Bewertung und die Entscheidung bleiben bei Ihnen.

Vorgang im Portal: {{portalLink}}

Diese Warnung wiederholt sich alle drei Tage und endet 180 Tage nach dem Ablauf. Die Markierung im Portal bleibt danach bestehen.

CREDO Gruppe – Freie Evangelische Schulen
{{einrichtung}}`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Vollständiger Name der beschäftigten Person; ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (Akkusativ, daher nur nach „für“ einsetzen)" },
      { key: "{{mitarbeiter_email}}", description: "E-Mail der beschäftigten Person (nur zur Anzeige, NICHT als Empfänger gedacht)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
      { key: "{{dokument_typ}}", description: "Art des Nachweises (z.B. Aufenthaltstitel)" },
      { key: "{{dokument_datei}}", description: "Bezeichnung des Nachweises ohne Dateinamen (z.B. „hochgeladen am 14.09.2026“)" },
      { key: "{{gueltig_bis}}", description: "Ablaufdatum des Nachweises (TT.MM.JJJJ)" },
      { key: "{{tage_ueberfaellig}}", description: "Kalendertage seit dem Ablauf" },
      { key: "{{frist_text}}", description: "Fertiger Satz zur Frist (z.B. „Abgelaufen seit 7 Tagen (01.09.2026)“)" },
      { key: "{{portalLink}}", description: "Link zur Vorgangs-Detailseite im Portal" },
      { key: "{{nachforderung_moeglich}}", description: "„ja“, wenn sich der Nachweis im Vorgang über „Unterlagen nachfordern“ anfordern lässt; sonst leer (Bedingungsblock)" },
      { key: "{{nachforderung_gesperrt}}", description: "„ja“, wenn das Portal die Nachforderung für diesen Vorgang nicht anbietet (Vorgang abgelaufen, Fragebogen offen); sonst leer (Bedingungsblock)" },
      { key: "{{nachforderung_hinweis}}", description: "Nur bei gesperrter Nachforderung: fertiger Satz mit Grund und Weg (z. B. „Die Person hat ihren Personalfragebogen noch nicht abgesendet …“)" },
    ],
  },

  // =============================================
  // Unterlagen nachfordern (Paket 4)
  //
  // Drei Mails an die Person, zwei an HR. Die Payloads baut
  // src/lib/unterlagen-mail.ts; dort stehen auch die Regeln. Fuer die Texte
  // gilt zusaetzlich:
  //   - Kein Betreff nennt eine Unterlage, eine Begruendung, die Nachricht
  //     oder den Link: Das Versandprotokoll haelt Betreffzeilen 90 Tage fest.
  //     Der Editor weist solche Betreffzeilen ab (betreffOhne in events.ts).
  //   - Sensible Unterlagen stehen in der Liste nur neutral („Eine
  //     vertrauliche Unterlage – …“), bei einer Zurueckweisung fehlen Name
  //     und Begruendung ganz — deshalb stehen beide in eigenen Bloecken.
  //   - Die Mails an die Person nennen EIN Datum, die Frist. Das Linkende
  //     erscheint nur, wenn die Frist schon verstrichen ist
  //     ({{#frist_verstrichen}}); vorher hielte man es fuer die Frist.
  //   - „Bitte senden Sie Unterlagen nicht per E-Mail“: Die Antwortadresse ist
  //     das HR-Postfach, ein Anhang landete dort unverschluesselt und
  //     ausserhalb des Portals.
  //   - {{#mit_details}}/{{#ohne_details}} stehen schon jetzt in den Vorlagen,
  //     obwohl Stufe 1 immer Details zeigt: Eine gespeicherte Vorlage
  //     verdraengt den Standardtext vollstaendig, der Mutterschutz (Stufe 2)
  //     bekaeme sonst die Liste nie los.
  //   - Bloecke sind nie verschachtelt — renderTemplate loest einen inneren
  //     Block nicht auf.
  //   - {{mitarbeiter_name}} steht in den HR-Mails nur nach „für“ (ohne Namen
  //     „die neue Mitarbeiterin / den neuen Mitarbeiter“, Akkusativ).
  // =============================================
  {
    event: "unterlagen-angefordert",
    name: "Unterlagen angefordert",
    subject:
      "{{#ist_ergaenzung}}Ergänzung: {{/ist_ergaenzung}}Unterlagen zu Ihrem Vorgang{{vorgang_zusatz}} – {{einrichtung}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">{{einrichtung}}</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">Personalabteilung</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Unterlagen angefordert</span>
          </div>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag{{#vorname}} {{vorname}}{{/vorname}}{{#nachname}} {{nachname}}{{/nachname}},
          </p>
          {{#mit_details}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 12px;">
            für Ihren Vorgang bei {{einrichtung}} benötigt die Personalabteilung noch folgende Unterlagen von Ihnen:
          </p>{{/mit_details}}
          {{unterlagenliste_html}}
          {{#ohne_details}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            für Ihren Vorgang bei {{einrichtung}} benötigt die Personalabteilung noch Unterlagen von Ihnen. Welche, sehen Sie nach dem Öffnen des Links.
          </p>{{/ohne_details}}
          {{#ist_ergaenzung}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Die Personalabteilung hat ihre Anforderung um weitere Unterlagen ergänzt. Unterlagen, die Sie bereits übermittelt haben, müssen Sie nicht noch einmal hochladen.
          </p>{{/ist_ergaenzung}}
          {{#ist_fristaenderung}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Die Personalabteilung hat die Frist für Ihre Unterlagen geändert. Es gilt die unten genannte Frist.
          </p>{{/ist_fristaenderung}}
          {{#ist_erneut}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Sie erhalten Ihren persönlichen Link hier noch einmal. Bitte verwenden Sie den Link aus dieser E-Mail.
          </p>{{/ist_erneut}}
          {{#ist_nachgeholt}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Unsere letzte E-Mail hat Sie möglicherweise nicht erreicht. Deshalb erhalten Sie Ihren persönlichen Link hier noch einmal.
          </p>{{/ist_nachgeholt}}
{{#nachricht}}
          <table cellpadding="0" cellspacing="0" style="width:100%;border-left:3px solid #FBC900;background-color:#fffbea;border-radius:4px;margin:0 0 24px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0 0 6px;color:#6b7280;font-size:12px;">Nachricht der Personalabteilung</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{nachricht_html}}</p>
            </td></tr>
          </table>
{{/nachricht}}
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 22px;">
            <tr><td style="background-color:#f9fafb;border-left:4px solid #575756;padding:13px 16px;">
              <p style="margin:0;color:#2d2d2d;font-size:14px;line-height:1.6;"><strong>Frist:</strong> {{frist_lang}}{{#frist_verstrichen}}<br><span style="color:#92400e;">Die Frist ist abgelaufen. Sie können die Unterlagen noch bis zum {{link_gueltig_bis}} hochladen.</span>{{/frist_verstrichen}}</p>
            </td></tr>
          </table>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Unterlagen hochladen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:12px;line-height:1.5;margin:0 0 6px;">
            Falls der Knopf nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:
          </p>
          <p style="margin:0 0 24px;"><a href="{{link}}" style="color:#2563eb;font-size:12px;word-break:break-all;text-decoration:underline;">{{link}}</a></p>
          {{#original_erforderlich}}<p style="color:#92400e;font-size:14px;line-height:1.6;margin:0 0 16px;">
            Bei Unterlagen mit dem Zusatz „bitte zusätzlich das unterschriebene Original abgeben“ genügt der Scan allein nicht: Bitte geben Sie das unterschriebene Original zusätzlich bei der Personalabteilung ab.
          </p>{{/original_erforderlich}}
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Erlaubt sind PDF, JPG, PNG und WebP mit höchstens 9,5 MB je Datei. Zu einer Unterlage können Sie mehrere Dateien hochladen, etwa Vorder- und Rückseite. Erst mit „Unterlagen übermitteln“ erreichen die Dateien die Personalabteilung.
          </p>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Bitte senden Sie Unterlagen nicht per E-Mail, sondern nur über den Link. Der Link ist persönlich, bitte nicht weiterleiten. Bei Fragen wenden Sie sich bitte an die Personalabteilung.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            {{#vorgangsnummer}}Vorgang {{vorgangsnummer}} · {{/vorgangsnummer}}Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Guten Tag{{#vorname}} {{vorname}}{{/vorname}}{{#nachname}} {{nachname}}{{/nachname}},

{{#mit_details}}für Ihren Vorgang bei {{einrichtung}} benötigt die Personalabteilung noch folgende Unterlagen von Ihnen:

{{unterlagenliste}}
{{/mit_details}}{{#ohne_details}}für Ihren Vorgang bei {{einrichtung}} benötigt die Personalabteilung noch Unterlagen von Ihnen. Welche, sehen Sie nach dem Öffnen des Links.
{{/ohne_details}}{{#ist_ergaenzung}}
Die Personalabteilung hat ihre Anforderung um weitere Unterlagen ergänzt. Unterlagen, die Sie bereits übermittelt haben, müssen Sie nicht noch einmal hochladen.
{{/ist_ergaenzung}}{{#ist_fristaenderung}}
Die Personalabteilung hat die Frist für Ihre Unterlagen geändert. Es gilt die unten genannte Frist.
{{/ist_fristaenderung}}{{#ist_erneut}}
Sie erhalten Ihren persönlichen Link hier noch einmal. Bitte verwenden Sie den Link aus dieser E-Mail.
{{/ist_erneut}}{{#ist_nachgeholt}}
Unsere letzte E-Mail hat Sie möglicherweise nicht erreicht. Deshalb erhalten Sie Ihren persönlichen Link hier noch einmal.
{{/ist_nachgeholt}}{{#nachricht}}
Nachricht der Personalabteilung:
{{nachricht}}
{{/nachricht}}
Frist: {{frist_lang}}{{#frist_verstrichen}}
Die Frist ist abgelaufen. Sie können die Unterlagen noch bis zum {{link_gueltig_bis}} hochladen.{{/frist_verstrichen}}

Unterlagen hochladen:
{{link}}
{{#original_erforderlich}}
Bei Unterlagen mit dem Zusatz „bitte zusätzlich das unterschriebene Original abgeben“ genügt der Scan allein nicht: Bitte geben Sie das unterschriebene Original zusätzlich bei der Personalabteilung ab.
{{/original_erforderlich}}
Erlaubt sind PDF, JPG, PNG und WebP mit höchstens 9,5 MB je Datei. Zu einer Unterlage können Sie mehrere Dateien hochladen, etwa Vorder- und Rückseite. Erst mit „Unterlagen übermitteln“ erreichen die Dateien die Personalabteilung.

Bitte senden Sie Unterlagen nicht per E-Mail, sondern nur über den Link. Der Link ist persönlich, bitte nicht weiterleiten. Bei Fragen wenden Sie sich bitte an die Personalabteilung.

{{einrichtung}} – Personalabteilung{{#vorgangsnummer}}
Vorgang {{vorgangsnummer}}{{/vorgangsnummer}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname der Person (kann leer sein)" },
      { key: "{{nachname}}", description: "Nachname der Person (kann leer sein)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (leer, wenn der Vorgang keine hat oder die Mail ohne Details geht)" },
      { key: "{{vorgang_zusatz}}", description: "Leerzeichen plus Vorgangsnummer, sonst leer – für den Betreff („Vorgang{{vorgang_zusatz}}“), damit ohne Nummer kein doppeltes Leerzeichen entsteht" },
      { key: "{{link}}", description: "Persönlicher Upload-Link dieser Mail – nie in den Betreff (das Portal weist das ab)" },
      { key: "{{frist}}", description: "Frist (TT.MM.JJJJ)" },
      { key: "{{frist_lang}}", description: "Frist mit Wochentag („Freitag, 25.09.2026“)" },
      { key: "{{frist_verstrichen}}", description: "„ja“, wenn die Frist schon abgelaufen ist, sonst leer (für {{#frist_verstrichen}}…{{/frist_verstrichen}})" },
      { key: "{{link_gueltig_bis}}", description: "Bis wann der Link noch trägt (TT.MM.JJJJ) – nur gesetzt, wenn die Frist verstrichen ist" },
      { key: "{{unterlagenliste}}", description: "Offene Unterlagen als Klartext, eine Zeile je Unterlage, Hinweis eingerückt darunter – für den Textteil; nie in den Betreff" },
      { key: "{{unterlagenliste_html}}", description: "Dieselben Unterlagen als HTML-Liste, bereits maskiert – für den HTML-Teil. Vertrauliche Unterlagen erscheinen nur als „Eine vertrauliche Unterlage“" },
      { key: "{{anzahl_unterlagen}}", description: "Anzahl der offenen Unterlagen" },
      { key: "{{original_erforderlich}}", description: "„ja“, wenn mindestens eine Unterlage zusätzlich im Original abzugeben ist, sonst leer" },
      { key: "{{nachricht}}", description: "Nachricht der Personalabteilung (Textteil); nie in den Betreff" },
      { key: "{{nachricht_html}}", description: "Dieselbe Nachricht HTML-sicher, Umbrüche als <br>" },
      { key: "{{#nachricht}}...{{/nachricht}}", description: "Block, der nur bei eingegebener Nachricht erscheint" },
      { key: "{{ist_erstmalig}}", description: "„ja“ bei der ersten Anforderung, sonst leer" },
      { key: "{{ist_ergaenzung}}", description: "„ja“, wenn die Personalabteilung weitere Unterlagen ergänzt hat, sonst leer" },
      { key: "{{ist_erneut}}", description: "„ja“, wenn der Link erneut gesendet wird, sonst leer" },
      { key: "{{ist_fristaenderung}}", description: "„ja“, wenn die Frist geändert wurde, sonst leer" },
      { key: "{{ist_nachgeholt}}", description: "„ja“, wenn der tägliche Lauf eine gescheiterte Mail nachholt, sonst leer (dann ist keiner der anderen Anlässe gesetzt)" },
      { key: "{{mit_details}}", description: "„ja“, wenn die Mail Unterlagen und Vorgangsnummer nennen darf (Stufe 1: immer)" },
      { key: "{{ohne_details}}", description: "„ja“, wenn sie es nicht darf (Stufe 2, Mutterschutz), sonst leer" },
      { key: "{{email}}", description: "Adresse der Nachforderung – die Mail geht nur dorthin, An, Cc und Bcc dieser Vorlage wirken nicht" },
    ],
  },

  {
    event: "unterlagen-erinnerung",
    name: "Erinnerung: Unterlagen",
    subject:
      "{{#ist_fristtag}}Heute: {{/ist_fristtag}}Erinnerung: Unterlagen zu Ihrem Vorgang{{vorgang_zusatz}} – Frist {{frist}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">{{einrichtung}}</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">Personalabteilung</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Erinnerung</span>
          </div>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag{{#vorname}} {{vorname}}{{/vorname}}{{#nachname}} {{nachname}}{{/nachname}},
          </p>
          {{#ist_vorab}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            die Frist für Ihre Unterlagen endet am <strong>{{frist_lang}}</strong>.
          </p>{{/ist_vorab}}
          {{#ist_fristtag}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            heute, am <strong>{{frist_lang}}</strong>, endet die Frist für Ihre Unterlagen.
          </p>{{/ist_fristtag}}
          {{#mit_details}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 12px;">
            Folgende Unterlagen fehlen noch:
          </p>{{/mit_details}}
          {{unterlagenliste_html}}
          {{#ohne_details}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Einige Unterlagen fehlen noch. Welche, sehen Sie nach dem Öffnen des Links.
          </p>{{/ohne_details}}
          {{#entwurf_vorhanden}}<table cellpadding="0" cellspacing="0" style="width:100%;border-left:3px solid #FBC900;background-color:#fffbea;border-radius:4px;margin:0 0 24px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.6;">Sie haben bereits Dateien hochgeladen, aber noch nicht auf „Unterlagen übermitteln“ geklickt. Erst damit erreichen die Dateien die Personalabteilung.</p>
            </td></tr>
          </table>{{/entwurf_vorhanden}}
          <table cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Unterlagen hochladen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:12px;line-height:1.5;margin:0 0 6px;">
            Falls der Knopf nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:
          </p>
          <p style="margin:0 0 24px;"><a href="{{link}}" style="color:#2563eb;font-size:12px;word-break:break-all;text-decoration:underline;">{{link}}</a></p>
          {{#original_erforderlich}}<p style="color:#92400e;font-size:14px;line-height:1.6;margin:0 0 16px;">
            Bei Unterlagen mit dem Zusatz „bitte zusätzlich das unterschriebene Original abgeben“ genügt der Scan allein nicht: Bitte geben Sie das unterschriebene Original zusätzlich bei der Personalabteilung ab.
          </p>{{/original_erforderlich}}
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Bitte senden Sie Unterlagen nicht per E-Mail, sondern nur über den Link. Der Link ist persönlich, bitte nicht weiterleiten. Schaffen Sie die Frist nicht oder haben Sie Fragen, wenden Sie sich bitte an die Personalabteilung.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            {{#vorgangsnummer}}Vorgang {{vorgangsnummer}} · {{/vorgangsnummer}}Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Guten Tag{{#vorname}} {{vorname}}{{/vorname}}{{#nachname}} {{nachname}}{{/nachname}},

{{#ist_vorab}}die Frist für Ihre Unterlagen endet am {{frist_lang}}.
{{/ist_vorab}}{{#ist_fristtag}}heute, am {{frist_lang}}, endet die Frist für Ihre Unterlagen.
{{/ist_fristtag}}{{#mit_details}}
Folgende Unterlagen fehlen noch:

{{unterlagenliste}}
{{/mit_details}}{{#ohne_details}}
Einige Unterlagen fehlen noch. Welche, sehen Sie nach dem Öffnen des Links.
{{/ohne_details}}{{#entwurf_vorhanden}}
Sie haben bereits Dateien hochgeladen, aber noch nicht auf „Unterlagen übermitteln“ geklickt. Erst damit erreichen die Dateien die Personalabteilung.
{{/entwurf_vorhanden}}
Unterlagen hochladen:
{{link}}
{{#original_erforderlich}}
Bei Unterlagen mit dem Zusatz „bitte zusätzlich das unterschriebene Original abgeben“ genügt der Scan allein nicht: Bitte geben Sie das unterschriebene Original zusätzlich bei der Personalabteilung ab.
{{/original_erforderlich}}
Bitte senden Sie Unterlagen nicht per E-Mail, sondern nur über den Link. Der Link ist persönlich, bitte nicht weiterleiten. Schaffen Sie die Frist nicht oder haben Sie Fragen, wenden Sie sich bitte an die Personalabteilung.

{{einrichtung}} – Personalabteilung{{#vorgangsnummer}}
Vorgang {{vorgangsnummer}}{{/vorgangsnummer}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname der Person (kann leer sein)" },
      { key: "{{nachname}}", description: "Nachname der Person (kann leer sein)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (leer, wenn der Vorgang keine hat oder die Mail ohne Details geht)" },
      { key: "{{vorgang_zusatz}}", description: "Leerzeichen plus Vorgangsnummer, sonst leer – für den Betreff" },
      { key: "{{link}}", description: "Persönlicher Upload-Link dieser Mail – nie in den Betreff (das Portal weist das ab)" },
      { key: "{{frist}}", description: "Frist (TT.MM.JJJJ)" },
      { key: "{{frist_lang}}", description: "Frist mit Wochentag („Freitag, 25.09.2026“)" },
      { key: "{{ist_vorab}}", description: "„ja“ bei der Erinnerung 7 Tage vor der Frist, sonst leer" },
      { key: "{{ist_fristtag}}", description: "„ja“ bei der Erinnerung am Tag der Frist, sonst leer" },
      { key: "{{entwurf_vorhanden}}", description: "„ja“, wenn die Person Dateien hochgeladen, aber noch nicht übermittelt hat, sonst leer" },
      { key: "{{unterlagenliste}}", description: "Offene Unterlagen als Klartext – für den Textteil; nie in den Betreff" },
      { key: "{{unterlagenliste_html}}", description: "Dieselben Unterlagen als HTML-Liste, bereits maskiert. Vertrauliche Unterlagen erscheinen nur als „Eine vertrauliche Unterlage“" },
      { key: "{{anzahl_unterlagen}}", description: "Anzahl der offenen Unterlagen" },
      { key: "{{original_erforderlich}}", description: "„ja“, wenn mindestens eine Unterlage zusätzlich im Original abzugeben ist, sonst leer" },
      { key: "{{nachricht}}", description: "Nachricht der Personalabteilung beim Anfordern (Textteil); nie in den Betreff" },
      { key: "{{nachricht_html}}", description: "Dieselbe Nachricht HTML-sicher, Umbrüche als <br>" },
      { key: "{{mit_details}}", description: "„ja“, wenn die Mail Unterlagen und Vorgangsnummer nennen darf (Stufe 1: immer)" },
      { key: "{{ohne_details}}", description: "„ja“, wenn sie es nicht darf (Stufe 2, Mutterschutz), sonst leer" },
      { key: "{{email}}", description: "Adresse der Nachforderung – die Mail geht nur dorthin, An, Cc und Bcc dieser Vorlage wirken nicht" },
    ],
  },

  {
    event: "unterlage-zurueckgewiesen",
    name: "Unterlage zurückgewiesen",
    subject: "Bitte erneut hochladen: Unterlage zu Ihrem Vorgang{{vorgang_zusatz}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">{{einrichtung}}</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">Personalabteilung</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Bitte erneut hochladen</span>
          </div>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag{{#vorname}} {{vorname}}{{/vorname}}{{#nachname}} {{nachname}}{{/nachname}},
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            die Personalabteilung konnte eine Unterlage nicht annehmen.
          </p>
          {{#unterlage}}<table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 16px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Unterlage</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{unterlage}}</p>
            </td></tr>
          </table>{{/unterlage}}
          {{#begruendung}}<table cellpadding="0" cellspacing="0" style="width:100%;border-left:3px solid #E2001A;background-color:#fef2f2;border-radius:4px;margin:0 0 24px;">
            <tr><td style="padding:14px 16px;">
              <p style="margin:0 0 6px;color:#6b7280;font-size:12px;">Begründung</p>
              <p style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{begruendung_html}}</p>
            </td></tr>
          </table>{{/begruendung}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Nach dem Öffnen des Links sehen Sie alle Einzelheiten und können die Unterlage erneut hochladen.
          </p>
          {{#ist_nachgeholt}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Unsere letzte E-Mail hat Sie möglicherweise nicht erreicht. Deshalb erhalten Sie Ihren persönlichen Link hier noch einmal.
          </p>{{/ist_nachgeholt}}
          <table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 22px;">
            <tr><td style="background-color:#f9fafb;border-left:4px solid #575756;padding:13px 16px;">
              <p style="margin:0;color:#2d2d2d;font-size:14px;line-height:1.6;"><strong>Frist:</strong> {{frist_lang}}{{#frist_verstrichen}}<br><span style="color:#92400e;">Die Frist ist abgelaufen. Sie können die Unterlage noch bis zum {{link_gueltig_bis}} hochladen.</span>{{/frist_verstrichen}}</p>
            </td></tr>
          </table>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 12px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{link}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Unterlage erneut hochladen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:12px;line-height:1.5;margin:0 0 6px;">
            Falls der Knopf nicht funktioniert, kopieren Sie diesen Link in Ihren Browser:
          </p>
          <p style="margin:0 0 24px;"><a href="{{link}}" style="color:#2563eb;font-size:12px;word-break:break-all;text-decoration:underline;">{{link}}</a></p>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Erlaubt sind PDF, JPG, PNG und WebP mit höchstens 9,5 MB je Datei. Erst mit „Unterlagen übermitteln“ erreichen die Dateien die Personalabteilung.
          </p>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Bitte senden Sie Unterlagen nicht per E-Mail, sondern nur über den Link. Der Link ist persönlich, bitte nicht weiterleiten. Bei Fragen wenden Sie sich bitte an die Personalabteilung.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            {{#vorgangsnummer}}Vorgang {{vorgangsnummer}} · {{/vorgangsnummer}}Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Guten Tag{{#vorname}} {{vorname}}{{/vorname}}{{#nachname}} {{nachname}}{{/nachname}},

die Personalabteilung konnte eine Unterlage nicht annehmen.
{{#unterlage}}
Unterlage: {{unterlage}}
{{/unterlage}}{{#begruendung}}
Begründung:
{{begruendung}}
{{/begruendung}}
Nach dem Öffnen des Links sehen Sie alle Einzelheiten und können die Unterlage erneut hochladen.
{{#ist_nachgeholt}}
Unsere letzte E-Mail hat Sie möglicherweise nicht erreicht. Deshalb erhalten Sie Ihren persönlichen Link hier noch einmal.
{{/ist_nachgeholt}}
Frist: {{frist_lang}}{{#frist_verstrichen}}
Die Frist ist abgelaufen. Sie können die Unterlage noch bis zum {{link_gueltig_bis}} hochladen.{{/frist_verstrichen}}

Unterlage erneut hochladen:
{{link}}

Erlaubt sind PDF, JPG, PNG und WebP mit höchstens 9,5 MB je Datei. Erst mit „Unterlagen übermitteln“ erreichen die Dateien die Personalabteilung.

Bitte senden Sie Unterlagen nicht per E-Mail, sondern nur über den Link. Der Link ist persönlich, bitte nicht weiterleiten. Bei Fragen wenden Sie sich bitte an die Personalabteilung.

{{einrichtung}} – Personalabteilung{{#vorgangsnummer}}
Vorgang {{vorgangsnummer}}{{/vorgangsnummer}}`,
    variables: [
      { key: "{{vorname}}", description: "Vorname der Person (kann leer sein)" },
      { key: "{{nachname}}", description: "Nachname der Person (kann leer sein)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (leer, wenn der Vorgang keine hat oder die Mail ohne Details geht)" },
      { key: "{{vorgang_zusatz}}", description: "Leerzeichen plus Vorgangsnummer, sonst leer – für den Betreff" },
      { key: "{{link}}", description: "Persönlicher Upload-Link dieser Mail – nie in den Betreff (das Portal weist das ab)" },
      { key: "{{frist}}", description: "Frist für die erneute Einreichung (TT.MM.JJJJ)" },
      { key: "{{frist_lang}}", description: "Dieselbe Frist mit Wochentag" },
      { key: "{{frist_verstrichen}}", description: "„ja“, wenn die Frist schon abgelaufen ist, sonst leer" },
      { key: "{{link_gueltig_bis}}", description: "Bis wann der Link noch trägt (TT.MM.JJJJ) – nur gesetzt, wenn die Frist verstrichen ist" },
      { key: "{{unterlage}}", description: "Name der zurückgewiesenen Unterlage – leer bei vertraulichen Unterlagen (dann nur auf der Upload-Seite); nie in den Betreff" },
      { key: "{{begruendung}}", description: "Begründung für die Person (Textteil) – leer bei vertraulichen Unterlagen; nie in den Betreff" },
      { key: "{{begruendung_html}}", description: "Dieselbe Begründung HTML-sicher, Umbrüche als <br>" },
      { key: "{{einreichung_nr}}", description: "Die wievielte Einreichung zurückgewiesen wurde (1 = erste)" },
      { key: "{{ist_nachgeholt}}", description: "„ja“, wenn der tägliche Lauf eine gescheiterte Mail nachholt, sonst leer" },
      { key: "{{unterlagenliste}}", description: "Alle noch offenen Unterlagen als Klartext (einschließlich der zurückgewiesenen)" },
      { key: "{{unterlagenliste_html}}", description: "Dieselben Unterlagen als HTML-Liste, bereits maskiert" },
      { key: "{{anzahl_unterlagen}}", description: "Anzahl der offenen Unterlagen" },
      { key: "{{nachricht}}", description: "Nachricht der Personalabteilung beim Anfordern (Textteil); nie in den Betreff" },
      { key: "{{nachricht_html}}", description: "Dieselbe Nachricht HTML-sicher, Umbrüche als <br>" },
      { key: "{{mit_details}}", description: "„ja“, wenn die Mail Unterlagen und Vorgangsnummer nennen darf (Stufe 1: immer)" },
      { key: "{{ohne_details}}", description: "„ja“, wenn sie es nicht darf (Stufe 2, Mutterschutz), sonst leer" },
      { key: "{{email}}", description: "Adresse der Nachforderung – die Mail geht nur dorthin, An, Cc und Bcc dieser Vorlage wirken nicht" },
    ],
  },

  {
    event: "unterlagen-vollstaendig",
    name: "Unterlagen vollständig eingegangen (HR)",
    subject: "Unterlagen eingegangen: {{vorgang_kurz}} für {{mitarbeiter_name}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#d1fae5;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#065f46;font-weight:bold;font-size:14px;">Eingegangen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Unterlagen für {{mitarbeiter_name}} eingegangen</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag,
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            die angeforderten Unterlagen sind vollständig übermittelt und warten auf Ihre Prüfung. Angenommene Unterlagen übernimmt das Portal in die Dokumente des Vorgangs.
          </p>
          {{#erneut_eingereicht}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Darunter ist mindestens eine Unterlage, die nach einer Zurückweisung erneut eingereicht wurde.
          </p>{{/erneut_eingereicht}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px 18px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">{{einrichtung}}{{#vorgangsnummer}} · {{vorgangsnummer}}{{/vorgangsnummer}}</p>
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Angefordert</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">am {{angefordert_am}}{{#angefordert_von}} von {{angefordert_von}}{{/angefordert_von}}</p>
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Übermittelt</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">am {{uebermittelt_am}} (Frist: {{frist_lang}})</p>
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Stand</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{anzahl_zu_pruefen}} zu prüfen · {{anzahl_angenommen}} angenommen</p>
            </td></tr>
          </table>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Im Portal prüfen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Welche Unterlagen es sind, sehen Sie im Portal – diese E-Mail nennt sie bewusst nicht.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Unterlagen für {{mitarbeiter_name}} eingegangen

Guten Tag,

die angeforderten Unterlagen sind vollständig übermittelt und warten auf Ihre Prüfung. Angenommene Unterlagen übernimmt das Portal in die Dokumente des Vorgangs.
{{#erneut_eingereicht}}
Darunter ist mindestens eine Unterlage, die nach einer Zurückweisung erneut eingereicht wurde.
{{/erneut_eingereicht}}
Vorgang:     {{einrichtung}}{{#vorgangsnummer}} · {{vorgangsnummer}}{{/vorgangsnummer}}
Angefordert: am {{angefordert_am}}{{#angefordert_von}} von {{angefordert_von}}{{/angefordert_von}}
Übermittelt: am {{uebermittelt_am}} (Frist: {{frist_lang}})
Stand:       {{anzahl_zu_pruefen}} zu prüfen · {{anzahl_angenommen}} angenommen

Im Portal prüfen: {{portalLink}}

Welche Unterlagen es sind, sehen Sie im Portal – diese E-Mail nennt sie bewusst nicht.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name der Person – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (Akkusativ, daher nur nach „für“; nie eine E-Mail-Adresse)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (leer, wenn der Vorgang keine hat oder die Mail ohne Details geht)" },
      { key: "{{vorgang_kurz}}", description: "„Vorgang 2026-GYM-014“, ohne Nummer nur „Vorgang“ – für den Betreff" },
      { key: "{{anfordernde_email}}", description: "HR-Kraft, die die Unterlagen angefordert hat (An); ist ihr Konto inaktiv oder gelöscht, das HR-Postfach" },
      { key: "{{hr_postfach}}", description: "HR-Postfach = Antwortadresse aus den SMTP-Einstellungen (Cc); leer, wenn es mit der anfordernden Adresse übereinstimmt" },
      { key: "{{angefordert_von}}", description: "Name der anfordernden HR-Kraft (kann leer sein)" },
      { key: "{{angefordert_am}}", description: "Datum der Anforderung (TT.MM.JJJJ)" },
      { key: "{{uebermittelt_am}}", description: "Datum der Übermittlung (TT.MM.JJJJ)" },
      { key: "{{frist}}", description: "Frist (TT.MM.JJJJ)" },
      { key: "{{frist_lang}}", description: "Frist mit Wochentag" },
      { key: "{{anzahl_unterlagen}}", description: "Angeforderte Unterlagen ohne die entfallenen" },
      { key: "{{anzahl_zu_pruefen}}", description: "Übermittelte, noch nicht geprüfte Unterlagen" },
      { key: "{{anzahl_angenommen}}", description: "Bereits angenommene Unterlagen" },
      { key: "{{anzahl_offen}}", description: "Unterlagen, die noch auf die Person warten (hier immer 0)" },
      { key: "{{erneut_eingereicht}}", description: "„ja“, wenn eine der zu prüfenden Unterlagen nach einer Zurückweisung erneut kam, sonst leer" },
      { key: "{{portalLink}}", description: "Link zum Vorgang im Portal" },
    ],
  },

  {
    event: "unterlagen-frist-verstrichen",
    name: "Frist für Unterlagen verstrichen (HR)",
    subject: "Frist verstrichen ({{frist}}): Unterlagen für {{vorgang_kurz}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">{{einrichtung}}</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Frist verstrichen</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">Unterlagen für {{mitarbeiter_name}} noch nicht vollständig</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Guten Tag,
          </p>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            die Frist für die angeforderten Unterlagen endete am {{frist_lang}}. Es fehlen noch Unterlagen der Person.
          </p>
          {{#nie_zugestellt}}<table cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;">
            <tr><td style="background-color:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:12px 16px;">
              <p style="margin:0;color:#991b1b;font-size:14px;line-height:1.5;">Die Aufforderung wurde der Person nie zugestellt – bitte Adresse prüfen.</p>
            </td></tr>
          </table>{{/nie_zugestellt}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 20px;">
            <tr><td style="padding:16px 18px;">
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Vorgang</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">{{einrichtung}}{{#vorgangsnummer}} · {{vorgangsnummer}}{{/vorgangsnummer}}</p>
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Angefordert</p>
              <p style="margin:0 0 12px;color:#374151;font-size:14px;">am {{angefordert_am}}{{#angefordert_von}} von {{angefordert_von}}{{/angefordert_von}}</p>
              <p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Stand</p>
              <p style="margin:0;color:#374151;font-size:14px;">{{anzahl_offen}} offen · {{anzahl_zu_pruefen}} zu prüfen · {{anzahl_angenommen}} angenommen</p>
            </td></tr>
          </table>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 8px;">
            Im Portal können Sie
          </p>
          <ul style="margin:0 0 20px;padding-left:20px;color:#374151;font-size:14px;line-height:1.6;">
            <li style="margin:0 0 4px;">die Frist ändern – die Person erhält dann eine E-Mail mit neuem Link,</li>
            <li style="margin:0 0 4px;">den Link erneut senden – möglich bis zum {{link_gueltig_bis}},</li>
            <li style="margin:0 0 4px;">die Nachforderung zurückziehen.</li>
          </ul>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Vorgang im Portal öffnen →
              </a>
            </td></tr>
          </table>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 12px;">
            Welche Unterlagen fehlen, sehen Sie im Portal – diese E-Mail nennt sie bewusst nicht. Die Meldung kommt einmal je Frist; ändern Sie die Frist, beginnt die Überwachung neu.
          </p>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Unterlagen für {{mitarbeiter_name}} noch nicht vollständig

Guten Tag,

die Frist für die angeforderten Unterlagen endete am {{frist_lang}}. Es fehlen noch Unterlagen der Person.
{{#nie_zugestellt}}
Die Aufforderung wurde der Person nie zugestellt – bitte Adresse prüfen.
{{/nie_zugestellt}}
Vorgang:     {{einrichtung}}{{#vorgangsnummer}} · {{vorgangsnummer}}{{/vorgangsnummer}}
Angefordert: am {{angefordert_am}}{{#angefordert_von}} von {{angefordert_von}}{{/angefordert_von}}
Stand:       {{anzahl_offen}} offen · {{anzahl_zu_pruefen}} zu prüfen · {{anzahl_angenommen}} angenommen

Im Portal können Sie
- die Frist ändern – die Person erhält dann eine E-Mail mit neuem Link,
- den Link erneut senden – möglich bis zum {{link_gueltig_bis}},
- die Nachforderung zurückziehen.

Vorgang im Portal: {{portalLink}}

Welche Unterlagen fehlen, sehen Sie im Portal – diese E-Mail nennt sie bewusst nicht. Die Meldung kommt einmal je Frist; ändern Sie die Frist, beginnt die Überwachung neu.

CREDO HR-Portal`,
    variables: [
      { key: "{{mitarbeiter_name}}", description: "Name der Person – ohne bekannten Namen „die neue Mitarbeiterin / den neuen Mitarbeiter“ (Akkusativ, daher nur nach „für“; nie eine E-Mail-Adresse)" },
      { key: "{{einrichtung}}", description: "Name der Einrichtung" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (leer, wenn der Vorgang keine hat oder die Mail ohne Details geht)" },
      { key: "{{vorgang_kurz}}", description: "„Vorgang 2026-GYM-014“, ohne Nummer nur „Vorgang“ – für den Betreff" },
      { key: "{{anfordernde_email}}", description: "HR-Kraft, die die Unterlagen angefordert hat (An); ist ihr Konto inaktiv oder gelöscht, das HR-Postfach" },
      { key: "{{hr_postfach}}", description: "HR-Postfach = Antwortadresse aus den SMTP-Einstellungen (Cc); leer, wenn es mit der anfordernden Adresse übereinstimmt" },
      { key: "{{angefordert_von}}", description: "Name der anfordernden HR-Kraft (kann leer sein)" },
      { key: "{{angefordert_am}}", description: "Datum der Anforderung (TT.MM.JJJJ)" },
      { key: "{{frist}}", description: "Die verstrichene Frist (TT.MM.JJJJ)" },
      { key: "{{frist_lang}}", description: "Dieselbe Frist mit Wochentag" },
      { key: "{{link_gueltig_bis}}", description: "Bis wann der Link erneut gesendet werden kann (TT.MM.JJJJ, Frist + 14 Tage)" },
      { key: "{{nie_zugestellt}}", description: "„ja“, wenn der Person nie eine Mail zugestellt wurde, sonst leer" },
      { key: "{{anzahl_unterlagen}}", description: "Angeforderte Unterlagen ohne die entfallenen" },
      { key: "{{anzahl_offen}}", description: "Unterlagen, die noch auf die Person warten" },
      { key: "{{anzahl_zu_pruefen}}", description: "Übermittelte, noch nicht geprüfte Unterlagen" },
      { key: "{{anzahl_angenommen}}", description: "Bereits angenommene Unterlagen" },
      { key: "{{portalLink}}", description: "Link zum Vorgang im Portal" },
    ],
  },
  {
    // Lauf „BEM-Fristen“ — Text wie vorher fest im Code (src/lib/laeufe/bem-fristen.ts).
    event: "bem-frist-erinnerung",
    name: "BEM: Frist fällig (Beauftragte)",
    // Betreff ohne Fallnummer: sendEventEmail schreibt ihn 90 Tage ins
    // allgemeine Versandprotokoll, und das sehen nicht nur BEM-Beauftragte.
    subject: "BEM: Frist(en) fällig",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">BEM</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          <div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Frist fällig</span>
          </div>
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">BEM-Fristen: {{vorgangsnummer}}</h2>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Im BEM-Fall {{vorgangsnummer}} sind folgende Fristen fällig oder rücken näher:
          </p>
          <div style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">{{fristen_liste_html}}</div>
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">
            Bitte öffnen Sie den Fall im HR-Portal, um die nächsten Schritte zu veranlassen.
          </p>
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Fall öffnen →
              </a>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Automatische Erinnerung des CREDO HR-Portals (BEM). Diese Nachricht enthält keine Gesundheitsdaten.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `Im BEM-Fall {{vorgangsnummer}} sind folgende Fristen fällig oder rücken näher:

{{fristen_liste}}

Bitte öffnen Sie den Fall im HR-Portal, um die nächsten Schritte zu veranlassen.
Fall öffnen: {{portalLink}}

Automatische Erinnerung des CREDO HR-Portals (BEM). Diese Nachricht enthält keine Gesundheitsdaten.`,
    variables: [
      { key: "{{vorgangsnummer}}", description: "Nummer des BEM-Falls" },
      { key: "{{fristen_liste}}", description: "Fällige Fristen als Textliste (Bezeichnung, Datum, Stufe) – nicht im Betreff" },
      { key: "{{fristen_liste_html}}", description: "Dieselbe Liste als HTML-Aufzählung – nicht im Betreff" },
      { key: "{{anzahl_fristen}}", description: "Anzahl der fälligen Fristen" },
      { key: "{{portalLink}}", description: "Link zum Fall im Portal" },
    ],
  },
  {
    // Zeitplaner: Bericht eines automatischen Laufs (src/lib/zeitplaner/bericht.ts).
    event: "automatischer-lauf-bericht",
    name: "Bericht eines automatischen Laufs",
    subject: "HR-Portal: {{lauf_name}} – {{#ist_probelauf}}Probelauf {{/ist_probelauf}}{{datum}}{{#hat_probleme}} – bitte prüfen{{/hat_probleme}}{{#ist_fehler}} – fehlgeschlagen{{/ist_fehler}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">CREDO HR-Portal</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">Automatische Läufe</p>
        </td></tr>
        <tr><td style="background-color:#ffffff;padding:32px;">
          {{#ist_fehler}}<div style="display:inline-block;background-color:#fee2e2;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#991b1b;font-weight:bold;font-size:14px;">Lauf fehlgeschlagen</span>
          </div>{{/ist_fehler}}{{#hat_probleme}}<div style="display:inline-block;background-color:#fef3c7;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#92400e;font-weight:bold;font-size:14px;">Bitte prüfen</span>
          </div>{{/hat_probleme}}{{#ist_probelauf}}<div style="display:inline-block;background-color:#e0f2fe;border-radius:6px;padding:8px 16px;margin-bottom:24px;">
            <span style="color:#075985;font-weight:bold;font-size:14px;">Probelauf</span>
          </div>{{/ist_probelauf}}
          <h2 style="color:#1a1a2e;font-size:18px;margin:0 0 16px;">{{lauf_name}}: {{ergebnis}}</h2>
          <p style="color:#6b7280;font-size:13px;line-height:1.5;margin:0 0 16px;">{{datum}}, {{uhrzeit}} Uhr · Auslöser: {{ausloeser}}</p>
          {{#ist_probelauf}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 16px;">
            Probelauf: Das Portal hat nichts versendet, nichts gelöscht und nichts gespeichert. Die Zahlen zeigen, was ein echter Lauf getan hätte.
          </p>{{/ist_probelauf}}
          <div style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 16px;">{{tabelle_html}}</div>
          {{#schritte_text}}<p style="margin:0 0 4px;color:#6b7280;font-size:12px;">Einzelschritte</p>
          <p style="color:#374151;font-size:14px;line-height:1.6;margin:0 0 16px;white-space:pre-line;">{{schritte_text}}</p>{{/schritte_text}}
          {{#hinweis}}<p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">{{hinweis}}</p>{{/hinweis}}
          <table cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
            <tr><td style="background-color:#2563eb;border-radius:8px;">
              <a href="{{portalLink}}" style="display:inline-block;padding:14px 28px;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;">
                Automatische Läufe öffnen →
              </a>
            </td></tr>
          </table>
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese E-Mail wurde automatisch vom CREDO HR-Portal versendet. Sie enthält bewusst keine Namen oder Adressen – Einzelheiten stehen im Protokoll des Laufs.
          </p>
        </td></tr>
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">© CREDO Gruppe – HR-Portal</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `{{lauf_name}}: {{ergebnis}}
{{datum}}, {{uhrzeit}} Uhr · Auslöser: {{ausloeser}}
{{#ist_probelauf}}
Probelauf: Das Portal hat nichts versendet, nichts gelöscht und nichts gespeichert.
{{/ist_probelauf}}
{{tabelle_text}}
{{#schritte_text}}
Einzelschritte:
{{schritte_text}}
{{/schritte_text}}
{{#hinweis}}
{{hinweis}}
{{/hinweis}}
Automatische Läufe: {{portalLink}}

CREDO HR-Portal`,
    variables: [
      { key: "{{lauf_name}}", description: "Name des Laufs, z. B. „Unterlagen-Fristen“" },
      { key: "{{datum}}", description: "Tag des Laufs (TT.MM.JJJJ, deutsche Zeit)" },
      { key: "{{uhrzeit}}", description: "Startzeit des Laufs (HH:MM, deutsche Zeit)" },
      { key: "{{ausloeser}}", description: "„Zeitplan“, „von Hand“ oder „Cron-Route“" },
      { key: "{{ergebnis}}", description: "„ohne Befund“, „bitte prüfen“ oder „fehlgeschlagen“" },
      { key: "{{ist_probelauf}}", description: "„ja“ im Probelauf, sonst leer" },
      { key: "{{hat_probleme}}", description: "„ja“, wenn etwas nicht zugestellt, übersprungen oder nicht gelöscht wurde, sonst leer" },
      { key: "{{ist_fehler}}", description: "„ja“, wenn der Lauf selbst scheiterte, sonst leer" },
      { key: "{{tabelle_html}}", description: "Zähler des Laufs als HTML-Tabelle" },
      { key: "{{tabelle_text}}", description: "Dieselben Zähler als Text" },
      { key: "{{schritte_text}}", description: "Einzelschritte zusammengefasst („2 × … · versendet“), ohne Namen" },
      { key: "{{hinweis}}", description: "Was bei Problemen zu tun ist (fester Text je Lauf)" },
      { key: "{{hr_postfach}}", description: "HR-Postfach = Antwortadresse aus den SMTP-Einstellungen (Standard-Empfänger)" },
      { key: "{{portalLink}}", description: "Link zu Einstellungen → Automatische Läufe" },
    ],
  },

  // =============================================
  // Individuelle E-Mail aus einem Vorgang (Paket 3)
  //
  // Betreff und Text schreibt HR im Dialog; die Vorlage ist nur Rahmen,
  // Anhangliste und Signatur. Die Anrede steht im Text von HR — die Vorlage
  // setzt keine eigene davor, sonst stuende „Guten Tag“ zweimal da.
  // Empfaenger ist IMMER die Adresse aus dem Dialog (overrideTo); An/CC/BCC
  // der Vorlage gelten nicht. Antworten gehen an die Antwortadresse aus den
  // SMTP-Einstellungen (zentrales HR-Postfach).
  // =============================================
  {
    event: "individuelle-mail",
    name: "Individuelle E-Mail aus einem Vorgang",
    subject: "{{betreff}}",
    bodyHtml: `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- Header -->
        <tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;padding:24px 32px;">
          <h1 style="margin:0;color:#ffffff;font-size:20px;font-weight:bold;">{{einrichtung}}</h1>
          <p style="margin:4px 0 0;color:#a0a0c0;font-size:13px;">Personalabteilung</p>
        </td></tr>

        <!-- Body -->
        <tr><td style="background-color:#ffffff;padding:32px;">
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0 0 24px;">{{nachricht_html}}</p>
{{#anhaenge_liste}}
          <table cellpadding="0" cellspacing="0" style="width:100%;background-color:#f9fafb;border-radius:8px;margin:0 0 24px;">
            <tr><td style="padding:16px;">
              <p style="margin:0 0 8px;color:#6b7280;font-size:12px;text-transform:uppercase;font-weight:bold;">Im Anhang ({{anhaenge_anzahl}})</p>
              <div style="margin:0;color:#374151;font-size:14px;line-height:1.6;">{{anhaenge_liste_html}}</div>
            </td></tr>
          </table>
{{/anhaenge_liste}}
          <p style="color:#374151;font-size:15px;line-height:1.6;margin:0;">
            {{absender_name}}<br>
            {{einrichtung}}
          </p>

          <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0;">
          <p style="color:#9ca3af;font-size:12px;margin:0;">
            Diese Nachricht wurde über das CREDO HR-Portal versendet.
          </p>
        </td></tr>

        <!-- Footer -->
        <tr><td style="background-color:#f9fafb;border-radius:0 0 8px 8px;padding:16px 32px;border-top:1px solid #e5e7eb;">
          <p style="margin:0;color:#9ca3af;font-size:11px;text-align:center;">
            &copy; CREDO Gruppe – Freie Evangelische Schulen | {{einrichtung}}
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
    bodyText: `{{nachricht}}
{{#anhaenge_liste}}
Im Anhang ({{anhaenge_anzahl}}):
{{anhaenge_liste}}
{{/anhaenge_liste}}
{{absender_name}}
{{einrichtung}}

Diese Nachricht wurde über das CREDO HR-Portal versendet.`,
    variables: [
      { key: "{{betreff}}", description: "Betreff aus dem Dialog (Standard-Betreff der Vorlage)" },
      { key: "{{nachricht}}", description: "Text aus dem Dialog, samt Anrede und Grußformel (Textteil)" },
      { key: "{{nachricht_html}}", description: "Derselbe Text HTML-sicher, Umbrüche als <br>" },
      { key: "{{anhaenge_anzahl}}", description: "Zahl der Anhänge" },
      { key: "{{anhaenge_liste}}", description: "Dateinamen der Anhänge als Liste (Textteil); leer ohne Anhang" },
      { key: "{{anhaenge_liste_html}}", description: "Dieselbe Liste als <ul> (HTML-Teil)" },
      { key: "{{#anhaenge_liste}}...{{/anhaenge_liste}}", description: "Block, der nur mit Anhängen erscheint" },
      { key: "{{absender_name}}", description: "Wer versendet hat (Signatur)" },
      { key: "{{einrichtung}}", description: "Einrichtung des Vorgangs (Kopf und Signatur)" },
      { key: "{{vorname}}", description: "Vorname der Person" },
      { key: "{{nachname}}", description: "Nachname der Person" },
      { key: "{{vorgangsnummer}}", description: "Vorgangsnummer (displayId)" },
    ],
  },
];

// =============================================
// CREDO-Verwaltung Corporate Design zentral anwenden
//
// Die Vorlagen oben sind im historischen Design (#1a1a2e) gehalten.
// Diese Transformation bringt JEDE Vorlage einheitlich in das CI der
// CREDO Verwaltung: grauer Markenkopf (#575756), CREDO-Linie (Grau +
// Gelb/Gruen/Rot/Blau) direkt unter dem Kopf, graue Buttons/Links statt Blau.
//
// Ein zentraler Ort => gilt automatisch auch fuer kuenftige Vorlagen.
// Idempotent: bereits im CI gehaltene Vorlagen bleiben unveraendert.
// =============================================
const CREDO_LINE_HTML =
  '<tr><td style="font-size:0;line-height:0;mso-line-height-rule:exactly;">' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' +
  '<td width="50%" height="6" bgcolor="#dadada" style="background-color:#dadada;height:6px;line-height:6px;font-size:0;">&nbsp;</td>' +
  '<td width="12.5%" height="6" bgcolor="#FBC900" style="background-color:#FBC900;height:6px;line-height:6px;font-size:0;">&nbsp;</td>' +
  '<td width="12.5%" height="6" bgcolor="#6BAA24" style="background-color:#6BAA24;height:6px;line-height:6px;font-size:0;">&nbsp;</td>' +
  '<td width="12.5%" height="6" bgcolor="#E2001A" style="background-color:#E2001A;height:6px;line-height:6px;font-size:0;">&nbsp;</td>' +
  '<td width="12.5%" height="6" bgcolor="#009AC6" style="background-color:#009AC6;height:6px;line-height:6px;font-size:0;">&nbsp;</td>' +
  '</tr></table></td></tr>';

function applyCredoCi(html: string): string {
  return html
    // CREDO-Linie direkt nach dem dunklen Markenkopf einsetzen
    .replace(
      /(<tr><td style="background-color:#1a1a2e;border-radius:8px 8px 0 0;[^"]*">[\s\S]*?<\/td><\/tr>)/,
      `$1${CREDO_LINE_HTML}`
    )
    // Farbwelt auf Verwaltungs-CI umstellen
    .replaceAll("background-color:#1a1a2e", "background-color:#575756") // Markenkopf
    .replaceAll("color:#1a1a2e", "color:#2d2d2d") // Ueberschriften / Akzentschrift
    .replaceAll("background-color:#2563eb", "background-color:#575756") // Buttons
    .replaceAll("color:#2563eb", "color:#575756"); // Links
}

export const DEFAULT_EMAIL_TEMPLATES: EmailTemplateDefinition[] =
  BASE_EMAIL_TEMPLATES.map((t) => ({ ...t, bodyHtml: applyCredoCi(t.bodyHtml) }));
