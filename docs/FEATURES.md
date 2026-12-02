# Funktionen & Umfang

Stand: Version 0.8 (26. November 2026: Projekte mit Unterlisten, ToDo-Vorlagen, Wochenrückblick, Sonntagsreset, Completionist-Bonus, Begleiter-Figur, mehr Kleidung, Möbel und Charakter-Optionen). Was die App heute kann, wo ihre Grenzen liegen und was bewusst noch fehlt.
Ausblick und Ideen stehen in der [Roadmap](ROADMAP.md).

## Aufbau der Oberfläche

| Bereich | Inhalt |
|---|---|
| **Planen** (Startseite) | Kalender in der Mitte · links Mini-Monat, Kalender, ToDo-Ansichten, Listen, Kategorien · rechts Seitenspalte mit den Reitern *ToDos*, *Heute*, *Details* |
| **ToDos** | Alle ToDos zum Organisieren, gruppiert nach Dringlichkeit, mit Tastatursteuerung und Mehrfachauswahl |
| **Übersicht** | Dashboard mit Kennzahlen und Diagrammen |
| **Ideen** | Brainstorm-Boards: freie Fläche mit Zetteln, Rahmen und Pfeilen; Zusammenfassen und Export nach Obsidian |
| **Optionen** | Theme, Standards für Termine und Erinnerungen, System-Einstellungen |

Die linke Leiste filtert die ToDo-Spalte: Ein Klick auf eine Liste oder Kategorie zeigt rechts nur deren ToDos.

## Kalender

- **Ansichten:** Tag, Woche, Monat, Agenda (6 Wochen) · Montag als Wochenstart · 24-h-Format · Kalenderwoche · Jetzt-Linie
- **Anlegen:** Klick ins Raster → kleines Popup am Slot (Titel, Uhrzeit, Kalender, Vorlage) · Ziehen im Raster = Zeitraum ·
  Doppelklick in die Ganztags-Zeile = ganztägiger Termin · Klick in eine Monatszelle = ganztägiger Termin
- **Vorlagen:** einen Termin als Vorlage speichern (Lesezeichen-Knopf in den Details oder Rechtsklick) – Titel, Kalender,
  übliche Uhrzeit, Dauer, Ort, Notizen und Erinnerungen. Anlegen mit `/name` in der Schnelleingabe (`/session Fr`) oder per
  Klick auf die Vorlage im Popup; verwalten unter *Optionen → Termin-Vorlagen*
- **Bearbeiten:** Klick → Vorschau mit Schnellaktionen · Doppelklick → Details in der Seitenspalte ·
  Verschieben per Drag & Drop · Dauer an der Unterkante ziehen · Rechtsklick-Menü (Bearbeiten, Duplizieren, Kalender, Löschen)
- **Felder:** Titel, Kalender, ganztägig, Beginn/Ende (auch mehrtägig), Wiederholung, Erinnerungen, Ort, Notizen
- **Wiederholung:** täglich, wöchentlich (mit Wochentagen), monatlich, jährlich · Intervall · Ende nie / am Datum / nach N Terminen
- **Einzelne Termine einer Serie:** Ziehen im Raster verschiebt nur diesen Termin · in den Details (oder per Rechtsklick)
  *Nur diesen bearbeiten* oder *Diesen und folgende* (die Serie wird dort geteilt) · löschen: nur diesen, diesen und folgende
  oder die ganze Serie · ein einzeln geänderter Termin zeigt das an und führt mit *Zur Serie* zurück. Mit Google wird das als
  geänderter Einzeltermin der Serie abgeglichen
- **Mehrtägige Termine** laufen als durchgehender Balken über die Tage – ganztägige in Woche und Monat, solche mit Uhrzeit im Monat
- **Papierkorb:** gelöschte Termine (Serien samt einzeln geänderten Terminen) bleiben 30 Tage im Papierkorb auf der Seite *ToDos*
  und lassen sich wiederherstellen; bei Google werden sie dann neu angelegt
- **Mehrere Kalender** mit Farben aus einer farbschwächegeprüften Palette, ein-/ausblendbar
- **Feiertage** (Deutschland, wahlweise mit Bundesland) einblendbar in Monat, Woche, Mini-Monat und Agenda –
  nur berechnet und angezeigt, es entstehen keine Termine
- **Überlappende Termine** werden nebeneinander angeordnet

## Erinnerungen

- Beliebig viele pro Termin (zum Beginn bis 1 Woche vorher), Standard für neue Termine einstellbar
- Windows-Benachrichtigung + eigener Gong + Hinweis in der App; Klick öffnet den Termin
- **Deadline-Erinnerungen:** am Vortag und am Tag einer harten Deadline zur eingestellten Uhrzeit
- App läuft beim Schließen im Tray weiter, damit Erinnerungen auch ohne offenes Fenster kommen
- Verpasste Erinnerungen der letzten 10 Minuten werden beim Start nachgeholt

## ToDos

- **Felder:** Titel, Liste, Kategorie, Priorität (keine/niedrig/mittel/hoch), harte Deadline 📅, weiche Deadline ⏳ (Wunschtag),
  Zeitschätzung, Unteraufgaben, Notizen, verknüpfter Zeitblock
- **Wiederkehrende ToDos:** täglich, wöchentlich (auch an bestimmten Wochentagen), monatlich, jährlich, mit Intervall.
  Ende der Serie nie, am Datum oder nach N Mal.
  Beim Abhaken entsteht das nächste ToDo; beide Deadlines rücken mit gleichem Abstand weiter, auch wenn man spät dran war.
  Ohne Deadline wird der nächste Termin zum Wunschtag. Ein Schritt `Strg+Z` nimmt beides zurück
- **Sortierung:** nach der frühesten Deadline; bei gleichem Tag zuerst die harte, dann Priorität
- **Gruppen:** harte Deadline verpasst · weiche verpasst · heute · nächste 3 Tage · später · ohne Deadline · erledigt
- **Ansichten:** alle offenen, heute fällig, nächste 7 Tage, überfällig, ohne Deadline, erledigt · eigene Listen · Kategorie-Filter
- **Projekte mit Unterlisten:** jede Liste kann Unterlisten bekommen (+ beim Darüberfahren oder *Gehört zu* beim
  Bearbeiten) und wird damit zum Projekt. Das Projekt zeigt alle ToDos seiner Unterlisten (mit Unterlisten-Markierung),
  einen Fortschrittsbalken „x von y erledigt“ und die Unterlisten als Chips mit eigenem Stand; in der Leiste stehen
  Unterlisten eingerückt unter dem Projekt, mit kleinem Balken. Eine Ebene tief; wird das Projekt gelöscht, bleiben die
  Unterlisten als eigene Listen. Wiederholbare ToDos zählen nicht zum Fortschritt
- **Archiv:** ToDos, die seit mehr als 14 Tagen erledigt sind, verschwinden aus Listen und „Erledigt“ und stehen im Archiv
- **Papierkorb:** Löschen legt ToDos 30 Tage in den Papierkorb; dort einzeln oder alle wiederherstellen, endgültig löschen
  oder leeren (alles mit `Strg+Z` rückgängig). Gelöschte ToDos tauchen in keiner Ansicht, keinem Widget und keiner Erinnerung auf
- **Schnellaktionen beim Darüberfahren:** Wunschtag heute / morgen / nächste Woche, weitere Aktionen im „…“-Menü
- **Rechtsklick-Menü:** erledigt, Wunschtag, harte Deadline, jetzt einplanen, Priorität, Kategorie, Liste, als Vorlage speichern, löschen
- **Mehrfachauswahl** (Strg/Shift+Klick) mit Aktionsleiste
- **Wiederholbare ToDos** (v0.6): *Wiederholung → Beliebig oft (mit Abklingzeit)* – z. B. „Waschmaschine befüllen“. Jedes
  Abhaken bringt Punkte und Coins, das ToDo bleibt offen. Während der Abklingzeit (keine bis 1 Woche, Standard 1 h) ist es
  abgehakt und rückt nach unten; ein Klick darauf nimmt das letzte Abhaken zurück
- **ToDo-Vorlagen:** ein ToDo als Vorlage speichern (Klemmbrett-Knopf in den Details oder Rechtsklick) oder in der
  linken Leiste unter *Vorlagen* (+) anlegen – Titel, Checkliste, Liste, Kategorie, Priorität, Schwierigkeit, Dauer und
  Wunschtag/Deadline relativ zum Anlegetag („nach 2 Tagen“). Ein Klick auf die Vorlage legt ein neues ToDo mit frischer
  Checkliste an; jedes kann normal abgehakt werden. Meistbenutzte Vorlagen stehen oben
- **Vorlagen per Schnelleingabe:** `/name` legt ein ToDo aus der Vorlage an, der Rest passt es an –
  z. B. `/putzen bis Freitag !!` (Deadline und Priorität), ein Wort ohne Kürzel wird zum Titel
- **Sonntagsreset:** wöchentliche ToDos, die in ihrer Woche nicht geschafft wurden, stehen nicht als überfällig herum,
  sondern rücken still in die neue Woche (im eigenen Rhythmus, beide Deadlines mit gleichem Abstand; die Anzahl der Serie
  wird nicht verbraucht). Wochenziele fangen ohnehin jeden Montag neu an
- **Wochenziele in den ToDos:** die linke Leiste zeigt die Ziele dieser Woche mit Fortschritt und „Hat’s geklappt?“;
  bearbeiten per Stift, *in der Woche einplanen →* springt in die Wochenansicht
- **Tastatur:** `↑` `↓` / `j` `k` wählen, `Leertaste` abhaken, `Entf` in den Papierkorb, `0`–`3` Priorität
- **Obsidian-Tasks-Format:** jede Aufgabe zeigt ihre Zeile im Tasks-Format (zum Kopieren, mit `🔁 every week …` für
  Wiederholungen); die Schnelleingabe versteht die Syntax

## Kalender ⇄ ToDos

- ToDo aus der Seitenspalte **ins Wochen-/Tagesraster ziehen** → verknüpfter Zeitblock in Länge der Zeitschätzung
- ToDo **in den Monat oder die Ganztags-Zeile ziehen** → Wunschtag (weiche Deadline)
- **Deadline-Markierungen** im Kalender (hart: Fahne, weich: Sanduhr); ziehen = Deadline verschieben
- Zeitblöcke sind schraffiert, zeigen ein Häkchen-Symbol und lassen das ToDo direkt abhaken
- ToDo auf eine Liste in der linken Leiste ziehen → in die Liste verschieben

## Eingabe & Navigation

- **Universelle Schnelleingabe** (`N`, `Strg+Leertaste`): mit Uhrzeit → Termin, sonst → ToDo; Live-Vorschau des Erkannten
  - Termine: Datum (`Do`, `morgen`, `28.11.`), Uhrzeit (`14 Uhr`, `14:30`, `19-23 Uhr`), Dauer (`1h`), Kalender (`#dnd`), `ganztägig`,
    Vorlage (`/session`)
  - ToDos: `bis Fr` (hart), `~Mi` (weich), `#kategorie`, `@liste`, `!`–`!!!`, `2h`,
    Wiederholung (`täglich`, `jede Woche`, `alle 2 Wochen`, `monatlich`, `jeden Mo`)
  - beide: `[[` schlägt Obsidian-Notizen vor, `[[Mira]]` wird zum Wort „Mira“ plus Verknüpfung
- **Befehlspalette** (`Strg+K`): Volltextsuche über Termine und ToDos, Navigation, Ansichten, Themes, Rückgängig
- **Datumsauswahl** mit Texteingabe (`fr`, `3.12.`, `in 2 wochen`), Schnellwahl und Monatsraster
- **Rückgängig/Wiederholen** für alle Datenänderungen (100 Schritte); Tippen wird zu einem Schritt zusammengefasst
- **Tastenkürzel-Übersicht** (`?` oder Befehlspalette): alle Kürzel und Mausgesten auf einen Blick

## Übersicht (Widgets)

| Widget | Zeigt |
|---|---|
| Kennzahlen | offene und überfällige ToDos, diese Woche erledigt (+ 7-Tage-Verlauf) |
| Tagesplan | heutige Termine mit Jetzt-Markierung |
| Als Nächstes | nächster Termin mit Countdown |
| Wochenauslastung | verplante Stunden pro Tag |
| Fokus | überfällig und in den nächsten 2 Tagen fällig |
| Kategorien | offene ToDos je Kategorie |
| Deadline-Radar | 14 Tage, Korridor zwischen weicher und harter Deadline |
| Aktivität | Heatmap über 12 Monate – Termine oder erledigte ToDos |
| Prep-Zeit | wie lange Obsidian, OneNote und Foundry offen waren – heute, Woche, Monat, gesamt; pro App und zusammen (Überschneidungen einmal), plus „Stunden bisher“ und nächster Meilenstein |
| Starter | Kacheln für Programme, Spiele, Ordner und Links; eine Kachel mit mehreren Zielen ist eine Szene (z. B. „D&D-Abend“) |

**Anordnen:** Widgets ziehen, ein- und ausblenden, Breite 1 Spalte / 2 Spalten / volle Breite. Die Spaltenzahl richtet sich
nach der Fensterbreite (bis 4) oder wird unter *Anordnen → Spalten* fest gewählt (v0.6).

**Prep-Zeit:** Die Desktop-App prüft einmal pro Minute die laufenden Programme (`tasklist`) und speichert die Zeiten in
`apptime.json` neben den Daten. Welche Programme zählen (Prozessnamen), die Stunden vor dem Tracking und ob abwesende Zeit
(keine Eingabe, gesperrter PC) pausiert, stellst du unter *Anordnen → ⚙* ein. Foundry im Browser wird nicht erkannt.

**Starter:** Programme, Verknüpfungen (auch Steam-Spiele vom Desktop) oder Ordner auf das Widget ziehen legt eine Kachel an;
auf eine Kachel ziehen fügt ein weiteres Ziel hinzu. Links wie `https://`, `steam://`, `obsidian://` trägst du unter ⚙ ein.

## Wochenziele & Punkte

- **Wochenziele** wie „3× Gym“ legst du in *Planen* oder *ToDos* in der linken Leiste an (+ bei *Wochenziele*) oder im Widget
  *Wochenziele*: was, wie oft pro Woche, wie lange, in welchem Kalender
- **Feste Zeiten** (z. B. Di und Do 15:30, je 2 h) trägt Ember jede Woche selbst als Termine ein (diese und nächste Woche);
  die übrigen Bausteine ziehst du aus der Leiste in die Woche. Optional „Nur diese Woche“
- Jeder Baustein ist ein normaler Termin (synct mit Google) mit Ziel-Symbol; abhaken in der Vorschau, den Details oder per Rechtsklick
- Ist ein Baustein vorbei und nicht abgehakt, fragt Ember **„Hat’s geklappt?“** – *Ja*, *Verschieben* (zurück in den
  Vorrat, neu einplanen) oder *Diese Woche nicht* (zählt in dieser Woche nicht mehr). Keine Strafe
- Fortschritt als Punkte: ● geschafft, ◐ eingeplant, ○ offen
- **Widget Wochenrückblick** (Übersicht): was in der letzten Woche geschafft wurde – sonntags die laufende Woche –
  mit Coins, erledigten ToDos, kompletten Wochenzielen, Completionist, Sessions, Prep-Stunden und dem Attribut, das am
  meisten gewachsen ist. Nur Erreichtes, nichts Verpasstes; *Nächste Woche planen →* öffnet die Wochenansicht
- **Coin-Boni für Wochenziele:** ein komplettes Wochenziel bringt +25 Coins (Anzeige „+25“ neben jedem Ziel, golden wenn
  verdient). Sind **alle** Wochenziele einer Woche geschafft (ab zwei Zielen), gibt es den **Completionist-Bonus** von +50 Coins
  und 40 Ausdauer-XP, mit eigenem Toast. Die Leisten in *Planen* und *ToDos* und das Widget zeigen den Stand („1/2 Ziele
  komplett“); in *Zuletzt verdient* sind Wochenziel- und Completionist-Boni hervorgehoben. Ist die Woche vorbei, bleibt der Bonus
  auch bei späteren Änderungen erhalten
- **Punkte** gibt es für erledigte ToDos (10, +5 je Prioritätsstufe), Ziel-Bausteine (15), ein komplettes Wochenziel (+25),
  stattgefundene D&D-Sessions (30, gleiche Regel wie das Widget *Nächste Session*) und jede volle Prep-Stunde (5)
- Punkte gehen nie verloren: Gelöschtes behält seine Punkte, nur Wieder-Öffnen nimmt sie zurück. Gezählt wird ab der Version 0.5
- Widget **Punkte & Level**: Level aus allen Punkten, diese Woche mit Verlauf der letzten 8 Wochen, die letzten Punkte

## Charakter

- Eigene Seite **Charakter** (linke Leiste) und Widget in der Übersicht: süße Vektor-Figur, die atmet, blinzelt und winkt
- **Aussehen kostenlos** und frei kombinierbar (erweitert in v0.7), ohne festen Geschlechts-Schalter:
  - Schnellstart-Vorlagen *eher weiblich*, *eher männlich*, *neutral* (setzen nur ein paar Formen)
  - Körper: Statur, Körperform (gerade, kurvig, breite Schultern), Größe, Hautton (12 Töne oder eigener Farbwähler)
  - Gesicht: Gesichtsform, Augenform (rund, mandel, sanft, schmal, klein, Schlupflid), Augenfarbe (auch frei), Brauen (6 Formen, u. a. geschwungen,
    zusammengewachsen, mit Lücke), Nase (5 Formen), Wimpern, Wangenröte, Sommersprossen, Muttermal, Narbe, Ohrringe (Stecker, Creolen),
    Piercing (Nase, Braue, Lippe), Make-up (Lippen, Lidstrich)
  - Haare: 23 Frisuren (u. a. Afro, Lange Locken, Dreadlocks, Mittellang, Zopf, Flechtzopf, Seitenscheitel, Tolle, Zurückgegelt, Strubbelig, Stachelig, Männerdutt, Undercut, Iro, Raspel, Glatze),
    Haarfarbe (auch frei), 12 Bärte (u. a. Dreitagebart, Lang, Zwirbelbart, Henriquatre, Kinnriemen, Koteletten)
  - Hilfsmittel: Brille, Hörgerät, Rollstuhl
- **Sechs Attribute** (Fitness, Ausdauer, Köpfchen, Kreativität, Ordnung, Sozial), jedes mit eigenem Level; Charakter-Level = 1 + alle Attribut-Aufstiege
- **Coins** für erledigte ToDos nach **Schwierigkeit** (leicht · mittel · schwer · episch, im ToDo einstellbar) **× Zeit**
  (abgehakter Zeitblock, sonst Schätzung, sonst 15 min; bis 4 h), dazu Ziel-Bausteine, komplette Wochenziele, Sessions und Prep-Stunden
- Erfahrung geht ans Attribut der Kategorie (unter *Charakter → Attribute* zuordnen; Ember rät aus dem Namen, ohne Kategorie: Ordnung);
  Wochenziele ebenso, Sessions → Sozial, Prep → Kreativität
- **Startkleidung gratis:** 8 T-Shirts, 5 Hosen, 2 Shorts, 2 Sneaker
- **Shop** mit Anprobe (≈ 50 Teile: u. a. Hemd, Karohemd, Jacke, Lederjacke, Kleid, Lederrüstung, Jogging- und Cargohose,
  Stirnband, Baskenmütze, Rucksack, Abenteurer-Umhang; manche erst ab einem Attribut-Level) und **Kleiderschrank** zum Umziehen
- **Schmuck** als eigener Platz: Kette, Anhänger, dicke Kette (Ohrringe und Piercings sind kostenlos beim Aussehen)
- **Zufall:** Knopf für ein zufälliges Aussehen (Hilfsmittel bleiben unverändert) und für ein Zufallsoutfit aus dem Kleiderschrank
- **Outfits speichern**, mit einem Klick anziehen, überschreiben, löschen. Outfits „im Wechsel“ zieht die Figur
  selbst an (täglich oder alle 3 Stunden). Ein Outfit mit **Tätigkeit** (Fitness, Arbeit, Lernen, Kreativ, D&D, Entspannen,
  Feiern) trägt sie im Zimmer, solange sie etwas Passendes macht – z. B. das Gym-Outfit beim Hanteln
- Gezählt wird ab dem ersten Start von v0.5; Wieder-Öffnen nimmt Coins zurück, Löschen nicht

### Begleiter

- Die Figur klein **unten links auf allen Seiten** außer *Charakter*; auf- und zuklappbar, in den Optionen abschaltbar
- **Macht mit, was im Kalender steht:** Stichwörter im Termin-Titel (Deutsch und Englisch, z. B. Gym, Meeting, Lernen,
  D&D, Party) wählen passende Animationen – Hanteln, Laptop, Schreiben, Lesen, Malen, Würfeln, Tanzen – und
  zeigen „trainiert – Gym bis 18:30“; bis eine Stunde danach ruhiger. Ein Outfit mit passender Tätigkeit wird getragen
- Sonst die freien Animationen; kurzer Jubel, wenn etwas Punkte bringt

### Zimmer (v0.7)

- Oben auf der Charakter-Seite umschalten zwischen **Zimmer** und **Figur und Kleidung**
- **Isometrisches Zimmer** (6×6 Kacheln, zwei Wände, Fenster mit Vorhängen) im Vektor-Chibi-Stil, die Figur steht im Raum
- **Ab Werk:** Teppich, Sitzsack, Topfpflanze und Stehlampe, cremefarbene Tapete und Eichendielen; das Fenster ist fest eingebaut
- **Tapeten** (80–150 Coins: einfarbig, Streifen, Punkte, Blümchen, Holzvertäfelung) und **Böden** (100–200: Dielen, Fischgrät,
  Fliesen, Teppichboden, Schachbrett) im Shop; in der Kiste jederzeit wechseln
- Im Zimmer steht die Figur in Ruhe-Pose; **Zimmer-Widget** in der Übersicht (Klick öffnet das Zimmer)
- **Möbel-Shop** mit 33 Formen in Farbvarianten (≈ 60 Teile): Kleinkram 20–50, Möbel 60–120, Groß 150–300 Coins,
  dazu Gitarre, Küchenzeile, D&D-Tisch und Fernseher mit Konsole,
  Teppiche, Wandsachen (Bild, Uhr, Regal, Lichterkette) und Besonderes ab einem Attribut-Level (Hantelbank, Staffelei,
  Korbregal, Hängesessel, Teleskop, Spieltisch, Laufband). Gekauftes landet in der **Kiste**
- **Einrichten-Modus** (Knopf *Einrichten*): Raster erscheint, Möbel anklicken und auf Kacheln ziehen (Wandsachen an der Wand
  entlang); wo kein Platz ist, wird das Feld rot und das Möbel springt zurück. `R` dreht, `Entf` lagert in die Kiste,
  Pfeiltasten verschieben, `Esc` beendet; `Strg+Z` macht jeden Schritt rückgängig. Teppiche liegen unter Möbeln
- **Licht nach Uhrzeit** (Morgen, Tag, Abend, Nacht): Himmel im Fenster, Tönung, Lampen, Kerzen, Kamin und Lichterkette
  leuchten abends; über den Licht-Knopf auch fest einstellbar
- **Idle-Animationen:** Alle 20–40 Sekunden sucht sich die Figur etwas aus und läuft über freie Kacheln hin (bei
  „Bewegung reduzieren“ ohne Laufen). Ab Werk: Umschauen, Strecken und gähnen, Summen. **Möbel bringen eigene mit**
  (Laptop am Schreibtisch, Lesen auf Sofa oder Sessel, Lümmeln im Sitzsack, Nickerchen auf dem Bett, Pflanze gießen,
  im Regal stöbern, am Kamin wärmen, Malen, Hanteln, Sterne gucken, Würfeln, Spielleiten am D&D-Tisch, Gitarre spielen,
  Kochen, Laufen auf dem Laufband, Zocken vor dem Fernseher). Im Shop: Winken, Freudenhüpfer, Tanzen,
  Yoga und Meditieren (die letzten beiden ab Attribut-Level). Im Reiter *Animationen* einzeln abspielen, ausschalten oder
  festpinnen; zugestellte Möbel werden dort angezeigt. Im Rollstuhl bleibt die Figur in ihrem Stuhl neben dem Möbel
- Pflanzen wiegen sich, Kerzen flackern (nur ohne „Bewegung reduzieren“); ist das Fenster verborgen, pausiert alles

## Ideen (Brainstorm-Boards)

Eine freie Fläche zum Sammeln und Ordnen – in der Art von Miro, aber bewusst schlicht.

- **Boards** in der linken Spalte: anlegen (`+`), umbenennen (Titel in der Werkzeugleiste), löschen per Rechtsklick (`Strg+Z` holt es zurück)
- **Zettel** in den acht App-Farben: Doppelklick auf die Fläche (oder `N`) legt einen an, Doppelklick auf einen Zettel bearbeitet ihn.
  Beim Schreiben: `Enter` = fertig + **verbundener** Zettel rechts daneben, `Tab` = fertig + Zettel **darunter** (am selben Elternzettel),
  `Shift+Enter` = Zeilenumbruch, `Esc` = fertig. So entsteht schnell eine Mindmap
- **Rahmen** gruppieren Zettel: `G` fasst die Auswahl in einen Rahmen (ohne Auswahl: leerer Rahmen). Zettel gehören zu dem Rahmen,
  in dem ihre Oberkante liegt; zieht man den Rahmen am Titel, wandert der Inhalt mit. Ecke unten rechts = Größe ändern
- **Pfeile:** den Punkt am rechten Rand eines Zettels auf einen anderen ziehen · ins Leere ziehen = neuer verbundener Zettel dort
- **Punkte vergeben** (`+` am Zettel, Klick auf die Punkte entfernt einen) – bestimmen die Reihenfolge in der Zusammenfassung
- **Nächster Schritt** (Rechtsklick) markiert Zettel als Aufgabe; **Als ToDo übernehmen** legt ein ToDo im Eingang an und verknüpft es
  (Häkchen am Zettel öffnet das ToDo) · **Als Termin planen** öffnet die Schnelleingabe mit dem Zetteltext
- **Bedienung:** Fläche ziehen = verschieben · Mausrad = scrollen · `Strg+Mausrad` = zoomen · `0` = alles zeigen ·
  `Shift+Ziehen` = Auswahlrahmen · Pfeiltasten = Auswahl verschieben · `Strg+D` = duplizieren · `Entf` = löschen · alles mit `Strg+Z`

**Zusammenfassen & Export** (Knopf rechts in der Werkzeugleiste):

- **Fazit:** eigenes Textfeld für die Kernaussage – steht oben in der Notiz
- **Gliederung ohne KI, aus dem Aufbau des Boards:** Rahmen → Überschriften (oben links zuerst), Pfeile im selben Rahmen →
  Einrückung, Punkte → Reihenfolge, Zettel außerhalb von Rahmen → „Weitere Ideen“, nächste Schritte → `- [ ]` im Tasks-Format
  (verknüpfte ToDos mit ihren Deadlines und Erledigt-Status)
- **Vorschau** des Markdowns, vor dem Speichern frei anpassbar („Neu erzeugen“ verwirft die Anpassung)
- **Als Notiz speichern:** `.md` mit Frontmatter (`title`, `date`, `tags: brainstorm`); mit Fazit wandern die Ideen in einen
  eingeklappten Callout `> [!note]- Alle Ideen`. Optional landet daneben eine **`.canvas`-Datei** (offenes JSON-Canvas-Format), die
  Obsidian als Board öffnet und die in der Notiz eingebettet wird (`![[… .canvas]]`) · außerdem: Markdown kopieren, nur `.canvas` speichern

## Darstellung

- Themes **Ember** (dunkel, Karminrot) und **Rosé** (hell); alle Farben sind CSS-Variablen
- Kalender- und Diagrammfarben mit einem Validator auf Farbschwäche und Kontrast geprüft
- Status (überfällig, verpasst) immer mit Symbol + Text, nie nur über Farbe
- Schrift Inter, lokal eingebunden (offline)

## Google Kalender (2-Wege-Sync)

- **Verbinden** unter *Optionen → Google Kalender* mit eigener Client-ID (einmalig, kostenlos, Anleitung:
  [GOOGLE-SETUP.md](GOOGLE-SETUP.md)); Anmeldung im Browser, Token verschlüsselt gespeichert
- **Kalender auswählen**: Google-Kalender erscheinen links im Abschnitt *Google*; Name, Farbe und Sichtbarkeit lassen sich lokal anpassen
- **Abgleich** beim Start, alle 5 Minuten, beim Zurückkehren ins Fenster und auf Knopfdruck (↻ neben *Google*); nach einer
  Änderung in der App wird nach ca. 2,5 Sekunden hochgeladen
- **In beide Richtungen**: anlegen, bearbeiten, verschieben (auch per Drag & Drop und zwischen Kalendern), löschen
- **Serien** inkl. einzeln verschobener oder abgesagter Termine; Regeln wie „jeden 2. Dienstag“ werden angezeigt und bleiben erhalten
- **Erinnerungen** aus Google lösen Windows-Benachrichtigungen aus; geänderte Erinnerungen gehen zurück zu Google
- **Konflikte**: die neuere Änderung gewinnt, mit Hinweis · **Offline**: Änderungen warten und werden später übertragen
- **Sicher**: Kalender ausschalten oder trennen löscht nie etwas bei Google; Felder, die Ember Planner nicht kennt
  (Teilnehmer, Videokonferenz), bleiben unangetastet
- **Schreibgeschützt** sind Kalender, in denen du bei Google nur Leserechte hast (z. B. Feiertage) – mit „Kopieren“ in einen eigenen Kalender übernehmen
- Zeitblöcke aus ToDos werden mitsynchronisiert, wenn der ToDo-Kalender ein Google-Kalender ist

Technik und Entscheidungen: [GOOGLE-SYNC.md](GOOGLE-SYNC.md)

## Discord

- **Verbinden** unter *Optionen → Discord* mit einem eigenen Bot (einmalig, kostenlos, Anleitung:
  [DISCORD-SETUP.md](DISCORD-SETUP.md)); der Token wird verschlüsselt gespeichert. Kein Bot-Server, keine Nachrichten:
  Ember Planner fragt die Events ab, solange die App läuft
- **Server als Kalender:** angehakte Server erscheinen links unter *Discord* – mit den Events, bei denen du auf
  „Interessiert“ geklickt oder die du selbst erstellt hast (der Bot erkennt dich als seinen Besitzer). Pro Server lässt sich
  unter *Optionen → Discord* „auch Events ohne dein Interessiert“ einschalten. Gestrichelt, mit Anzahl der Interessierten. Events ohne Ende
  (z. B. im Sprachkanal) bekommen 4 Stunden – so lang geht eine D&D-Session meist
- **Ankündigen:** „In Discord ankündigen“ in Vorschau, Details oder Rechtsklick → Server und Sprachkanal oder Ort/Link wählen.
  Titel, Zeit und Notizen kommen aus dem Termin; er bleibt in seinem Kalender und zeigt Server, Interessierte und einen Link
- **Mitziehen:** Änderungen am Termin gehen nach ca. 2,5 Sekunden zu Discord; Änderungen in Discord kommen zurück (mit Hinweis)
- **Absagen:** Löschen eines angekündigten Termins fragt vorher nach und sagt das Event in Discord ab (offline: später)
- Abgleich beim Start, alle 5 Minuten, beim Zurückkehren ins Fenster und auf Knopfdruck (↻ neben *Discord*)
- **Nächste Session vormerken:** Eine Termin-Vorlage bekommt unter *Optionen → Termin-Vorlagen* einen Rhythmus
  (jede Woche bis alle 4 Wochen, Wochentag) und optional einen Discord-Server. Der Kalender zeigt dann die nächste Session
  als grauen, gestrichelten Platzhalter („DnD-Session – noch planen“) – eine Runde nach der letzten echten Session, nie in
  der Vergangenheit. Klick → **Fertig machen**: Titel eingeben, Uhrzeit anpassen, Haken „In Discord ankündigen“ → der
  Ankündigen-Dialog öffnet sich mit Server und Kanal der Vorlage. Rechtsklick → **Fällt aus** schiebt ihn eine Runde weiter.
  Platzhalter werden nicht gespeichert, nicht abgeglichen und erinnern nicht. Kanal oder Ort merkt sich die Vorlage beim
  ersten Ankündigen

Konzept und Entscheidungen: [DISCORD.md](DISCORD.md)

## Obsidian-Notizen

- **Vaults wählen** unter *Optionen → Obsidian*: Ember Planner schlägt die Vaults vor, die Obsidian selbst kennt.
  Vorausgewählt sind die im gemeinsamen Ordner, weitere Ordner lassen sich hinzufügen. Die Vaults werden **nur gelesen**,
  nie beschrieben
- **Notizen verknüpfen** an Terminen, ToDos, Listen und Projekten sowie Termin-Vorlagen: „+ Notiz“ öffnet eine
  Schnellsuche über Titel, Aliase, Ordner und Tags, filterbar nach dem `Type` aus dem Frontmatter. `↵` verknüpft,
  das Fenster bleibt für weitere Notizen offen
- **Vorschau in der App:** Ein Klick auf eine Notiz zeigt sie rechts als Leseansicht. Dazu gehören Eigenschaften aus dem
  Frontmatter, Tabellen, Listen und Aufgaben, Callouts (`> [!info]`), Code, Hervorhebungen und Bilder aus dem Vault
  (`![[…png]]`). Wikilinks springen zur nächsten Notiz, *Zurück* (`Alt+←`) kehrt zurück. Strg+Klick oder der Knopf
  *Obsidian* öffnet die Notiz in Obsidian. Rohes HTML wird als Text gezeigt, Bilder aus dem Netz werden nicht geladen
- Notizen einer Liste oder eines Projekts erscheinen bei jedem ToDo darin
  gestrichelt („von Projekt / Liste“)
- Jeder neue Termin aus einer Vorlage bekommt deren Notizen, z. B. die Kampagnen-Übersicht an jeder Session
- **Befehlspalette** (`Strg+K`) findet auch Notizen und zeigt sie in der Vorschau
- **`[[` beim Tippen:** In der Schnelleingabe, im Schnell-Termin, in Titeln und Notizen von Terminen und ToDos schlägt
  `[[` passende Notizen vor (`↑`/`↓`, `↵` oder `Tab` übernimmt, `Esc` schließt nur die Liste). Die Notiz wird gleich
  verknüpft. Im Titel steht danach nur der Name, in den Notizen `[[Name]]`, in der Schnelleingabe wird `[[Name]]` beim
  Speichern zum Namen
- Umbenannte oder verschobene Notizen werden über den Dateinamen wiedergefunden, fehlende als „nicht gefunden“ markiert.
  Der Index aktualisiert sich, sobald sich Dateien im Vault ändern (auch durch Remotely Save). Vorlagen-Ordner von
  Templates und Templater werden ausgelassen
- Verknüpfungen bleiben lokal und gehen nicht zu Google oder Discord

Konzept und Stufen: [OBSIDIAN.md](OBSIDIAN.md)

## Daten & Technik

- Lokale JSON-Datei `%APPDATA%\Ember Planner\data.json`, atomar geschrieben; defekte Dateien werden gesichert statt überschrieben
- **Automatische Sicherung:** einmal täglich eine Kopie nach `%APPDATA%\Ember Planner\Backups`, die letzten 14 bleiben.
  In den Optionen unter *Daten*: jetzt sichern, Ordner öffnen, eine Sicherung wiederherstellen (rückgängig machbar).
  Ist Google verbunden, gelten wiederhergestellte Termine als lokale Änderung und werden zu Google übertragen
- **Export:** alles als JSON · Termine als `.ics` (mit Wiederholungen, Ausnahmen und Erinnerungen, z. B. für Google/Outlook) ·
  ToDos als Markdown im Obsidian-Tasks-Format, nach Listen gegliedert
- **Import:** JSON-Sicherung (ersetzt alle Daten) · Markdown mit Tasks-Zeilen (fügt ToDos samt Unteraufgaben zum Eingang hinzu) –
  beides mit `Strg+Z` rückgängig
- Google-Anmeldung (`google-auth.bin`, verschlüsselt) und Sync-Zustand (`google-sync.json`) liegen getrennt von `data.json`
- Datenmodell vorbereitet für ToDos aus Obsidian (Datei + Zeile) für einen späteren Tasks-Sync
- **Automatisierte Tests** (`npm test`, Vitest): Wiederholungen, iCalendar-Regeln, Google-Mapping, Sync und Hochladen,
  Schnelleingabe, Tasks-Format, Feiertage, Export/Import, Board-Gliederung, Markdown- und Canvas-Export
- **Windows-Installer** (`npm run dist`, electron-builder/NSIS): pro Benutzer ohne Adminrechte, Startmenü- und
  Desktop-Verknüpfung, eigenes App-Icon; die installierte App lässt sich an die Taskleiste anheften und nutzt dieselben Daten
  wie der Entwicklungsstart
- **Auto-Update** über GitHub Releases (electron-updater): Suche beim Start und alle 6 Stunden, Download im Hintergrund,
  Installation beim Beenden oder per *Jetzt neu starten*; Hinweis „Update bereit“ in der Titelleiste; Veröffentlichen per
  Tag `vX.Y.Z` und GitHub Action
- Web-Build (`npm run web`) mit Demo-Modus `?demo` – Grundlage für eine spätere Mobil-/Web-Version

## Grenzen der aktuellen Version

- Nur **Windows** getestet; Installer ist nicht signiert (SmartScreen fragt beim ersten Installieren nach)
- **Sync nur mit Google Kalender** – ToDos werden nicht zwischen Geräten abgeglichen
- Google-Serien in einer anderen Zeitzone als der des PCs können rund um die Zeitumstellung um eine Stunde abweichen; `RDATE` wird nicht unterstützt
- Obsidian: Notizen nur lesen, nicht bearbeiten; Dataview-Abfragen, Formeln und eingebettete Notizen erscheinen als Text bzw. Link; kein Abgleich von ToDos im Tasks-Format
- Mehrtägige Termine mit Uhrzeit erscheinen in Tag und Woche pro Tag als eigenes Stück im Raster
- Ein einzeln geänderter Termin einer Google-Serie kann nicht in einen anderen Kalender wandern (dort wird er als eigener Termin angelegt)
- Discord: nur einzelne Termine lassen sich ankündigen (Serien: erst „Nur diesen Termin“), nur in Sprachkanälen oder mit Ort,
  keine Stage-Events; der Abgleich läuft nur, solange Ember Planner läuft
- Keine Zeitzonen-Auswahl (es gilt die Systemzeitzone)
- Kein Import von `.ics`-Dateien; Sicherungen gibt es nur in der Desktop-App, nicht im Web-Build
- Nur ganz gelöschte Termine kommen in den Papierkorb; „nur diesen“ / „diesen und folgende“ löschen macht `Strg+Z` rückgängig
- Ideen-Boards: keine Bilder, kein Freihandzeichnen, Zettel mit fester Breite; die Zusammenfassung ordnet nur, sie formuliert
  nichts neu (das ist für die Claude-Anbindung in Phase 4 vorgesehen); kein Import von `.canvas`-Dateien
- Feiertage, die nur in einzelnen Gemeinden gelten (z. B. Mariä Himmelfahrt in Teilen Bayerns), fehlen
