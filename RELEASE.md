## 0.3.1 – wersja testowa

**Wersja testowa – zapraszamy do testów!** Instalacja sterowników z Windows Update nie była jeszcze sprawdzona na prawdziwym sprzęcie. Przed instalacją zostaw włączony punkt przywracania. Uwagi: pakersoft@gmail.com

- Sterowniki, które Windows Update proponuje do niepodłączonych urządzeń, mają osobną grupę „Bez podłączonego urządzenia”. Program uprzedza, że takiej instalacji nie cofnie.
- Poprawione odczytywanie wersji zapisanej w nawiasie, np. „(552.0.0.0)”.
- Nowa sekcja „Grafika i chipset”: pokazuje układ NVIDIA, AMD lub Intel oraz wersję i datę sterownika karty graficznej.
- Jeden przycisk otwiera właściwe narzędzie producenta: NVIDIA App, AMD Auto-Detect albo Intel Driver & Support Assistant. Sam sterownik pobierasz prosto od producenta.
- Wersja sterownika NVIDIA jest podana tak jak na stronie NVIDIA, np. 566.36.
- W laptopach i komputerach all-in-one program podpowiada, żeby najpierw sprawdzić sterownik od producenta komputera.
- Pliki: instalator `Drivers-Windows.exe`, wersja przenośna `Drivers-Portable.zip`, sumy `SHA256SUMS.txt`.

Program nie jest podpisany cyfrowo, więc Windows może pokazać ostrzeżenie SmartScreen. Instalację z Windows Update sprawdzono na atrapach, a cofanie na maszynie wirtualnej z Windows.

---

**English:** **Test version – you’re invited to try it out!** Installing drivers from Windows Update has not been tested on real hardware yet, so keep the restore point option on. Drivers offered for devices that aren’t connected now have their own group, with a warning that they can’t be undone, and versions written in brackets are read correctly. New “Graphics and chipset” section: it shows your NVIDIA, AMD or Intel chip with the graphics driver version and date, and one button opens the right official tool. On laptops and all-in-one PCs it suggests checking the computer maker’s driver first. The program is not code-signed, so SmartScreen may show a warning.
