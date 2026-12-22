# Sterowniki by Paker

**Wersja testowa – zapraszamy do testów!** Znajduje brakujące sterowniki w Windows 10/11 (64-bit) i instaluje je z Windows Update. [English](README.en.md)

- **Sterowniki** – skan, instalacja jednym przyciskiem, punkt przywracania, kopia i cofanie
- **Przed formatem** – sterowniki na pendrive i plik, który wgrywa je bez internetu
- **Ochrona** – Windows Update nie podmieni sterownika na starszy; kontrola sterowników groźnych dla startu Windows
- **Inny komputer** – oficjalne paczki Dell, HP i Lenovo po modelu lub kodzie z naklejki

**Pobierz:** [instalator](https://github.com/jkusa87-art/Drivers-by-Paker/releases/latest/download/Drivers-Windows.exe) · [wersja przenośna (ZIP)](https://github.com/jkusa87-art/Drivers-by-Paker/releases/latest/download/Drivers-Portable.zip)

Program nie jest podpisany cyfrowo. BIOS-u i firmware nie instaluje. [Prywatność](PRIVACY.md) · licencja GPL-3.0

## Dla programistów

- `desktop/` – program (Electron), `desktop/lib/ps/` – skrypty PowerShell, które czytają i zmieniają system
- `tools/i18n.txt` – teksty w 14 językach; po zmianie: `node tools/i18n.js`
- `tools/art.py` – ikona i grafiki instalatora

```
cd desktop && npm ci && npm start      # poza Windows: tryb demo
npm test                               # logika
pwsh test/ps-mock.ps1                  # skrypty na atrapach (Linux)
npm run dist:win                       # folder aplikacji; instalator: makensis installer/drivers.nsi
```
