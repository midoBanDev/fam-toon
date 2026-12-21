$ErrorActionPreference = 'Stop'
$job = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::ReadLine())) | ConvertFrom-Json
Add-Type -AssemblyName System.Speech
$synth=New-Object System.Speech.Synthesis.SpeechSynthesizer
$out=New-Object IO.MemoryStream
try {
  $voices=$synth.GetInstalledVoices() | Where-Object { $_.Enabled }
  $synth.SetOutputToWaveStream($out)
  $synth.Rate=if ($job.slow) { -5 } else { -1 }
  foreach ($line in ($job.text -split '[\r\n]+')) {
    if (!$line.Trim()) {continue}
    $lang=if ($line -match '[\uac00-\ud7a3]') {'ko'} else {'en'}
    $voice=$voices | Where-Object { $_.VoiceInfo.Culture.TwoLetterISOLanguageName -eq $lang } | Select-Object -First 1
    if (!$voice) {throw 'Local voice unavailable.'}
    $synth.SelectVoice($voice.VoiceInfo.Name)
    $synth.Speak($line)
  }
  $synth.SetOutputToNull()
  [Console]::Write([Convert]::ToBase64String($out.ToArray()))
} finally {
  $synth.Dispose()
  $out.Dispose()
}
