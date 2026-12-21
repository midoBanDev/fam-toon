param([string]$TextFile, [string]$OutputFile, [string]$Language)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $voice = $synth.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq $Language } | Select-Object -First 1
  if (!$voice) { throw 'The local speech language is not installed.' }
  $synth.SelectVoice($voice.VoiceInfo.Name)
  $synth.SetOutputToWaveFile($OutputFile)
  $synth.Speak([IO.File]::ReadAllText($TextFile, [Text.Encoding]::UTF8))
} finally { $synth.Dispose() }
