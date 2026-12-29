// A suggested first test is distinct from a prize requirement or an unexplored area.
window.CMGuide=(()=>{
 const words={
  aside:["To przykład do testów. Pierwsze litery już nagrodzono.","Use this as a test case. First Letters has already been awarded.","È un esempio di prova. Il premio First Letters è stato assegnato.","Exemple de test. Le prix First Letters a déjà été attribué.","Testbeispiel. Der Preis First Letters wurde bereits vergeben.","Παράδειγμα δοκιμής. Το βραβείο First Letters έχει ήδη απονεμηθεί."],
  segments:["Fragmenty w próbce","Sampled segments","Segmenti campionati","Segments échantillonnés","Erfasste Segmente","Τμήματα δείγματος"],
  points:["Punkty w próbce","Sampled points","Punti campionati","Points échantillonnés","Stichprobenpunkte","Σημεία δείγματος"],
  index:["Zakres mapy","Map scope","Copertura della mappa","Étendue de la carte","Umfang der Karte","Εύρος του χάρτη"],
  align:["W 3D zobaczysz powierzchnię. Położenie liter trzeba dopasować osobno.","The 3D view shows the surface. Letter positions require separate alignment.","La vista 3D mostra la superficie. La posizione delle lettere va allineata a parte.","La vue 3D montre la surface. Les lettres doivent être alignées séparément.","Die 3D-Ansicht zeigt die Fläche. Die Buchstaben müssen separat zugeordnet werden.","Η προβολή 3D δείχνει την επιφάνεια. Τα γράμματα χρειάζονται ξεχωριστή αντιστοίχιση."],
  location:["Pokaż powierzchnię w 3D","View the surface in 3D","Vedi la superficie in 3D","Voir la surface en 3D","Fläche in 3D ansehen","Δες την επιφάνεια σε 3D"],
  line:["Fragment wiersza z odczytem","Line excerpt and reading","Riga e lettura","Extrait de ligne et lecture","Zeilenausschnitt mit Lesung","Τμήμα γραμμής και ανάγνωση"],
  start:["Wybierz zwój","Choose a scroll","Scegli un rotolo","Choisir un rouleau","Rolle wählen","Επιλογή κυλίνδρου"],
  headline:["Co chcesz zrobić?","What do you want to do?","Cosa vuoi fare?","Que voulez-vous faire ?","Was möchtest du tun?","Τι θέλεις να κάνεις;"],
  grand:["Rozwinąć zwój","Unroll a scroll","Srotolare un rotolo","Dérouler un rouleau","Eine Rolle entrollen","Να ξετυλίξω κύλινδρο"],
  title:["Odnaleźć tytuł","Find the title","Trovare il titolo","Trouver le titre","Den Titel finden","Να βρω τον τίτλο"],
  ink:["Wykryć atrament","Detect ink","Rilevare l’inchiostro","Détecter l’encre","Tinte erkennen","Εντοπισμός μελανιού"],
  tool:["Ulepszyć narzędzie","Improve a tool","Migliorare uno strumento","Améliorer un outil","Ein Werkzeug verbessern","Να βελτιώσω ένα εργαλείο"],
  recommended:["Proponowany zwój","Suggested scroll","Rotolo suggerito","Rouleau conseillé","Vorgeschlagene Rolle","Προτεινόμενος κύλινδρος"],
  change:["Zmień zwój","Change scroll","Cambia rotolo","Changer de rouleau","Rolle wechseln","Αλλαγή κυλίνδρου"],
  picked:["Wybrany zwój","Selected scroll","Rotolo scelto","Rouleau choisi","Ausgewählte Rolle","Επιλεγμένος κύλινδρος"],
  only:["Jedyny zwój w tej kategorii","Only eligible scroll","Unico rotolo ammesso","Seul rouleau admis","Einzige zugelassene Rolle","Μόνος επιλέξιμος κύλινδρος"],
  all:["Wszystkie 13 zwojów","All 13 scrolls","Tutti i 13 rotoli","Les 13 rouleaux","Alle 13 Rollen","Και οι 13 κύλινδροι"],
  example:["Przykład do testu","Test example","Esempio per il test","Exemple pour le test","Testbeispiel","Παράδειγμα δοκιμής"],
  part:["Zwój częściowo rozwinięty. Dokładny odsetek jest nieznany.","Partly unrolled. The exact percentage is unknown.","Srotolato in parte. Percentuale ignota.","Déroulé en partie. Pourcentage inconnu.","Teilweise entrollt. Anteil unbekannt.","Μερικό ξετύλιγμα. Άγνωστο ποσοστό."],
  extent:["Nie wiemy, ile rozwinięto.","Extent of unrolling unknown.","Estensione dello srotolamento ignota.","Étendue du déroulement inconnue.","Umfang der Entrollung unbekannt.","Άγνωστη έκταση ξετυλίγματος."],
  core:["zachowanego rdzenia","of the surviving core","del nucleo conservato","du cœur conservé","des erhaltenen Kerns","του σωζόμενου πυρήνα"],
  approx:["Rozwinięto około","Estimated unrolled fraction","Srotolamento stimato","Déroulement estimé","Geschätzt entrollt","Εκτιμώμενο ξετύλιγμα"],
  grandAim:["Rozwiń cyfrowo jeden z 13 zwojów w całości i pokaż czytelny tekst.","Digitally unroll one of 13 scrolls in full and show legible text.","Srotola digitalmente per intero uno dei 13 rotoli e mostra il testo leggibile.","Déroulez entièrement l’un des 13 rouleaux et rendez le texte lisible.","Entrolle eine der 13 Rollen vollständig digital und zeige lesbaren Text.","Ξετύλιξε ψηφιακά έναν από τους 13 κυλίνδρους πλήρως και δείξε αναγνώσιμο κείμενο."],
  first:["Pierwsze miejsce","First place","Primo posto","Première place","Erster Platz","Πρώτη θέση"],
  until:["Termin","Deadline","Scadenza","Date limite","Frist","Προθεσμία"],
  where:["Od czego zacząć","Where to start","Da dove iniziare","Par où commencer","Erster Schritt","Πρώτο βήμα"],
  why211:["Papirolodzy odczytali tu 11 liter. Ich odczyt posłuży Ci do sprawdzenia własnej metody.","Papyrologists read 11 letters here. Use their reading to check your method.","I papirologi hanno letto 11 lettere. Usa la lettura per verificare il metodo.","Les papyrologues ont lu 11 lettres. Utilisez cette lecture pour tester votre méthode.","Papyrologen lasen hier 11 Buchstaben. Prüfe deine Methode an dieser Lesung.","Οι παπυρολόγοι διάβασαν 11 γράμματα. Χρησιμοποίησε την ανάγνωση για να ελέγξεις τη μέθοδό σου."],
  step211:["Zacznij od końca pokazanego wiersza. Odszukaj go na powierzchni w skanie. Sprawdź, czy dalej da się śledzić ten sam arkusz bez przeskoku na sąsiedni.","Start at the end of the line shown. Locate it on the scanned surface. Can you follow the same sheet farther without jumping to the next one?","Parti dalla fine della riga mostrata. Ritrovala sulla superficie scansionata e prova a seguire lo stesso foglio senza passare a quello vicino.","Partez de la fin de la ligne illustrée. Repérez-la sur la surface scannée. Pouvez-vous suivre la même feuille sans passer à sa voisine ?","Suche das gezeigte Zeilenende auf der gescannten Fläche. Kannst du dem Blatt weiter folgen, ohne zum nächsten zu springen?","Ξεκίνα από το τέλος της γραμμής. Εντόπισέ την στη σαρωμένη επιφάνεια. Συνέχισε στο ίδιο φύλλο χωρίς να περάσεις στο διπλανό."],
  read:["Zobacz odczyt","View the reading","Vedi la lettura","Voir la lecture","Lesung ansehen","Δες την ανάγνωση"],
  next:["Znajdź pokazany fragment w skanie. Sprawdź, czy potrafisz prześledzić ten sam arkusz poza krawędzią obrazu.","Locate the passage in the scan. Try to follow the same sheet beyond the edge of the image.","Trova il passo nella scansione. Prova a seguire lo stesso foglio oltre il bordo dell’immagine.","Repérez le passage dans le scan. Suivez la même feuille au-delà du bord de l’image.","Finde die Stelle im Scan und verfolge dasselbe Blatt über den Bildrand hinaus.","Βρες το απόσπασμα στη σάρωση. Ακολούθησε το ίδιο φύλλο πέρα από το όριο της εικόνας."],
  predict:["Sprawdź, czy jasne ślady na mapie pokrywają się z jednym arkuszem w skanie. Model może pomylić włókna z literami.","Check whether bright marks on the map follow one sheet in the scan. A model can mistake fibres for letters.","Controlla se i segni chiari seguono un solo foglio nella scansione. Il modello può confondere fibre e lettere.","Vérifiez si les traces claires suivent une seule feuille dans le scan. Le modèle peut confondre fibres et lettres.","Prüfe, ob die hellen Spuren im Scan auf demselben Blatt liegen. Das Modell kann Fasern für Buchstaben halten.","Έλεγξε αν τα φωτεινά ίχνη ανήκουν σε ένα φύλλο στη σάρωση. Το μοντέλο μπορεί να μπερδέψει ίνες και γράμματα."],
  model:["Wynik modelu","Model prediction","Previsione del modello","Prédiction du modèle","Modellvorhersage","Πρόβλεψη μοντέλου"],
  viewMap:["Sprawdź mapę","Inspect the map","Esamina la mappa","Examiner la carte","Karte prüfen","Έλεγχος χάρτη"],
  scan:["W katalogu jest skan bez wskazanego fragmentu na start. Wybierz na przekroju dwie wyraźnie oddzielone warstwy i spróbuj prześledzić jedną z nich w kolejnych przekrojach.","The catalogue lists a scan with no starting segment. Find two clearly separated layers in a slice and follow one through adjacent slices.","Il catalogo riporta una scansione senza segmento iniziale. Cerca due strati distinti e seguine uno nelle sezioni adiacenti.","Le catalogue indique un scan sans segment de départ. Repérez deux couches distinctes et suivez-en une sur les coupes voisines.","Der Katalog enthält einen Scan ohne Startsegment. Suche zwei getrennte Schichten und verfolge eine in benachbarten Schnitten.","Ο κατάλογος δίνει σάρωση χωρίς αρχικό τμήμα. Βρες δύο διακριτές στρώσεις σε μια τομή και ακολούθησε τη μία στις επόμενες."],
  data:["Otwórz dane skanu","Open scan data","Apri i dati della scansione","Voir les données du scan","Scandaten öffnen","Δες τα δεδομένα σάρωσης"],
  noNew:["To miejsce już badano. Przed dalszą pracą sprawdź, dokąd sięgają opublikowane powierzchnie. Puste pole na mapie nie dowodzi, że miejsce jest niezbadane.","This area has been studied. Check the extent of published surfaces before going further. An empty map cell does not establish that an area is unexplored.","Questa zona è già stata studiata. Verifica fin dove arrivano le superfici pubblicate. Una casella vuota non prova che la zona sia inesplorata.","Cette zone a déjà été étudiée. Vérifiez la limite des surfaces publiées. Une case vide ne prouve pas qu’une zone soit inexplorée.","Dieser Bereich wurde bereits untersucht. Prüfe die Grenzen veröffentlichter Flächen. Ein leeres Feld belegt kein unerforschtes Gebiet.","Η περιοχή έχει ήδη μελετηθεί. Έλεγξε τα όρια των δημοσιευμένων επιφανειών. Ένα κενό κελί δεν αποδεικνύει ανεξερεύνητη περιοχή."],
  status1447:["W zwoju zauważono litery. Dla obrazu w062 nie znaleźliśmy opublikowanej transkrypcji.","Letters have been reported. We found no published transcription for w062.","Sono state segnalate lettere. Non abbiamo trovato trascrizioni pubblicate per w062.","Des lettres ont été signalées. Nous n’avons pas trouvé de transcription publiée pour w062.","Buchstaben wurden gemeldet. Für w062 fanden wir keine veröffentlichte Transkription.","Αναφέρθηκαν γράμματα. Δεν βρήκαμε δημοσιευμένη μεταγραφή για το w062."],
  titleStart:["Sprawdź koniec tekstu. W przewidywanym miejscu tytułu dotąd nie wykryto atramentu. Brakuje górnych wierszy. Dokładne miejsce pozostaje nieznane.","Check the end of the text. No ink has been detected in the expected title area. Upper rows are missing. The exact location is unknown.","Esamina la fine del testo. Nessun inchiostro rilevato nella zona attesa del titolo. Mancano le righe superiori. Posizione esatta ignota.","Examinez la fin du texte. Aucune encre détectée à l’emplacement présumé du titre. Les lignes du haut manquent. Position exacte inconnue.","Prüfe das Textende. Am vermuteten Titelort wurde bisher keine Tinte erkannt. Obere Zeilen fehlen. Der genaue Ort ist unbekannt.","Έλεγξε το τέλος του κειμένου. Δεν έχει εντοπιστεί μελάνι στην αναμενόμενη θέση του τίτλου. Λείπουν οι πάνω γραμμές. Η ακριβής θέση είναι άγνωστη."],
  titleRule:["Dołącz powierzchnię w formacie TIFXYZ i obraz tytułu z otoczeniem i podziałką 1 cm. Odczyt ocenią papirolodzy.","Include a TIFXYZ surface and an image of the title with context and a 1 cm scale. Papyrologists will judge legibility.","Allega la superficie TIFXYZ e l’immagine del titolo con contesto e scala di 1 cm. I papirologi valuteranno la leggibilità.","Joignez une surface TIFXYZ et l’image du titre avec le contexte et une échelle de 1 cm. Les papyrologues jugeront la lisibilité.","Reiche eine TIFXYZ-Fläche und das Titelbild mit Kontext und 1-cm-Maßstab ein. Papyrologen beurteilen die Lesbarkeit.","Υπέβαλε επιφάνεια TIFXYZ και εικόνα τίτλου με τα γύρω στοιχεία και κλίμακα 1 εκ. Οι παπυρολόγοι κρίνουν την αναγνωσιμότητα."],
  inkStart:["Przygotuj jedną metodę dla całej trzynastki. Przed treningiem wyłącz z każdego skanu obszar zarezerwowany do oceny.","Build one method for all 13. Before training, exclude the evaluation region of each scan.","Prepara un unico metodo per tutti e 13. Escludi da ogni scansione la zona di valutazione prima dell’addestramento.","Préparez une méthode pour les 13. Avant l’entraînement, excluez de chaque scan la zone d’évaluation.","Entwickle eine Methode für alle 13. Schließe vor dem Training den Testbereich jedes Scans aus.","Ετοίμασε μία μέθοδο και για τους 13. Πριν από την εκπαίδευση εξαίρεσε την περιοχή αξιολόγησης κάθε σάρωσης."],
  reserve:["Do oceny służy jedna trzecia oryginalnego skanu o najwyższych wartościach Z. Nie ucz na tym samym obszarze fizycznym w żadnej rekonstrukcji.","The highest-Z third of the original scan is reserved. Never train on that physical region in any reconstruction.","È riservato il terzo con Z più alta della scansione originale. Non usare la stessa zona fisica per addestrare in alcuna ricostruzione.","Le tiers aux Z les plus élevés du scan initial est réservé. Excluez cette région physique de l’entraînement dans toute reconstruction.","Das Drittel mit den höchsten Z-Werten des Originalscans ist reserviert. Dieser Bereich darf in keiner Rekonstruktion zum Training dienen.","Το τρίτο της αρχικής σάρωσης με τις υψηλότερες τιμές Ζ δεσμεύεται. Μην εκπαιδεύεις στην ίδια φυσική περιοχή σε καμία ανακατασκευή."],
  inkRule:["Przy wykrywaniu atramentu podawaj wyłącznie pojedynczy wycinek skanu o boku do 2,5 mm, bez gotowych powierzchni.","At inference use only one scan crop, up to 2.5 mm per side, without segmented surfaces.","In inferenza usa solo un ritaglio di scansione con lato fino a 2,5 mm, senza superfici segmentate.","En prédiction, utilisez un seul extrait du scan de 2,5 mm de côté maximum, sans surfaces segmentées.","Nutze zur Vorhersage nur einen Scanausschnitt bis 2,5 mm je Seite, ohne segmentierte Flächen.","Για πρόβλεψη δώσε μόνο ένα τμήμα σάρωσης έως 2,5 χιλ. ανά πλευρά, χωρίς έτοιμες επιφάνειες."],
  toolStart:["Wybierz powtarzalny krok, np. znalezienie fragmentu po numerze skanu. Porównaj liczbę błędów i czas z dotychczasową metodą na tych samych przykładach.","Pick a repeatable task such as finding a segment by scan ID. Compare errors and time against the existing method on the same examples.","Scegli un compito ripetibile, come cercare un segmento per ID di scansione. Confronta errori e tempi con il metodo attuale sugli stessi esempi.","Choisissez une tâche comme retrouver un segment par identifiant de scan. Comparez erreurs et durée avec la méthode actuelle sur les mêmes exemples.","Wähle eine Aufgabe wie die Segmentsuche per Scan-ID. Vergleiche Fehler und Zeit mit dem bisherigen Verfahren an denselben Beispielen.","Διάλεξε εργασία όπως η εύρεση τμήματος μέσω κωδικού σάρωσης. Σύγκρινε σφάλματα και χρόνο με την παλιά μέθοδο στα ίδια παραδείγματα."],
  toolRule:["Udostępnij rozwiązanie, instrukcję i przykład, na którym ktoś powtórzy pomiar. Zwój jest tu przykładem do testów.","Share the solution, instructions and an example others can measure. The scroll is a test case.","Pubblica soluzione, istruzioni ed esempio ripetibile. Il rotolo è un caso di prova.","Publiez la solution, les instructions et un exemple reproductible. Le rouleau sert de test.","Veröffentliche Lösung, Anleitung und ein nachvollziehbares Beispiel. Die Rolle dient als Testfall.","Δημοσίευσε λύση, οδηγίες και παράδειγμα για επανάληψη της μέτρησης. Ο κύλινδρος είναι παράδειγμα δοκιμής."],
  grandRule:["Rozwiń całą stronę przeznaczoną do pisania. W każdej liczonej kolumnie musi dać się rozpoznać co najmniej 70% zachowanych znaków, litera po literze.","Unroll the full writing side. At least 70% of surviving characters in each counted column must be identifiable letter by letter.","Srotola tutto il lato di scrittura. In ogni colonna conteggiata occorre riconoscere almeno il 70% dei caratteri conservati, lettera per lettera.","Déroulez toute la face écrite. Chaque colonne comptée doit permettre de reconnaître au moins 70 % des signes conservés, lettre par lettre.","Entrolle die gesamte Schreibseite. In jeder gewerteten Kolumne müssen mindestens 70 % der erhaltenen Zeichen einzeln lesbar sein.","Ξετύλιξε όλη την όψη γραφής. Σε κάθε προσμετρώμενη στήλη πρέπει να αναγνωρίζεται τουλάχιστον το 70% των σωζόμενων χαρακτήρων, γράμμα προς γράμμα."],
  auto:["Zautomatyzuj rozwijanie. Limit pracy ręcznej to 8 udokumentowanych godzin. Oddziel miejsca treningu od miejsc predykcji na każdym etapie.","Automate unrolling. Document up to 8 hours of human input. Keep training and prediction areas separate at every stage.","Automatizza lo srotolamento. Documenta fino a 8 ore di lavoro manuale. Separa sempre zone di addestramento e previsione.","Automatisez le déroulement. Documentez les interventions manuelles, limitées à 8 h. Séparez les zones d’entraînement et de prédiction à chaque étape.","Automatisiere das Entrollen. Dokumentiere höchstens 8 Stunden Handarbeit. Trenne Training und Vorhersage in jedem Schritt räumlich.","Αυτοματοποίησε το ξετύλιγμα. Κατάγραψε έως 8 ώρες ανθρώπινης εργασίας. Διαχώρισε χωρικά εκπαίδευση και πρόβλεψη σε κάθε βήμα."],
  privacy:["Nie publikuj odkrycia przed oficjalnym ogłoszeniem wyników.","Keep discoveries private until the official announcement.","Non pubblicare la scoperta prima dell’annuncio ufficiale.","Gardez la découverte confidentielle jusqu’à l’annonce officielle.","Halte die Entdeckung bis zur offiziellen Bekanntgabe vertraulich.","Μη δημοσιεύσεις την ανακάλυψη πριν από την επίσημη ανακοίνωση."],
  rules:["Co trzeba dostarczyć","What to deliver","Cosa presentare","Résultats attendus","Was einzureichen ist","Τι να υποβάλεις"],
  official:["Pełny regulamin i wyjątki","Full rules and exceptions","Regolamento ed eccezioni","Règlement et exceptions","Regeln und Ausnahmen","Κανονισμός και εξαιρέσεις"],
  prior:["Co już zrobiono","Previous work","Lavori precedenti","Travaux antérieurs","Bisherige Arbeiten","Προηγούμενες εργασίες"],
  more:["Nagrody i wcześniejsze wyniki","Prizes and past results","Premi e risultati precedenti","Prix et résultats précédents","Preise und bisherige Ergebnisse","Βραβεία και αποτελέσματα"],
  ids:["Dopuszczone skany","Eligible scans","Scansioni ammesse","Scans admis","Zugelassene Scans","Επιλέξιμες σαρώσεις"],
  tools:["Narzędzia zaawansowane","Advanced tools","Strumenti avanzati","Outils avancés","Erweiterte Werkzeuge","Εργαλεία για προχωρημένους"],
  plan:["Plan badań","Research plan","Piano di ricerca","Plan de recherche","Forschungsplan","Σχέδιο έρευνας"],
  coverage:["Gdzie zaznaczono powierzchnię papirusu","Where the papyrus surface was traced","Dove è stata tracciata la superficie","Surface du papyrus déjà tracée","Erfasste Papyrusoberfläche","Πού χαράχτηκε η επιφάνεια"],
  legend:["Turkusowe pola pokazują, gdzie badacze wyznaczyli powierzchnię papirusu. Im jaśniejsze pole, tym więcej punktów w próbce. Ciemne pola mogą wypadać nawet poza zwojem.","Teal cells show where researchers traced papyrus. Brighter cells have more sampled points. Dark cells can even lie outside the scroll.","Le celle turchesi indicano il papiro tracciato. Più sono chiare, più punti contengono. Le celle scure possono trovarsi fuori dal rotolo.","Les cases turquoise montrent le papyrus tracé. Plus elles sont claires, plus elles contiennent de points. Les cases sombres peuvent même être hors du rouleau.","Türkis zeigt erfassten Papyrus. Hellere Felder enthalten mehr Stichprobenpunkte. Dunkle Felder können sogar außerhalb der Rolle liegen.","Το τιρκουάζ δείχνει τη χαρτογραφημένη επιφάνεια. Πιο φωτεινά κελιά έχουν περισσότερα σημεία. Τα σκοτεινά μπορεί να βρίσκονται εκτός κυλίνδρου."],
  explain:["Kliknij pole, żeby sprawdzić, z którego fragmentu pochodzą punkty. Kolor nie oznacza atramentu ani szansy na odkrycie.","Select a cell to see which segment its points come from. Colour indicates neither ink nor discovery potential.","Seleziona una cella per vedere l’origine dei punti. Il colore non indica inchiostro né probabilità di scoperta.","Sélectionnez une case pour trouver les segments d’origine. La couleur n’indique ni encre ni probabilité de découverte.","Wähle ein Feld, um die zugehörigen Segmente zu sehen. Die Farbe zeigt weder Tinte noch Fundchancen.","Επίλεξε κελί για να δεις από ποιο τμήμα προέρχονται τα σημεία. Το χρώμα δεν δείχνει μελάνι ή πιθανότητα ανακάλυψης."],
  docs:["Jakie dane mamy dla pozostałych zwojów","Data available for other scrolls","Dati per gli altri rotoli","Données des autres rouleaux","Daten der anderen Rollen","Δεδομένα για άλλους κυλίνδρους"],
  wrap:["Które owinięcia mają opis","Which wraps have labels","Spire con etichette","Enroulements identifiés","Beschriftete Wicklungen","Περιελίξεις με ετικέτα"],
  side:["Z boku","Side","Lato","Profil","Seite","Πλάι"],
  end:["Od czoła","End","Estremità","Bout","Stirnseite","Άκρο"],
  other:["Drugi bok","Other side","Altro lato","Autre profil","Zweite Seite","Άλλη πλευρά"],
  mapHelp:["Sprawdź, gdzie zaznaczono papirus w skanie.","See where papyrus was traced in a scan.","Vedi dove è stato tracciato il papiro.","Localisez le papyrus tracé.","Sieh, wo Papyrus erfasst wurde.","Δες πού χαρτογραφήθηκε πάπυρος."],
  modelHelp:["Obróć zwój i zobacz kształt warstw.","Rotate the scroll to inspect its shape.","Ruota il rotolo ed esamina la forma.","Faites tourner le rouleau pour voir sa forme.","Drehe die Rolle, um ihre Form zu prüfen.","Περίστρεψε τον κύλινδρο για να δεις τη μορφή του."],
  pointHelp:["Masz współrzędne w skanie? Znajdź najbliższy punkt na zapisanej powierzchni.","Have scan coordinates? Find the nearest point on a stored surface.","Hai le coordinate? Trova il punto più vicino su una superficie.","Vous avez des coordonnées ? Trouvez le point le plus proche sur une surface.","Scankoordinaten bekannt? Suche den nächsten Punkt auf einer Fläche.","Έχεις συντεταγμένες; Βρες το πλησιέστερο σημείο σε μια επιφάνεια."],
  inkHelp:["Powiększ odczyt lub sprawdź, co zaznaczył model.","Enlarge a reading or inspect a model prediction.","Ingrandisci una lettura o esamina una previsione.","Agrandissez une lecture ou examinez une prédiction.","Vergrößere Lesungen oder prüfe Modellvorhersagen.","Μεγέθυνε μια ανάγνωση ή δες μια πρόβλεψη."],
  timeHelp:["Przejrzyj publikacje według dat.","Browse dated publications.","Sfoglia le pubblicazioni per data.","Parcourez les publications par date.","Sieh Publikationen nach Datum.","Δες δημοσιεύσεις ανά ημερομηνία."],
  scansHelp:["Porównaj daty i rozdzielczości skanów.","Compare scan dates and resolutions.","Confronta date e risoluzioni delle scansioni.","Comparez dates et résolutions des scans.","Vergleiche Scandaten und Auflösungen.","Σύγκρινε ημερομηνίες και αναλύσεις σαρώσεων."],
  joinsHelp:["Sprawdź powiązania między fragmentami.","Check links between fragments.","Verifica i legami fra frammenti.","Vérifiez les liens entre fragments.","Prüfe Verbindungen zwischen Fragmenten.","Έλεγξε τις σχέσεις μεταξύ τμημάτων."],
  nextView:["Zmień widok","Change view","Cambia vista","Changer de vue","Ansicht wechseln","Αλλαγή προβολής"],
  condition:["Przed startem sprawdź aktualny regulamin.","Check the current rules before starting.","Controlla il regolamento attuale prima di iniziare.","Consultez le règlement actuel avant de commencer.","Prüfe vor Beginn die aktuellen Regeln.","Έλεγξε τους ισχύοντες κανόνες πριν αρχίσεις."],
  expired:["Termin minął","Deadline passed","Termine scaduto","Échéance passée","Frist abgelaufen","Η προθεσμία έληξε"],
  progress:["Najlepszy wkład miesiąca","Best monthly contribution","Miglior contributo mensile","Meilleure contribution du mois","Bester Beitrag des Monats","Καλύτερη συνεισφορά του μήνα"],
  lost:["Brak takiego wyboru. Pokazujemy przykład.","Selection unavailable. Showing an example.","Scelta non disponibile. Ecco un esempio.","Choix indisponible. Voici un exemple.","Auswahl nicht verfügbar. Beispiel angezeigt.","Μη διαθέσιμη επιλογή. Προβάλλεται παράδειγμα."],
  onlyTool:["Poza listą Grand Prize i 3D Ink. Możesz przetestować narzędzie na dostępnych danych.","Outside the Grand Prize and 3D Ink list. Use available data to test a tool.","Fuori dall’elenco Grand Prize e 3D Ink. Puoi provare uno strumento sui dati disponibili.","Hors liste Grand Prize et 3D Ink. Testez un outil sur les données disponibles.","Nicht für Grand Prize und 3D Ink gelistet. Teste ein Werkzeug mit verfügbaren Daten.","Εκτός λίστας Grand Prize και 3D Ink. Δοκίμασε εργαλείο στα διαθέσιμα δεδομένα."],
  empty:["Brak skanu w tym katalogu. Zacznij od sprawdzenia źródeł karty.","No scan in this catalogue. Check the record sources first.","Nessuna scansione in catalogo. Controlla prima le fonti della scheda.","Aucun scan ici. Consultez les sources de la fiche.","Kein Scan im Katalog. Prüfe zuerst die Quellen.","Δεν υπάρχει σάρωση στον κατάλογο. Έλεγξε πρώτα τις πηγές."],
  open:["Otwórz kartę","Open record","Apri scheda","Ouvrir la fiche","Eintrag öffnen","Άνοιγμα καρτέλας"],
  moreScroll:["Pozostałe zwoje","Other scrolls","Altri rotoli","Autres rouleaux","Weitere Rollen","Άλλοι κύλινδροι"],
  known:["Z odczytem","With readings","Con letture","Avec lectures","Mit Lesungen","Με αναγνώσεις"],
  maps:["Z mapą modelu","With predictions","Con previsioni","Avec prédictions","Mit Vorhersage","Με προβλέψεις"],
  onlyScan:["Skan bez wskazanego fragmentu","Scan without a starting segment","Scansione senza segmento iniziale","Scan sans segment de départ","Scan ohne Startsegment","Σάρωση χωρίς αρχικό τμήμα"]
 };
 const t=k=>CM.pick(...words[k]);
 const {volumes,past,groups,money,date,ended}=CMPrizes;
 const modes={grand:'2027-grand-prize',title:'first-title-prize',ink:'3d-ink-detection-prize',tool:'progress-prizes'};
 const example='PHerc0211',paris='PHercParis4',edition='2026-12-29';
 const groupOf=id=>volumes[id]?'grand':id===paris?'title':'tool';
 const url=(id,mode=groupOf(id))=>'#badania/'+id+'/'+mode;
 const allowed=(d,m)=>m==='tool'||(m==='title'?d.id===paris:!!volumes[d.id]);
 const rule=(m)=>'https://scrollprize.org/prizes#'+modes[m];
 const fold=(title,body,attrs='')=>'<details class="cg-fold" '+attrs+'><summary>'+title+'</summary><div>'+body+'</div></details>';
 const paragraph=s=>s?'<p>'+s+'</p>':'';
 function reference(d,events){
  const read=events.find(e=>e[1]===d.id&&d.id!==paris&&d.photos.some(p=>p.f===e[3]));
  const i=d.seg.findIndex(s=>s[3]&&(d.id!=='PHerc1447'||s[0]==='20260928183145'));
  const segment=d.seg[i];
  const base='#atlas/ink/'+d.id+'/';
  if(read)return {kind:'known',file:read[3],caption:d.id===example?t('line'):read[2],target:base+read[0],cta:t('read'),source:read[4]};
  if(segment&&d.id!==paris)return {kind:'maps',file:segment[3],caption:t('model')+' · '+segment[1],target:base+edition+'/s'+i,cta:t('viewMap'),source:segment[4]};
  return {kind:'onlyScan',file:d.photos[0]?.f,caption:d.photos[0]?.t,target:d.vol?d.links[0][1]:'#obiekt/'+d.id,cta:t(d.vol?'data':'open'),source:d.links[0][1]};
 }
 function extent(d,ref){
  if(d.pct!=null)return d.id==='PHerc1667'?'100% '+t('core'):t('approx')+' '+d.pct+'%';
  return t(d.seg.length||ref.kind==='known'?'part':'extent');
 }
 function scans(ids,all,esc){
  return '<h3>'+t('ids')+'</h3>'+ids.map(id=>'<div class="cg-ids"><a href="'+esc(all.get(id).links[0][1])+'">'+esc(all.get(id).label)+' ↗</a>'+volumes[id].map(v=>'<code>'+esc(v)+'</code>').join('')+'</div>').join('');
 }
 function recipe(m,id,all,esc,ext){
  const body={
   grand:['grandRule','auto','privacy'],title:['titleRule','privacy'],ink:['inkRule','reserve'],tool:['toolRule']
  }[m].map(k=>'<li>'+t(k)+'</li>').join('');
  return '<ul>'+body+'</ul>'+(m==='grand'?scans([id],all,esc):m==='ink'?scans(Object.keys(volumes),all,esc):'')+
   paragraph(ext(rule(m),t('official')));
 }
 function alternatives(id,all,events,esc){
  const options=Object.keys(volumes).map(key=>all.get(key));
  const sets=['known','maps','onlyScan'].map(k=>{
   const rows=options.filter(d=>reference(d,events).kind===k);
   return '<div><b>'+t(k)+'</b><div class="cg-options">'+rows.map(d=>'<a href="'+url(d.id)+'" '+(d.id===id?'aria-current="true"':'')+'>'+esc(d.label)+'</a>').join('')+'</div></div>';
  });
  return '<details class="cg-choose"><summary>'+t('change')+' <span>('+options.length+')</span></summary><div>'+sets.join('')+'</div></details>';
 }
 function caseView(d,m,{events,cards,esc,ext},embedded=false){
  const all=new Map(cards.map(x=>[x.id,x])),id=d.id,ref=reference(d,events);
  const [name,amount,day,,goal]=groups.find(group=>group[3]===modes[m]);
  const closed=ended(day),isInk=m==='ink',grand=m==='grand',isTool=m==='tool';
  const header=isInk?t('all'):esc(d.label);
  const stage=isInk?'':extent(d,ref);
  const intro=grand?t('grandAim'):goal;
  const why=grand?(id===example?t('why211'):id==='PHerc1447'&&ref.kind==='maps'?t('status1447'):ref.kind==='known'?esc(ref.caption)+'.':''):isTool&&groupOf(id)==='tool'?t('onlyTool'):'';
  const step=grand?t(id===example?'step211':ref.kind==='known'?'next':ref.kind==='maps'?'predict':'scan'):isTool&&!d.vol?t('empty'):t(m+'Start');
  const label=grand?t(id===example?'recommended':'picked'):t(isTool?'example':'only');
  const href=closed||isInk?rule(m):isTool?'#obiekt/'+id:ref.target;
  const cta=closed||isInk?t('official'):isTool?t('open'):ref.cta;
  const btn='<a class="cg-btn" href="'+esc(href)+'">'+cta+(href.startsWith('#')?' →':' ↗')+'</a>';
  const award='<div class="cg-award"><div><strong>'+esc(name)+'</strong><span>'+(grand?t('first')+' · ':isTool?t('progress')+' · ':'')+money(amount)+'</span><span class="'+(closed?'cg-late':'')+'">'+t(closed?'expired':'until')+' · '+date(day)+' · 23:59 PT</span></div><p>'+intro+'</p></div>';
  const prior=past(id).slice(0,3).map(w=>'<article><b>'+ext(w.url,w.winners)+'</b> · '+date(w.date)+' · '+esc(w.prize)+paragraph(esc(CM.pick(...w.result)))+'</article>').join('');
  const photo=ref.file?'<figure><a href="'+esc(isTool?href:ref.target)+'"><img alt="'+esc(d.label+' · '+ref.caption)+'" src="media/'+esc(ref.file)+'"></a><figcaption>'+esc(ref.caption)+' · '+ext(ref.source,'© VC')+'</figcaption></figure>':'';
  const technical=[];
  if(!embedded&&(d.seg.length||ref.kind==='known'))technical.push(['gaps',t('coverage'),'mapHelp']);
  if(d.photos.some(p=>p.f.endsWith('-model.webp')))technical.push(['model','3D','modelHelp']);
  if(ref.kind!=='onlyScan')technical.push(['ink',t(ref.kind==='known'?'read':'viewMap'),'inkHelp']);
  if(d.scans.length)technical.push(['scans','CT','scansHelp']);
  const tools=technical.map(([v,title,hint])=>'<a href="'+(v==='ink'?esc(ref.target):'#atlas/'+v+'/'+id+'/'+edition+(v==='gaps'?'/ZX':''))+'"><b>'+title+' →</b><span>'+t(hint)+'</span></a>').join('');
  const choose=grand&&!embedded?alternatives(id,all,events,esc):isTool&&!embedded?'<a class="link" href="#zbiory">'+t('moreScroll')+' →</a>':'';
  const record='<a href="#obiekt/'+id+'">'+t('open')+' →</a>';
  // These references identify surfaces, never letter coordinates.
  const surfaces={PHerc0211:'20261028201525',PHerc1447:'20260928183145',PHerc0800:'20251029010146'};
  const anchor=grand&&d.seg.find(s=>s[0]===surfaces[id]);
  const locate=anchor?'<a class="link" href="#atlas/model/'+id+'/'+edition+'/xyz.'+anchor[0]+'.0.all">'+t('location')+' →</a>':'';
  const scan=anchor&&anchor[4]?.match(/volume-(\d{14})/)?.[1];
  const detail=anchor?'<div class="cg-detail">'+t('align')+
    '<div><a class="link" href="#atlas/ink/'+id+'/'+edition+'/s'+d.seg.indexOf(anchor)+'">'+CM.pick('Fragment','Segment','Segmento','Segment','Segment','Τμήμα')+' '+esc(anchor[1])+' ↗</a>'+
    (scan?' · '+ext(d.links[0][1],CM.pick('Skan','Scan','Scansione','Scan','Scan','Σάρωση')+' '+scan):'')+'</div></div>':'';
  const controls='<div class="cg-focus"><div>'+(isInk?'':'<span class="cg-key">'+label+'</span>')+'<h2>'+header+'</h2></div>'+choose+(embedded?'<a class="link" href="'+url(id)+'">'+t('start')+' →</a>':'')+'</div>';
  const action='<div class="cg-action">'+btn+locate+'</div>';
  const instructions='<div class="cg-text">'+paragraph(why)+'<h3>'+t('where')+'</h3>'+paragraph(step)+action+'</div>';
  const result=isInk?'<div class="cg-line cg-ink">'+controls+paragraph(step)+paragraph(t('reserve'))+action+'</div>':
    '<div class="cg-line">'+controls+'<p class="cg-stage">'+stage+'</p><div class="cg-example '+(photo?'':'cg-plain')+'">'+instructions+(photo?'<div>'+photo+detail+'</div>':'')+'</div></div>';
  return '<section class="cg-plan">'+award+result+
    fold(t('rules'),recipe(m,id,all,esc,ext))+
    (isInk?'':fold(t('prior'),(grand&&ref.kind==='known'?paragraph(t('aside')):'')+(prior||paragraph(esc(d.desc)))+(grand&&ref.kind!=='onlyScan'?paragraph(t('noNew')):'')+
      '<p><a class="link" href="#nagrody/'+id+'">'+t('more')+' →</a></p>'))+
    (isInk||embedded?'':fold(t('tools'),'<div class="cg-tools">'+tools+record+'</div>'))+
    (isInk?'<p class="cg-tail"><a class="link" href="#nagrody">'+t('more')+' →</a></p>':'')+'</section>';
 }
 function render(root,key,mode,ctx){
  const requested=ctx.cards.find(x=>x.id===key);
  const m=Object.hasOwn(modes,mode)?mode:groupOf(requested?.id||example);
  const ok=requested&&allowed(requested,m);
  const d=ok?requested:ctx.cards.find(c=>c.id===(m==='title'?paris:example));
  const invalid=key&&!ok||mode&&mode!==m;
  const tabs=Object.keys(modes).map(k=>{
   const dest=allowed(d,k)?d.id:k==='title'?paris:example;
   return '<a '+(k===m?'aria-current="page"':'')+' href="'+url(dest,k)+'">'+t(k)+'</a>';
  }).join('');
  root.innerHTML='<div class="cg-start"><div class="kicker">Vesuvius Challenge</div><h1>'+t('headline')+'</h1>'+
    '<nav aria-label="'+t('headline')+'">'+tabs+'</nav>'+(invalid?paragraph(t('lost')):'')+
    caseView(d,m,ctx)+'</div>';
  if(key&&!invalid)document.title=(m==='ink'?t('all'):d.label)+' · '+t(m)+' · Carbon Memory';
 }
 return {t,render,fold,url,embedded:(d,ctx)=>caseView(d,groupOf(d.id),ctx,true)};
})();
