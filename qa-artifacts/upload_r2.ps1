$ErrorActionPreference = "Stop"
$env:WRANGLER_HIDE_BANNER = "true"
$dir = "E:\Projects\purusharth-studio\Brand\instagram\media\highres"
$files = Get-ChildItem $dir -File | Where-Object { $_.Length -gt 10000 -and $_.Name -ne "engagement_DhM6dl0TKAI_01.jpg" }
foreach ($f in $files) {
  $key = "instagram/highres/$($f.Name)"
  npx wrangler r2 object put "purusharth-studio/$key" --file $f.FullName --content-type "image/jpeg" --remote | Out-Null
  Write-Output "UPLOADED: $key ($($f.Length) bytes)"
}
$albumDir = "E:\Projects\purusharth-studio\Brand\instagram\media\albums\Dgsd6wNESME"
$slides = Get-ChildItem $albumDir -File | Select-Object -First 6
foreach ($s in $slides) {
  $key = "instagram/highres/album_Dgsd6wNESME_$($s.Name)"
  npx wrangler r2 object put "purusharth-studio/$key" --file $s.FullName --content-type "image/jpeg" --remote | Out-Null
  Write-Output "UPLOADED: $key ($($s.Length) bytes)"
}
