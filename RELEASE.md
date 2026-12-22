## 0.3.4 – wersja testowa

**Wersja testowa – zapraszamy do testów!** Instalacja sterowników z Windows Update nie była jeszcze sprawdzona na prawdziwym sprzęcie. Przed instalacją zostaw włączony punkt przywracania. Uwagi: pakersoft@gmail.com

- Linki i dolny pasek prowadzą na pakersoft.com.
- Błąd 0x80240016: gdy Windows instaluje właśnie coś innego, program czeka do 10 minut i próbuje ponownie. Gdy Windows czeka na restart, mówi o tym wprost i proponuje ponowne uruchomienie.
- Odinstalowanie usuwa też skróty do programu z pulpitu i menu Start.
- Okno z wynikiem ma sam przycisk OK, bez zbędnego „Anuluj”.
- Pliki: instalator `Drivers-Windows.exe`, wersja przenośna `Drivers-Portable.zip`, sumy `SHA256SUMS.txt`.

Program nie jest podpisany cyfrowo, więc Windows może pokazać ostrzeżenie SmartScreen. Instalację z Windows Update i cofanie sprawdzono na maszynie wirtualnej z Windows, z udawanym urządzeniem.

---

**English:** **Test version – you’re invited to try it out!** Installing drivers from Windows Update has not been tested on real hardware yet, so keep the restore point option on. Error 0x80240016 is now handled: the program waits while Windows finishes another installation, or asks you to restart. Uninstalling also removes shortcuts from the desktop and Start menu. The program is not code-signed, so SmartScreen may show a warning.
