; Installs the GitHub CLI after files are copied, if it is not already present.
!macro NSIS_HOOK_POSTINSTALL
  DetailPrint "Checking for the GitHub CLI..."
  ExecWait '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\resources\bootstrap-gh.ps1"'
!macroend
