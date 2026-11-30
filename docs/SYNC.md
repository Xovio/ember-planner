# Geräte-Sync über das Google-Konto – Konzept

**Status:** Schritte 1–3 gebaut (27. November 2026): Sync-Modell, Drive-Sync am Desktop, Zusatzangaben an Google-Terminen. Für Schritt 4 (Android) laufen Geräte-Sync und Google-Kalender-Sync schon plattformunabhängig (4a, 4b); die App selbst (4c) ist Konzept.

## Ziel

Desktop-App und Handy-App zeigen dieselben Termine, ToDos, Projekte, Punkte und denselben Charakter. Dafür braucht es
**keinen eigenen Server**: Wir nutzen das Google-Konto, mit dem man sich für den Kalender-Sync ohnehin anmeldet.

- **Termine in Google-Kalendern** laufen wie heute über die Calendar API ([GOOGLE-SYNC.md](GOOGLE-SYNC.md)).
  Die Handy-App macht dasselbe, Google ist die gemeinsame Quelle.
- **Alles andere** liegt als JSON im versteckten App-Ordner des Nutzers in Google Drive (`appDataFolder`).
- Die Handy-App gibt es nur für Android. Vorerst nutzen nur du und Freunde die App, sie wird nicht veröffentlicht.

## Grundsätze

- **Nichts geht still verloren.** Abgeglichen wird pro Eintrag, nicht pro Datei. Gelöschtes bleibt als Löschmarkierung stehen.
- **Offline zuerst.** Jedes Gerät arbeitet mit seinen lokalen Daten weiter und gleicht ab, sobald Netz da ist.
- **Keine Schreibkollisionen.** Jedes Gerät schreibt nur seine **eigene** Datei im Drive-Ordner und liest die der anderen.
- **Freiwillig.** Ohne Einschalten ändert sich nichts. Wer kein Google nutzt, verliert nichts.
- **Wenig Reibung.** Einschalten ist ein Schalter und eine Google-Freigabe. Danach läuft es im Hintergrund.

## Was wohin gehört

| Daten | Wo | Bemerkung |
|---|---|---|
| Termine in Google-Kalendern | Google Calendar | wie heute |
| ToDo-Verweis am Termin (`todoId`) | `extendedProperties.private` am Google-Termin | gab es schon (`src/shared/gsync/write.ts`) |
| App-eigene Angaben an Google-Terminen (Wochenziel, Vorlage, Obsidian-Links) | Drive, als `gextra/<Kalender>/<Termin-ID>` | wartet, bis Google den Termin auf dem anderen Gerät geliefert hat |
| Termine in lokalen Kalendern | Drive | |
| ToDos, Papierkorb, Projekte/Listen, Kategorien | Drive | |
| Termin- und ToDo-Vorlagen, Boards, Wochenziele | Drive | |
| Punkte | Drive | `PointsLedger.entries` ist schon eine Sammlung einzelner Einträge, ideal zum Zusammenführen |
| Charakter, Kleidung, Zimmer | Drive | pro Feld abgleichen, siehe unten |
| Gemeinsame Einstellungen (Standardansicht, Standard-Erinnerungen, Feiertage, ToDo-Kalender) | Drive | |
| Geräte-Einstellungen (Design, Schrift, Ecken, Autostart, Tray, Widget-Anordnung, Vault-Pfade) | nur lokal | jedes Gerät stellt sie selbst ein |
| Discord-Bot, Obsidian-Vaults lesen | nur Desktop | Das Handy zeigt die Verknüpfungen an, öffnet aber keinen Vault |
| Zugangsdaten (Google, Discord) | nur lokal, verschlüsselt | werden nie hochgeladen |

## Ablage im Drive

```
appDataFolder/
  ember-sync.json            Formatversion, Erstellzeit, ggf. Verschlüsselung (Salt + Prüfwert)
  device-<deviceId>.json     Stand eines Geräts: alle Einträge mit Stempel (verschlüsselt, falls eingeschaltet)
```

- Jedes Gerät hat eine zufällige `deviceId` und einen Namen (anfangs der Rechnername, in den Optionen änderbar).
- Ein Gerät schreibt **nur** seine eigene Datei. So können zwei Geräte nie gleichzeitig dieselbe Datei überschreiben,
  und Drive muss keine Sperren können.
- Beim Abgleich liest das Gerät alle Gerätedateien, führt sie mit dem lokalen Stand zusammen und lädt danach die eigene Datei neu hoch.
- Datenmenge: einige hundert KB pro Gerät. Das passt locker in den Gratis-Speicher.
- Eine unveränderte Gerätedatei wird trotzdem alle 12 Stunden neu hochgeladen, damit die Geräteliste zeigt, wann ein Gerät zuletzt aktiv war.
  Ein Gerät lässt sich in den Optionen entfernen; gleicht es sich später wieder ab, taucht es erneut auf.
- Umgesetzt in `src/shared/syncEngine.ts` (Ablauf) und `src/shared/syncDrive.ts` (Drive-Zugriff, Verschlüsselung mit Web Crypto).
  Beides läuft ohne Node-Funktionen, also auch am Handy. Der Desktop steuert nur den Speicher (`src/main/sync/storage.ts`) und `ipc.ts` bei.

## Zusammenführen

Umgesetzt in `src/shared/sync.ts` (Schritt 1), mit Tests in `sync.test.ts`.

**Einträge statt Dateien.** Der abgeglichene Teil der Daten wird in einzelne Einträge zerlegt, z. B. `todos/<id>`,
`lists/<id>`, `points/<id>`, `character/look`, `rewards/<id>` oder `settings/defaultView`. Jeder Eintrag hat einen
**Stempel**: Zeit und Gerät der letzten Änderung. Beim Zusammenführen gewinnt pro Eintrag der neuere Stempel.
Bei Gleichstand entscheidet die Geräte-ID, damit alle Geräte dasselbe Ergebnis haben.

1. **Sammlungen mit IDs** (Kalender, Termine, ToDos, Papierkorb, Listen, Kategorien, Vorlagen, Boards, Ziele):
   jeder Eintrag einzeln. Ein ToDo in den Papierkorb legen heißt: `todos/x` gelöscht, `trash/x` neu.
2. **Löschen:** Wird ein Eintrag entfernt, bleibt sein Stempel als Löschmarkierung stehen. Eine Löschung ist eine
   Änderung wie jede andere: Ist sie neuer als eine Bearbeitung auf dem anderen Gerät, gewinnt sie, sonst die Bearbeitung.
   Löschmarkierungen werden **90 Tage** mit hochgeladen, länger als der Papierkorb (30 Tage), damit auch ein länger
   offline liegendes Handy die Löschung noch mitbekommt.
3. **Punkte:** Jeder Punkteeintrag ist ein eigener Eintrag und ändert sich nie, deshalb gibt es keine Konflikte.
4. **Charakter:** jedes Feld einzeln (`look`, `outfit`, `room`, `outfits` …), Belohnungen pro Eintrag. Wer auf dem
   Handy die Frisur ändert und am PC ein Möbelstück verschiebt, behält beides. Gekaufte Teile (`owned`) werden vereinigt.
   Bekannte Grenze: Kauft man auf zwei Geräten gleichzeitig offline ein, zählt bei den ausgegebenen Münzen (`spent`)
   nur ein Gerät. Das ist selten und kostet höchstens ein paar Münzen.
5. **Wiederholbare ToDos:** `repeatable.completions` wird vereinigt, sonst geht ein Abhaken auf einem Gerät verloren.
6. **Unteraufgaben** zählen zum ToDo. Wer auf zwei Geräten verschiedene Unteraufgaben abhakt, bekommt die neuere Fassung.

**Wer stempelt?** Der Main-Prozess, nicht die Oberfläche. Bei jedem Speichern vergleicht er den alten und den neuen
Stand Eintrag für Eintrag und stempelt, was sich geändert hat (`SyncTracker`, `src/main/sync/tracker.ts`, Datei
`device-sync.json`). Dadurch musste am Datenmodell und an der Oberfläche nichts geändert werden. Das läuft ab dieser
Version immer mit, auch wenn der Sync noch aus ist, damit beim Einschalten klar ist, was wann geändert wurde.

**Daten von vor dem Sync:** Einträge, die noch genau dem Auslieferungszustand entsprechen (Standard-Listen und
-Kalender), bekommen den Stempel 0. Alles andere bekommt sein `updatedAt` oder 1. Ein frisch installiertes Handy
überschreibt so nie die echten Daten vom PC.

**Uhren:** Ein Gerät stempelt nie früher als den höchsten Stempel, den es schon gesehen hat (einfache „hybride Uhr“).
Eine nachgehende Uhr kann so keine neuere Änderung verdrängen.

**Zur Oberfläche** kommen zusammengeführte Einträge als Patch (`DataPatch.records`) über den vorhandenen `RemoteLog`
(`src/shared/patch.ts`). Undo und laufende Eingaben bleiben damit erhalten, genau wie beim Google-Kalender.

## Wann abgeglichen wird

- beim Start und wenn das Fenster oder die App wieder in den Vordergrund kommt
- 20 Sekunden nach der letzten Änderung (gebündelt, damit nicht jeder Tastendruck hochgeladen wird)
- alle 5 Minuten, solange die App offen ist
- auf dem Handy zusätzlich beim Öffnen, Android darf im Hintergrund nur selten

## Anmeldung und Google-Freigabe

- Neue Berechtigung: `https://www.googleapis.com/auth/drive.appdata`. Sie erlaubt nur den versteckten Ordner unserer App,
  nicht die anderen Dateien im Drive. Wer schon mit Google verbunden ist, wird beim Einschalten einmal neu gefragt.
- Im eigenen Cloud-Projekt muss zusätzlich die **Google Drive API** aktiviert werden. [GOOGLE-SETUP.md](GOOGLE-SETUP.md) bekommt dafür einen Absatz.
- **Für andere Nutzer** brauchen wir einen gemeinsamen OAuth-Client von uns, statt dass jeder ein eigenes Projekt anlegt.
  Weil die Kalender-Berechtigung als „sensibel“ gilt, prüft Google die App: Datenschutzerklärung, Startseite, Begründung
  pro Berechtigung, kurzes Demo-Video. Das kostet nichts, dauert aber einige Wochen. Bis dahin gehen bis zu 100 Testnutzer
  mit dem Hinweis „nicht verifizierte App“. `drive.appdata` allein wäre nicht sensibel.
- Handy: eigener OAuth-Client für Android (Paketname und Signatur-Fingerabdruck) im selben Cloud-Projekt. Anmeldung über den
  System-Browser (Custom Tabs) mit PKCE, wie am Desktop.

## Optionen in der App

Abschnitt „Geräte-Sync“ in den Optionen:

- Schalter „Über Google-Konto abgleichen“
- Status: „Zuletzt abgeglichen vor 2 Minuten“ oder die Fehlermeldung auf Deutsch
- Liste der Geräte mit letztem Abgleich, Gerät entfernen
- Knopf „Jetzt abgleichen“
- Name dieses Geräts
- Verschlüsselung ein- und ausschalten, Passphrase ändern, auf einem neuen Gerät entsperren
- „Sync-Daten in Google löschen“ (fragt nach, entfernt den App-Ordner)

## Verschlüsselung

- AES-256-GCM, Schlüssel aus der Passphrase per PBKDF2-SHA256 (210 000 Runden) mit zufälligem Salt.
- `ember-sync.json` enthält Salt und einen verschlüsselten Prüfwert. Damit erkennt jedes Gerät eine falsche Passphrase,
  ohne Daten entschlüsseln zu müssen.
- Der Schlüssel liegt auf jedem Gerät mit Windows-Verschlüsselung (`safeStorage`) in `device-sync-key.bin`, die Passphrase selbst nirgends.
- Ein- und Ausschalten oder Ändern verschlüsselt alle Gerätedateien neu. Die anderen Geräte fragen danach einmal nach der Passphrase.
- Passphrase vergessen: „Sync-Daten in Google löschen“, dann lädt jedes Gerät seinen Stand neu hoch.

## Schritte

1. ~~**Sync-Modell:** Einträge, Stempel, Löschmarkierungen, gemeinsame und Geräte-Einstellungen, Zusammenführen mit Tests, Stempel im Main-Prozess. Noch ohne Netzwerk.~~ ✅
2. ~~**Drive-Sync am Desktop:** Berechtigung, Gerätedateien, Abgleich-Zeitpunkte, Optionen, optionale Verschlüsselung
   (AES-GCM, Schlüssel aus der Passphrase per PBKDF2). Testbar mit zwei Desktop-Installationen
   (`EMBER_USER_DATA` zeigt auf zwei Datenordner).~~ ✅
3. ~~**Termin-Zusatzangaben:** App-eigene Felder von Google-Terminen (`templateId`, `goal`, `noteLinks`) als eigene Sync-Einträge,
   über die Google-Kalender- und Termin-ID zugeordnet. Kein zusätzliches Schreiben bei Google, keine Größengrenze.~~ ✅
4. **Android-App** ([ROADMAP.md](ROADMAP.md), Phase 6):
   - ~~**4a** Geräte-Sync plattformunabhängig: Ablauf und Verschlüsselung in `shared`, Speicher als Schnittstelle (`DeviceSyncStorage`).
     Alte verschlüsselte Daten bleiben lesbar (Test gegen die frühere Node-Umsetzung).~~ ✅
   - ~~**4b** Google-Kalender-Sync plattformunabhängig: Abgleich, Outbox, Mapping, Schreiben, Token-Erneuerung und
     API-Aufrufe in `src/shared/gsync/`, Speicher als Schnittstellen (`GoogleSyncStorage`, `CredentialStore`).
     Der Desktop behält nur die Anmeldung über den Browser und die Dateien. Google-IDs bleiben gleich (SHA-1 ohne Node, Test gegen Node).~~ ✅
   - ~~**4c** Capacitor-Hülle mit derselben Oberfläche, Daten im App-Speicher, läuft im Emulator ([ANDROID.md](ANDROID.md)).~~ ✅
   - ~~**4d** Handy-Layout (unter 760 px Breite): Navigation unten, Seitenspalte und Details als ganze Seite, ToDo-Listen als
     Menü, Pop-ups als Fenster von unten, „+“-Knopf, Tag statt Woche, Android-Zurück-Taste.~~ ✅
   - ~~**4e** Handy-Gegenstück zum Main-Prozess: Datenspeicher mit `RemoteLog`, Änderungs-Stempel, `GoogleSync` und
     `DeviceSync` aus `shared`, Speicher über `localStorage`. Anmeldung über Custom Tabs mit Android-OAuth-Client
     (Paketname `de.ember.planner`, SHA-1 des Signierschlüssels, eigenes URI-Schema).~~ ✅ (`src/renderer/src/mobile/`, Einrichtung in GOOGLE-SETUP.md Schritt 9)
   - **4f** Erinnerungen als Android-Benachrichtigung; echter Test mit Google-Konto auf Handy und PC.
5. **Weitergabe an die Öffentlichkeit:** Datenschutzerklärung, Google-Prüfung. Erst, wenn die App veröffentlicht werden soll.

Später möglich:
- **Ordner-Sync ohne Google:** Dieselben Gerätedateien in einem gewählten Ordner (Dropbox, OneDrive, Syncthing).
  Das Zusammenführen bleibt gleich, nur der Speicherort ändert sich.
- **Google Tasks** als zusätzliche Anzeige, damit ToDos auch in Googles eigener App auftauchen. Nicht als Speicher,
  dafür fehlen dort Projekte, Wiederholungen, Deadlines und Punkte.

## Entscheidungen (27. November 2026)

1. **Design und Schrift sind Geräte-Einstellungen.** Jedes Gerät stellt sie selbst ein, sie werden nicht abgeglichen.
2. **Verschlüsselung kommt als Option mit in Schritt 2.** Standard ist aus. Wer sie einschaltet, vergibt eine Passphrase
   und gibt sie auf jedem weiteren Gerät einmal ein. Die App warnt deutlich, dass eine vergessene Passphrase nur den
   Sync-Stand unbrauchbar macht, nicht die lokalen Daten.
3. **Vorerst nur für dich und Freunde, keine Veröffentlichung.** Damit entfällt die Google-Prüfung. Wir nutzen einen
   gemeinsamen OAuth-Client aus deinem Cloud-Projekt, Status „In Produktion“ (sonst laufen Anmeldungen nach 7 Tagen ab).
   Freunde sehen bei der Anmeldung den Hinweis „nicht verifizierte App“ und klicken sich durch. Grenze: 100 Nutzer.
   Schritt 5 (Weitergabe) wird erst wieder Thema, wenn die App öffentlich werden soll.
4. **Nur Android.** iPhone ist nicht geplant. Die Handy-App bekommt nur einen Android-OAuth-Client.
