# Android-App bauen

Die Android-App ist dieselbe Oberfläche wie am Desktop, verpackt mit [Capacitor](https://capacitorjs.com).
Das Android-Projekt liegt in `android/`. Hintergründe zum Abgleich: [SYNC.md](SYNC.md), Schritt 4.

**Stand:** Die App läuft mit eigenem Handy-Layout und speichert ihre Daten auf dem Handy. Google-Anmeldung und Abgleich folgen.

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

## Daten

Die App speichert ihre Daten im Speicher der App-Ansicht (wie die Web-Vorschau). Sie bleiben beim Schließen und
Neustarten erhalten und verschwinden nur, wenn man die App deinstalliert oder ihre Daten in den Android-Einstellungen löscht.
