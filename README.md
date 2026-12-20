# Preiswerk – Inflation und Deflation

Der Kurs läuft als statische Website mit einer serverseitigen Netlify Function und Netlify Blobs. Enthalten sind zehn Fachkapitel, Abschlusstest, Selbstcheck, Lernübersichten, Lexikon und Galerie. Die 108 Aufgaben umfassen auch Teilaufgaben und Bonusfälle.

## Schnellstart für die Lehrkraft

1. Entpacken Sie das ZIP. Öffnen Sie für eine Vorschau am Computer die Datei `public/index.html`. Der Gastmodus läuft ohne Server. Für Videos empfehlen wir die bereitgestellte HTTPS-Seite.
2. Erstellen Sie auf GitHub ein möglichst privates Repository. Laden Sie den **Inhalt des entpackten Ordners** hoch. In der obersten Ebene müssen `netlify.toml`, `package.json`, `package-lock.json`, `public/` und `netlify/` liegen. Speichern Sie die Änderungen mit „Commit changes“.
3. Importieren Sie das Repository bei Netlify über „Add new project“ und „Import an existing project“. Wählen Sie GitHub und den gewünschten Branch. Lassen Sie das Basisverzeichnis leer. Die Konfiguration in `netlify.toml` setzt den Build-Befehl, Node 22, das Veröffentlichungsverzeichnis `public` und das Funktionsverzeichnis `netlify/functions`.
4. Legen Sie in den Projekteinstellungen unter „Environment variables“ die Variable `TEACHER_CODE` an. Verwenden Sie einen langen zufälligen, nur den zuständigen Lehrkräften bekannten Wert. Er muss der Function im Produktionskontext zur Verfügung stehen. Hinterlegen Sie ihn weder in GitHub noch in der Kursdatei. Starten Sie nach Änderungen ein neues Deployment. Es wird keine AUTH-Variable benötigt. Netlify stellt den Speicher beim ersten Zugriff bereit.
5. Rufen Sie die Produktionsadresse über HTTPS auf. Unter „Anmelden“ und „Lehrkraft“ geben Sie Klasse und Code ein. Eine Klasse ist eine frei vereinbarte Bezeichnung, etwa BK-1. Sie muss bei allen Beteiligten übereinstimmen. Groß- und Kleinschreibung und äußere Leerzeichen werden vereinheitlicht. Ein Lehrkraftcode gilt für **alle Klassen dieses Projekts**. Die Klassenwahl grenzt die Anzeige und die Aktionen ein. Für voneinander unabhängige Schulen oder Kollegien verwenden Sie getrennte Projekte.
6. Registrieren Sie ein Testkonto in der gleichen Klasse. Lösen Sie eine Aufgabe, warten Sie auf „Gespeichert“ und prüfen Sie nach Anmeldung auf einem zweiten Gerät das Ergebnis. Testen Sie auch den Lehrerzugang, bevor Sie die Adresse an die Klasse weitergeben. Bei nur statischem Datei-Hosting fehlen die Kontofunktionen.

## Unterricht

- Gäste speichern im lokalen Browserspeicher. Bei Registrierung ist die Übernahme des eigenen Gastfortschritts optional. Löschen Sie Gastdaten auf gemeinsam genutzten Geräten unter „Anmelden“. Melden Sie Konten nach der Arbeit ab. Auf dem Handy finden Sie die Navigation im Menü links oben.
- Ein Nickname ist je Klasse eindeutig. Die Passwörter werden mit individuellem Salt und scrypt verarbeitet. Sitzungen verwenden sichere HttpOnly-Cookies. Ein Passwortwechsel beendet bestehende Schülersitzungen. Die Lehrkraft setzt das neue Passwort direkt und gibt es vertraulich weiter.
- Nutzen Sie ein Konto jeweils nur auf einem Gerät zur aktiven Bearbeitung. Beim Wechsel laden Sie den Kurs neu. Unterschiedliche Bearbeitungsstände werden nicht automatisch zusammengeführt. Bei Speicherkonflikten sichern Sie lokale Antworten über „Meine Antworten“ und laden die Seite neu.
- Unter „Klassenraum“ können Sie die Ansicht aktualisieren, Lernstände pro Kapitel und Test einsehen, den Fortschritt einer Person oder der ganzen Klasse zurücksetzen und einzelne Schülerkonten entfernen. Der Klassenreset lässt die Konten bestehen und löscht auch XP, Galerie und Selbstcheck. Die Lehrkraft übt lokal als Gast.
- „Meine Antworten“ öffnet die gesammelten Aufgaben und Eingaben. Wählen Sie „PDF / Drucken“ und anschließend im Systemdialog „Als PDF speichern“. Auf iOS öffnen Sie die Druckvorschau und sichern das Dokument über „Teilen“ in Dateien. Die genaue Bedienung hängt vom Browser ab.
- Die Testauswertung erfasst den aktuellen Lösungsstand. Musterlösungen sind zugänglich und Freitexte werden selbst bewertet. Eignet sich zur Lernstandskontrolle, nicht als manipulationssichere Prüfung. XP werden je Aufgabe einmal gutgeschrieben. Ausgaben verringern das verfügbare Guthaben, der erreichte Level bleibt erhalten.
- Externe Inhalte erfordern Internet. Wenn eine Einbettung scheitert, nutzen Sie den externen Link oder die Lesefassung. Die Zusatzaufgaben bei LearningApps zählen nicht zum gespeicherten Stand.

## Redaktion und Betrieb

Die Kapitel folgen den 43 Folien. Die Übungen 1–30 wurden thematisch verteilt, die Teile von 15 getrennt. HH bezeichnet das PDF, die Textaufgaben 1.1–1.3 stammen aus dem weiteren Word-Dokument. Einige Formulierungen sind gekürzt oder präzisiert. Der Betriebsrahmen ist didaktisch ergänzt. Die Fallpersonen stammen aus der Präsentation.

Die Lohnrunde nutzt ausdrücklich die Näherungsregel. Exakte Rechnungen verwenden Faktoren. Bei 06 fehlt der Index, die Aufgabe fragt daher nach der Datenlücke. Die Kaufkraftänderung bei Übung 15c ist negativ. Die befristete Mehrwertsteuersenkung fand 2020 statt, 2021 wirkte der Vergleich mit dem Vorjahr. Die Meldung in Übung 29 ist ein historischer Aufgabentext. Die Videolösungen beruhen auf den mitgelieferten Erwartungshorizonten und ergänzend gesichteten Ausschnitten und Beschreibungen. Sie sind keine vollständigen Transkripte. Prüfen Sie die Filme und externe Links vor dem Unterricht.

Prüfen Sie vor der Freigabe die Nutzungsrechte der übernommenen Abbildungen und Übungen sowie die schulischen Vorgaben zu Hosting, Auftragsverarbeitung, externen Medien und Löschfristen. Ein privates Repository macht die Netlify-Seite nicht automatisch privat. Ergänzen Sie in `public/app.js` im Fußbereich die zuständige Stelle, Kontaktdaten und schulspezifischen Hinweise. Bestätigen Sie die redaktionelle Freigabe erst nach eigener Prüfung.

Inhalte stehen in `public/course.js`, Gestaltung in `public/style.css`, Interaktion in `public/app.js`. Die Aufgaben-IDs hängen von der Reihenfolge ab. Bei laufenden Klassen keine Aufgaben umsortieren. Der Datenspeicher heißt `preiswerk-v1`. Das Projekt enthält keine Anmeldedaten. Die Klassenanmeldung ist offen. Die einfache IP-Begrenzung ersetzt keinen umfassenden Missbrauchsschutz. Nicht mehr genutzte Lehrkraft-Sitzungen und technische Zähler können als inaktive Einträge im Store verbleiben.

## Technische Prüfung

Führen Sie mit Node ab 22.12 im Projektverzeichnis `npm ci` und anschließend `node test.mjs` aus. Der Test startet einen isolierten lokalen Netlify-Blobs-Server, verwendet fiktive Zugangsdaten und entfernt sein Testverzeichnis. Er verändert keine Produktivdaten. Für den Produktivbetrieb sind ein erfolgreicher Netlify-Build und ein Test auf der eigenen URL erforderlich.

[Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) · [Netlify Functions](https://docs.netlify.com/build/functions/overview/)
