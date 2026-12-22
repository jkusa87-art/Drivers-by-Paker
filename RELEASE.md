## 0.2.2 – wersja testowa

**Wersja testowa – zapraszamy do testów!** Instalacja sterowników z Windows Update nie była jeszcze sprawdzona na prawdziwym sprzęcie. Przed instalacją zostaw włączony punkt przywracania. Uwagi: pakersoft@gmail.com

- Cofanie sprawdza, czy poprzedni sterownik naprawdę wrócił. Jeśli nie, program mówi o tym wprost i podpowiada, co zrobić.
- Po cofnięciu można od razu zablokować ten sterownik, żeby Windows Update nie wgrał go ponownie.
- Program przypomina o restarcie także wtedy, gdy wymaga go przywracany sterownik.
- „Cofnij” pojawia się również przy sterownikach, które Windows dokończył dopiero po restarcie.
- Link „Strona programu” prowadzi do pakersoft.com.
- Pliki: instalator `Drivers-Windows.exe`, wersja przenośna `Drivers-Portable.zip`, sumy `SHA256SUMS.txt`.

Program nie jest podpisany cyfrowo, więc Windows może pokazać ostrzeżenie SmartScreen. Cofanie sprawdzono na maszynie wirtualnej z Windows i sterownikach testowych, a instalację z Windows Update na atrapach.

---

**English:** **Test version – you’re invited to try it out!** Installing drivers from Windows Update has not been tested on real hardware yet, so keep the restore point option on. Undo now checks that the previous driver really came back and tells you if it didn’t, and it offers to block the undone driver in Windows Update. Restart reminders and undo for drivers finished after a restart are fixed. The program is not code-signed, so SmartScreen may show a warning.
