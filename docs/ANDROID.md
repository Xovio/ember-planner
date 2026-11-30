# Android-App bauen

Die Android-App ist dieselbe Oberfläche wie am Desktop, verpackt mit [Capacitor](https://capacitorjs.com).
Das Android-Projekt liegt in `android/`. Hintergründe zum Abgleich: [SYNC.md](SYNC.md), Schritt 4.

**Stand:** Die App läuft mit eigenem Handy-Layout, speichert ihre Daten auf dem Handy und gleicht sich über Google ab:
Google-Kalender wie am Desktop und alles andere über den Geräte-Sync. Erinnerungen als Handy-Benachrichtigung fehlen noch.

## Handy-Layout

Unter 760 px Breite schaltet die Oberfläche um (`src/renderer/src/lib/narrow.ts`, Stile in `app.css` unter „Phone layout“):
Navigation unten, Seitenspalte und Details als ganze Seite, ToDo-Listen über ☰, Pop-ups als Fenster von unten, „+“ zum
Anlegen. Der Kalender startet in der Tagesansicht. Die Zurück-Taste schließt erst Fenster und Details, geht dann zum
Kalender und legt die App von dort in den Hintergrund (`lib/backButton.ts`). Am Desktop ändert sich nichts.

## Voraussetzungen

- **Android Studio** (bringt Android SDK und ein Java 25 mit, unter `D:\AndroidStudio\jbr`)
- Ein Emulator (in Android Studio unter *Device Manager*) oder ein Handy mit eingeschaltetem **USB-Debugging**

Das Projekt nutzt Gradle 9.2, weil Gradle 8 nicht mit Java 25 läuft.

## Bauen und starten

Nach jeder Änderung an der Oberfläche:

```powershell
npm run android:sync
```

Das baut die Web-Oberfläche nach `dist-web/` und kopiert sie ins Android-Projekt. Danach entweder in Android Studio:

```powershell
npm run android:open
```

und dort auf ▶ (Run) klicken, oder ohne Android Studio:

```powershell
$env:JAVA_HOME = "D:\AndroidStudio\jbr"; cd android; .\gradlew.bat installDebug
```

`installDebug` installiert die App auf dem laufenden Emulator bzw. dem angeschlossenen Handy.

## Google-Anmeldung und Abgleich

Einrichtung des Android-Zugangs: [GOOGLE-SETUP.md](GOOGLE-SETUP.md), Schritt 9. Die App meldet sich über einen
Chrome-Tab an und kommt über `de.ember.planner:/oauth2redirect` zurück (`src/renderer/src/mobile/auth.ts`).

Am Handy gibt es keinen Main-Prozess. Seine Aufgaben übernimmt `src/renderer/src/mobile/host.ts` mit demselben
gemeinsamen Code: Datenspeicher (`shared/dataCore.ts`), Änderungs-Stempel, Google-Kalender-Sync (`shared/gsync/`) und
Geräte-Sync (`shared/syncEngine.ts`). Abgeglichen wird beim Start, alle 5 Minuten, beim Zurückkehren in die App und kurz
nach Änderungen.

**Client-ID fest einbauen** (für Freunde): Datei `.env.local` im Projektordner anlegen mit

```
VITE_ANDROID_CLIENT_ID=123456-abc.apps.googleusercontent.com
```

und danach `npm run android:sync`. Die App trägt die ID dann beim ersten Start selbst ein. Eine Client-ID ist kein
Geheimnis, die Datei steht trotzdem nicht im Repo.

## Daten

Die App speichert ihre Daten und die Google-Anmeldung im Speicher der App-Ansicht. Andere Apps kommen da nicht heran. Sie bleiben beim Schließen und
Neustarten erhalten und verschwinden nur, wenn man die App deinstalliert oder ihre Daten in den Android-Einstellungen löscht.
