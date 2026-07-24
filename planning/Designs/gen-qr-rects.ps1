$m = 12; $ox = 120; $oy = 196; $sz = 25
$g = New-Object 'bool[,]' $sz, $sz
0..6 | ForEach-Object { $i=$_; $g[0,$i]=$true; $g[6,$i]=$true; $g[$i,0]=$true; $g[$i,6]=$true }
2..4 | ForEach-Object { $r=$_; 2..4 | ForEach-Object { $g[$r,$_]=$true } }
0..6 | ForEach-Object { $i=$_; $j=18+$i; $g[0,$j]=$true; $g[6,$j]=$true; $g[$i,18]=$true; $g[$i,24]=$true }
2..4 | ForEach-Object { $r=$_; 2..4 | ForEach-Object { $j2=18+$_; $g[$r,$j2]=$true } }
0..6 | ForEach-Object { $i=$_; $ri=18+$i; $g[18,$i]=$true; $g[24,$i]=$true; $g[$ri,0]=$true; $g[$ri,6]=$true }
2..4 | ForEach-Object { $c=$_; 2..4 | ForEach-Object { $ri2=18+$_; $g[$ri2,$c]=$true } }
8..16 | ForEach-Object { if ($_ % 2 -eq 0) { $g[6,$_]=$true; $t=$_; $g[$t,6]=$true } }
$g[13,8]=$true
-2..2 | ForEach-Object { $ar=$_; $rr=18+$ar; -2..2 | ForEach-Object { $ac=$_; $cc=18+$ac; $g[$rr,$cc]=($ar -eq -2 -or $ar -eq 2 -or $ac -eq -2 -or $ac -eq 2 -or ($ar -eq 0 -and $ac -eq 0)) } }
@(0,1,3,5) | ForEach-Object { $g[8,$_]=$true }
@(0,2,4,5) | ForEach-Object { $fci=$_; $g[$fci,8]=$true }
$g[8,7]=$true
@(21,22,24) | ForEach-Object { $g[8,$_]=$true }
@(20,22,24) | ForEach-Object { $fci2=$_; $g[$fci2,8]=$true }
for ($r=0; $r -lt $sz; $r++) { for ($c=0; $c -lt $sz; $c++) {
  $isTL=($r -le 8 -and $c -le 8); $isTR=($r -le 8 -and $c -ge 16)
  $isBL=($r -ge 16 -and $c -le 8); $isTiming=($r -eq 6 -or $c -eq 6)
  $isAlign=($r -ge 16 -and $r -le 20 -and $c -ge 16 -and $c -le 20)
  if (-not ($isTL -or $isTR -or $isBL -or $isTiming -or $isAlign)) {
    if (-not $g[$r,$c]) { if (($r*17+$c*11+$r*$c*3)%7 -lt 3) { $g[$r,$c]=$true } }
  }
} }
$lines = [System.Collections.Generic.List[string]]::new()
for ($r=0; $r -lt $sz; $r++) { for ($c=0; $c -lt $sz; $c++) {
  if ($g[$r,$c]) { $x=$ox+$c*$m; $y=$oy+$r*$m; $lines.Add("    <rect x=""$x"" y=""$y"" width=""$m"" height=""$m""/>") }
} }
[System.IO.File]::WriteAllLines('c:\Development\shopper-integrator\planning\Designs\qr_rects.txt', $lines, [System.Text.Encoding]::ASCII)
Write-Host "Generated $($lines.Count) rects"
