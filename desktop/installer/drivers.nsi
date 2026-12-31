; Instalator „Drivers by Paker” – NSIS 3, kodowanie UTF-8
Unicode true
!define LP_FULL
ManifestDPIAware true
!define APPNAME "Drivers by Paker"
!define EXE "Drivers by Paker.exe"
!ifndef VERSION
  !define VERSION "0.1.0"
!endif
!ifndef SRCDIR
  !define SRCDIR "dist\win-unpacked"
!endif
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PakerDrivers"

Name "${APPNAME}"
OutFile "Drivers-Setup-${VERSION}.exe"
InstallDir "$PROGRAMFILES64\Drivers by Paker"
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "${APPNAME} ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright © 2026 PakerSoft (pakersoft.com) – licencja GPL v3"
VIAddVersionKey "CompanyName" "PakerSoft"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!include "nsDialogs.nsh"
!include "skroty.nsh"
!include "wznowienie.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "header.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKLM"
!define MUI_LANGDLL_REGISTRY_KEY "Software\Paker\Drivers"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(T_WELCOME)"
!define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)"

!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeAnimShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE WelcomeAnimLeave
!insertmacro MUI_PAGE_WELCOME
Page custom LangPageShow LangPageLeave

; ───── animowany ekran powitalny (4 klatki, kolejność tam i z powrotem) ─────
Var AnimIdx
Var AnimImg
Function WelcomeAnimShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\wa1.bmp" "welcome-1.bmp"
  File "/oname=$PLUGINSDIR\wa2.bmp" "welcome-2.bmp"
  File "/oname=$PLUGINSDIR\wa3.bmp" "welcome-3.bmp"
  File "/oname=$PLUGINSDIR\wa4.bmp" "welcome-4.bmp"
  StrCpy $AnimIdx 0
  StrCpy $AnimImg ""
  ${NSD_CreateTimer} WelcomeAnimTick 250
FunctionEnd
Function WelcomeAnimTick
  Push $0
  IntOp $AnimIdx $AnimIdx + 1
  ${If} $AnimIdx >= 6
    StrCpy $AnimIdx 0
  ${EndIf}
  ${If} $AnimIdx > 3
    IntOp $0 7 - $AnimIdx
  ${Else}
    IntOp $0 $AnimIdx + 1
  ${EndIf}
  ${If} $AnimImg != ""
    ${NSD_FreeImage} $AnimImg
  ${EndIf}
  ${NSD_SetStretchedImage} $mui.WelcomePage.Image "$PLUGINSDIR\wa$0.bmp" $AnimImg
  Pop $0
FunctionEnd
Function WelcomeAnimLeave
  ${NSD_KillTimer} WelcomeAnimTick
FunctionEnd

!insertmacro MUI_PAGE_LICENSE "license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "$(T_FINISH)"
!define MUI_FINISHPAGE_TEXT "$(T_FINISH_TEXT)"
!define MUI_FINISHPAGE_RUN ""
!define MUI_FINISHPAGE_RUN_TEXT "$(T_RUN)"
!define MUI_FINISHPAGE_RUN_FUNCTION RunApp
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishImgShow
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "SimpChinese"
!include "langpage.nsh"
!insertmacro MUI_RESERVEFILE_LANGDLL

LangString T_NAME ${LANG_POLISH} "Sterowniki by Paker"
LangString T_WELCOME ${LANG_POLISH} "Sterowniki by Paker"
LangString T_WELCOME_TEXT ${LANG_POLISH} "Znajduje brakujące sterowniki i instaluje je jednym kliknięciem. Zapisuje też sterowniki na pendrive przed formatem.$\r$\n$\r$\nKliknij Dalej, aby kontynuować."
LangString T_FINISH ${LANG_POLISH} "Gotowe"
LangString T_FINISH_TEXT ${LANG_POLISH} "Sterowniki by Paker jest zainstalowany.$\r$\n$\r$\nPrzy uruchomieniu Windows zapyta o zgodę administratora. Bez niej nie da się instalować sterowników."
LangString T_RUN ${LANG_POLISH} "Uruchom Sterowniki by Paker"
LangString M_X64 ${LANG_POLISH} "Ten program wymaga 64-bitowego Windows 10 lub 11."
LangString M_SHORTCUT ${LANG_POLISH} "Znajdzie każdy sterownik"
LangString T_NAME ${LANG_ENGLISH} "Drivers by Paker"
LangString T_WELCOME ${LANG_ENGLISH} "Drivers by Paker"
LangString T_WELCOME_TEXT ${LANG_ENGLISH} "Finds missing drivers and installs them in one click. It also saves your drivers to a USB stick before you reinstall Windows.$\r$\n$\r$\nClick Next to continue."
LangString T_FINISH ${LANG_ENGLISH} "Done"
LangString T_FINISH_TEXT ${LANG_ENGLISH} "Drivers by Paker is installed.$\r$\n$\r$\nWindows asks for administrator consent at start. It is needed to install drivers."
LangString T_RUN ${LANG_ENGLISH} "Run Drivers by Paker"
LangString M_X64 ${LANG_ENGLISH} "This program requires 64-bit Windows 10 or 11."
LangString M_SHORTCUT ${LANG_ENGLISH} "Finds every driver"
LangString T_NAME ${LANG_GERMAN} "Treiber by Paker"
LangString T_WELCOME ${LANG_GERMAN} "Treiber by Paker"
LangString T_WELCOME_TEXT ${LANG_GERMAN} "Findet fehlende Treiber und installiert sie mit einem Klick. Sichert Treiber vor der Neuinstallation auch auf einen USB-Stick.$\r$\n$\r$\nKlicken Sie auf Weiter."
LangString T_FINISH ${LANG_GERMAN} "Fertig"
LangString T_FINISH_TEXT ${LANG_GERMAN} "Treiber by Paker wurde installiert.$\r$\n$\r$\nWindows fragt beim Start nach der Administratorzustimmung. Sie ist zum Installieren von Treibern nötig."
LangString T_RUN ${LANG_GERMAN} "Treiber by Paker starten"
LangString M_X64 ${LANG_GERMAN} "Dieses Programm benötigt Windows 10 oder 11 (64 Bit)."
LangString M_SHORTCUT ${LANG_GERMAN} "Findet jeden Treiber"
LangString T_NAME ${LANG_FRENCH} "Pilotes by Paker"
LangString T_WELCOME ${LANG_FRENCH} "Pilotes by Paker"
LangString T_WELCOME_TEXT ${LANG_FRENCH} "Trouve les pilotes manquants et les installe en un clic. Enregistre aussi vos pilotes sur une clé USB avant une réinstallation.$\r$\n$\r$\nCliquez sur Suivant pour continuer."
LangString T_FINISH ${LANG_FRENCH} "Terminé"
LangString T_FINISH_TEXT ${LANG_FRENCH} "Pilotes by Paker est installé.$\r$\n$\r$\nWindows demande l’autorisation administrateur au démarrage. Elle est nécessaire pour installer des pilotes."
LangString T_RUN ${LANG_FRENCH} "Lancer Pilotes by Paker"
LangString M_X64 ${LANG_FRENCH} "Ce programme nécessite Windows 10 ou 11 en 64 bits."
LangString M_SHORTCUT ${LANG_FRENCH} "Trouve chaque pilote"
LangString T_NAME ${LANG_SPANISH} "Controladores by Paker"
LangString T_WELCOME ${LANG_SPANISH} "Controladores by Paker"
LangString T_WELCOME_TEXT ${LANG_SPANISH} "Encuentra los controladores que faltan y los instala con un clic. También los guarda en un USB antes de formatear.$\r$\n$\r$\nHaz clic en Siguiente para continuar."
LangString T_FINISH ${LANG_SPANISH} "Listo"
LangString T_FINISH_TEXT ${LANG_SPANISH} "Controladores by Paker está instalado.$\r$\n$\r$\nWindows pide permiso de administrador al iniciar. Es necesario para instalar controladores."
LangString T_RUN ${LANG_SPANISH} "Ejecutar Controladores by Paker"
LangString M_X64 ${LANG_SPANISH} "Este programa requiere Windows 10 u 11 de 64 bits."
LangString M_SHORTCUT ${LANG_SPANISH} "Encuentra cada controlador"
LangString T_NAME ${LANG_ITALIAN} "Driver by Paker"
LangString T_WELCOME ${LANG_ITALIAN} "Driver by Paker"
LangString T_WELCOME_TEXT ${LANG_ITALIAN} "Trova i driver mancanti e li installa con un clic. Salva anche i driver su una chiavetta USB prima di formattare.$\r$\n$\r$\nFai clic su Avanti per continuare."
LangString T_FINISH ${LANG_ITALIAN} "Fine"
LangString T_FINISH_TEXT ${LANG_ITALIAN} "Driver by Paker è installato.$\r$\n$\r$\nAll’avvio Windows chiede il consenso dell’amministratore. Serve per installare i driver."
LangString T_RUN ${LANG_ITALIAN} "Avvia Driver by Paker"
LangString M_X64 ${LANG_ITALIAN} "Questo programma richiede Windows 10 o 11 a 64 bit."
LangString M_SHORTCUT ${LANG_ITALIAN} "Trova ogni driver"
LangString T_NAME ${LANG_PORTUGUESEBR} "Drivers by Paker"
LangString T_WELCOME ${LANG_PORTUGUESEBR} "Drivers by Paker"
LangString T_WELCOME_TEXT ${LANG_PORTUGUESEBR} "Encontra os drivers que faltam e os instala com um clique. Também salva os drivers em um pendrive antes de formatar.$\r$\n$\r$\nClique em Avançar para continuar."
LangString T_FINISH ${LANG_PORTUGUESEBR} "Concluído"
LangString T_FINISH_TEXT ${LANG_PORTUGUESEBR} "Drivers by Paker foi instalado.$\r$\n$\r$\nO Windows pede consentimento de administrador ao iniciar. Ele é necessário para instalar drivers."
LangString T_RUN ${LANG_PORTUGUESEBR} "Executar Drivers by Paker"
LangString M_X64 ${LANG_PORTUGUESEBR} "Este programa requer Windows 10 ou 11 de 64 bits."
LangString M_SHORTCUT ${LANG_PORTUGUESEBR} "Encontra cada driver"
LangString T_NAME ${LANG_DUTCH} "Stuurprogramma's by Paker"
LangString T_WELCOME ${LANG_DUTCH} "Stuurprogramma's by Paker"
LangString T_WELCOME_TEXT ${LANG_DUTCH} "Vindt ontbrekende stuurprogramma's en installeert ze met één klik. Slaat ze ook op een USB-stick op vóór een herinstallatie.$\r$\n$\r$\nKlik op Volgende om door te gaan."
LangString T_FINISH ${LANG_DUTCH} "Klaar"
LangString T_FINISH_TEXT ${LANG_DUTCH} "Stuurprogramma's by Paker is geïnstalleerd.$\r$\n$\r$\nWindows vraagt bij het starten om beheerderstoestemming. Die is nodig om stuurprogramma's te installeren."
LangString T_RUN ${LANG_DUTCH} "Stuurprogramma's by Paker starten"
LangString M_X64 ${LANG_DUTCH} "Dit programma vereist 64-bits Windows 10 of 11."
LangString M_SHORTCUT ${LANG_DUTCH} "Vindt elk stuurprogramma"
LangString T_NAME ${LANG_CZECH} "Ovladače by Paker"
LangString T_WELCOME ${LANG_CZECH} "Ovladače by Paker"
LangString T_WELCOME_TEXT ${LANG_CZECH} "Najde chybějící ovladače a nainstaluje je jedním kliknutím. Před přeinstalací je také uloží na flash disk.$\r$\n$\r$\nPokračujte tlačítkem Další."
LangString T_FINISH ${LANG_CZECH} "Hotovo"
LangString T_FINISH_TEXT ${LANG_CZECH} "Ovladače by Paker je nainstalován.$\r$\n$\r$\nWindows se při spuštění zeptá na souhlas správce. Je potřeba k instalaci ovladačů."
LangString T_RUN ${LANG_CZECH} "Spustit Ovladače by Paker"
LangString M_X64 ${LANG_CZECH} "Tento program vyžaduje 64bitový Windows 10 nebo 11."
LangString M_SHORTCUT ${LANG_CZECH} "Najde každý ovladač"
LangString T_NAME ${LANG_SLOVAK} "Ovládače by Paker"
LangString T_WELCOME ${LANG_SLOVAK} "Ovládače by Paker"
LangString T_WELCOME_TEXT ${LANG_SLOVAK} "Nájde chýbajúce ovládače a nainštaluje ich jedným kliknutím. Pred preinštalovaním ich aj uloží na USB kľúč.$\r$\n$\r$\nPokračujte tlačidlom Ďalej."
LangString T_FINISH ${LANG_SLOVAK} "Hotovo"
LangString T_FINISH_TEXT ${LANG_SLOVAK} "Ovládače by Paker je nainštalovaný.$\r$\n$\r$\nWindows sa pri spustení opýta na súhlas správcu. Je potrebný na inštaláciu ovládačov."
LangString T_RUN ${LANG_SLOVAK} "Spustiť Ovládače by Paker"
LangString M_X64 ${LANG_SLOVAK} "Tento program vyžaduje 64-bitový Windows 10 alebo 11."
LangString M_SHORTCUT ${LANG_SLOVAK} "Nájde každý ovládač"
LangString T_NAME ${LANG_UKRAINIAN} "Драйвери by Paker"
LangString T_WELCOME ${LANG_UKRAINIAN} "Драйвери by Paker"
LangString T_WELCOME_TEXT ${LANG_UKRAINIAN} "Знаходить відсутні драйвери й установлює їх одним клацанням. Також зберігає драйвери на флешку перед форматуванням.$\r$\n$\r$\nНатисніть «Далі», щоб продовжити."
LangString T_FINISH ${LANG_UKRAINIAN} "Готово"
LangString T_FINISH_TEXT ${LANG_UKRAINIAN} "Драйвери by Paker встановлено.$\r$\n$\r$\nWindows під час запуску запитує згоду адміністратора. Вона потрібна для встановлення драйверів."
LangString T_RUN ${LANG_UKRAINIAN} "Запустити Драйвери by Paker"
LangString M_X64 ${LANG_UKRAINIAN} "Для програми потрібна 64-бітна Windows 10 або 11."
LangString M_SHORTCUT ${LANG_UKRAINIAN} "Знайде кожен драйвер"
LangString T_NAME ${LANG_RUSSIAN} "Драйверы by Paker"
LangString T_WELCOME ${LANG_RUSSIAN} "Драйверы by Paker"
LangString T_WELCOME_TEXT ${LANG_RUSSIAN} "Находит недостающие драйверы и устанавливает их одним щелчком. Также сохраняет драйверы на флешку перед форматированием.$\r$\n$\r$\nНажмите «Далее», чтобы продолжить."
LangString T_FINISH ${LANG_RUSSIAN} "Готово"
LangString T_FINISH_TEXT ${LANG_RUSSIAN} "Драйверы by Paker установлен.$\r$\n$\r$\nПри запуске Windows запрашивает согласие администратора. Оно нужно для установки драйверов."
LangString T_RUN ${LANG_RUSSIAN} "Запустить Драйверы by Paker"
LangString M_X64 ${LANG_RUSSIAN} "Для программы нужна 64-разрядная Windows 10 или 11."
LangString M_SHORTCUT ${LANG_RUSSIAN} "Найдёт каждый драйвер"
LangString T_NAME ${LANG_TURKISH} "Sürücüler by Paker"
LangString T_WELCOME ${LANG_TURKISH} "Sürücüler by Paker"
LangString T_WELCOME_TEXT ${LANG_TURKISH} "Eksik sürücüleri bulur ve tek tıkla yükler. Formattan önce sürücüleri USB belleğe de kaydeder.$\r$\n$\r$\nDevam etmek için İleri’ye tıklayın."
LangString T_FINISH ${LANG_TURKISH} "Bitti"
LangString T_FINISH_TEXT ${LANG_TURKISH} "Sürücüler by Paker kuruldu.$\r$\n$\r$\nWindows başlangıçta yönetici onayı ister. Sürücü yüklemek için gereklidir."
LangString T_RUN ${LANG_TURKISH} "Sürücüler by Paker uygulamasını çalıştır"
LangString M_X64 ${LANG_TURKISH} "Bu program 64 bit Windows 10 veya 11 gerektirir."
LangString M_SHORTCUT ${LANG_TURKISH} "Her sürücüyü bulur"
LangString T_NAME ${LANG_SIMPCHINESE} "驱动程序 by Paker"
LangString T_WELCOME ${LANG_SIMPCHINESE} "驱动程序 by Paker"
LangString T_WELCOME_TEXT ${LANG_SIMPCHINESE} "查找缺失的驱动并一键安装，还可在重装前将驱动保存到U盘。$\r$\n$\r$\n点击“下一步”继续。"
LangString T_FINISH ${LANG_SIMPCHINESE} "完成"
LangString T_FINISH_TEXT ${LANG_SIMPCHINESE} "驱动程序 by Paker 已安装。$\r$\n$\r$\nWindows 启动程序时会请求管理员授权，安装驱动需要它。"
LangString T_RUN ${LANG_SIMPCHINESE} "运行 驱动程序 by Paker"
LangString M_X64 ${LANG_SIMPCHINESE} "本程序需要 64 位 Windows 10 或 11。"
LangString M_SHORTCUT ${LANG_SIMPCHINESE} "找到每一个驱动"

; Program wymaga administratora, a instalator już go ma – uruchamiamy bez drugiego pytania o zgodę.
Function RunApp
  Exec '"$INSTDIR\${EXE}"'
FunctionEnd

Var FinImg
Function FinishImgShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\fin.bmp" "welcome.bmp"
  ${NSD_SetStretchedImage} $mui.FinishPage.Image "$PLUGINSDIR\fin.bmp" $FinImg
FunctionEnd

Section "Program" SecMain
  SectionIn RO
  SetShellVarContext all
  ; zamknij działającą wersję (aktualizacja)
  !insertmacro PakerZapiszPrace "Drivers by Paker"
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 400
  ; folder instalacji zawsze kończy się na „Drivers by Paker” – odinstalowanie nie usunie cudzych plików
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "Drivers by Paker"
    StrCpy $INSTDIR "$INSTDIR\Drivers by Paker"
  ${EndIf}
  SetOutPath "$INSTDIR"
  ; stary interfejs usuwany, by nie zostały nieużywane pliki po aktualizacji
  Delete "$INSTDIR\Uninstall Drivers by Paker.exe"
  Delete "$DESKTOP\Drivers by Paker.lnk"
  File /r /x "*.pdb" "${SRCDIR}\*.*"
  File "license.txt"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}" "" "$INSTDIR\${EXE}"
  ReadRegStr $0 HKLM "${UNINSTKEY}" "PakerShortcut"
  ${If} $0 != ""
    Delete "$SMPROGRAMS\$0.lnk"
  ${EndIf}
  WriteRegStr HKLM "${UNINSTKEY}" "PakerShortcut" "$(T_NAME)"
  CreateShortCut "$SMPROGRAMS\$(T_NAME).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "$(M_SHORTCUT)"

  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Odinstaluj.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

; po cichej aktualizacji z programu (/S /RUN) – uruchom nową wersję
Function .onInstSuccess
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/RUN" $R1
  ${IfNot} ${Errors}
    Exec '"$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function .onInit
  Call LangParse
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(M_X64)"
    Abort
  ${EndIf}
  SetRegView 64
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
  SetRegView 64
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 300
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}"
  DeleteRegKey HKLM "Software\Paker\Drivers"
  !insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all
  ReadRegStr $0 HKLM "${UNINSTKEY}" "PakerShortcut"
  ${If} $0 != ""
    Delete "$SMPROGRAMS\$0.lnk"
  ${EndIf}
  ${un.GetFileName} "$INSTDIR" $0
  ${If} $0 == "Drivers by Paker"
    RMDir /r "$INSTDIR"
  ${Else}
    Delete "$INSTDIR\${EXE}"
    Delete "$INSTDIR\Odinstaluj.exe"
    RMDir "$INSTDIR"
  ${EndIf}
  DeleteRegKey HKLM "${UNINSTKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
