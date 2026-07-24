# Kiosk Design B — Bold Light Mockup Generator
# Uses Figma design system tokens from packages/frontend/src/lib/design-system/tokens.css

$m = 12   # QR module size in px
$ox = 120  # QR grid origin X
$oy = 196  # QR grid origin Y
$sz = 25   # QR grid size (version 2 = 25x25)

$g = New-Object 'bool[,]' $sz, $sz

# --- Finders (7x7: outer ring + inner 3x3) ---
# TL
0..6 | ForEach-Object { $i = $_; $g[0,$i]=$true; $g[6,$i]=$true; $g[$i,0]=$true; $g[$i,6]=$true }
2..4 | ForEach-Object { $r = $_; 2..4 | ForEach-Object { $g[$r,$_] = $true } }
# TR (cols 18-24)
0..6 | ForEach-Object { $i = $_; $j = 18+$i; $g[0,$j]=$true; $g[6,$j]=$true; $g[$i,18]=$true; $g[$i,24]=$true }
2..4 | ForEach-Object { $r = $_; 2..4 | ForEach-Object { $j2 = 18+$_; $g[$r,$j2] = $true } }
# BL (rows 18-24)
0..6 | ForEach-Object { $i = $_; $ri = 18+$i; $g[18,$i]=$true; $g[24,$i]=$true; $g[$ri,0]=$true; $g[$ri,6]=$true }
2..4 | ForEach-Object { $c = $_; 2..4 | ForEach-Object { $ri2 = 18+$_; $g[$ri2,$c] = $true } }

# --- Timing patterns (black on even positions) ---
8..16 | ForEach-Object { if ($_ % 2 -eq 0) { $g[6,$_] = $true; $t=$_; $g[$t,6] = $true } }

# --- Dark module ---
$g[13,8] = $true

# --- Alignment pattern 5x5 at (18,18) ---
-2..2 | ForEach-Object {
    $ar = $_
    $rr = 18+$ar
    -2..2 | ForEach-Object {
        $ac = $_
        $cc = 18+$ac
        $g[$rr, $cc] = ($ar -eq -2 -or $ar -eq 2 -or $ac -eq -2 -or $ac -eq 2 -or ($ar -eq 0 -and $ac -eq 0))
    }
}

# --- Approximate format info bands ---
@(0,1,3,5) | ForEach-Object { $g[8,$_] = $true }
@(0,2,4,5) | ForEach-Object { $fci = $_; $g[$fci,8] = $true }
$g[8,7] = $true
@(21,22,24) | ForEach-Object { $g[8,$_] = $true }
@(20,22,24) | ForEach-Object { $fci2 = $_; $g[$fci2,8] = $true }

# --- Data area: deterministic pseudo-random fill ---
for ($r = 0; $r -lt $sz; $r++) {
    for ($c = 0; $c -lt $sz; $c++) {
        $isTL = ($r -le 8 -and $c -le 8)
        $isTR = ($r -le 8 -and $c -ge 16)
        $isBL = ($r -ge 16 -and $c -le 8)
        $isTiming = ($r -eq 6 -or $c -eq 6)
        $isAlign = ($r -ge 16 -and $r -le 20 -and $c -ge 16 -and $c -le 20)
        if (-not ($isTL -or $isTR -or $isBL -or $isTiming -or $isAlign)) {
            if (-not $g[$r,$c]) {
                if (($r * 17 + $c * 11 + $r * $c * 3) % 7 -lt 3) {
                    $g[$r,$c] = $true
                }
            }
        }
    }
}

# --- Generate SVG rect elements ---
$sb = [System.Text.StringBuilder]::new()
for ($r = 0; $r -lt $sz; $r++) {
    for ($c = 0; $c -lt $sz; $c++) {
        if ($g[$r,$c]) {
            $x = $ox + $c * $m
            $y = $oy + $r * $m
            $null = $sb.Append("    <rect x='$x' y='$y' width='$m' height='$m'/>")
        }
    }
}
$qrRects = $sb.ToString()

# --- Planet logo path (viewBox 0 0 132 55, fill #18181B) ---
$pp = "M25.8863 18.7285C30.765 18.7285 34.7193 22.655 34.7193 27.5C34.7193 32.345 30.7638 36.2715 25.8863 36.2715C24.6913 36.2714 23.5522 36.035 22.5123 35.6074V39.0605H17.0533V27.5C17.0533 22.655 21.0089 18.7287 25.8863 18.7285ZM53.7916 18.7295C58.6701 18.7297 62.6245 22.6574 62.6246 27.501V36.2705H57.1656V35.6074C56.1257 36.035 54.9866 36.2714 53.7916 36.2715C48.9129 36.2715 44.9586 32.345 44.9586 27.5C44.9586 22.655 48.9141 18.7285 53.7916 18.7285V18.7295ZM42.6734 36.2695H37.0103V15.9385H42.6734V36.2695ZM74.8053 18.7285C79.684 18.7285 83.6383 22.6562 83.6383 27.5V36.2695H77.9752V27.3018C77.9752 25.5627 76.5564 24.1533 74.8053 24.1533C73.0542 24.1534 71.6353 25.564 71.6353 27.3018V36.2695H65.9723V27.5C65.9723 22.655 69.9279 18.7286 74.8053 18.7285ZM95.1959 18.7305C100.073 18.7307 104.026 22.6576 104.026 27.5C104.026 28.0126 103.979 28.513 103.894 29.001H98.9137C98.8897 28.9985 91.4742 28.9922 91.4742 28.9922C92.0699 30.454 93.5115 31.4863 95.1969 31.4863C96.3 31.4863 97.3 31.0421 98.026 30.3262H103.555C102.371 33.7821 99.0776 36.2694 95.1969 36.2695C90.3206 36.2695 86.3658 32.3426 86.3658 27.5C86.3658 22.6577 90.32 18.7309 95.1959 18.7305ZM112.411 19.1074H115.95V23.5137H112.411V29.5586C112.411 30.1846 112.925 30.6934 113.555 30.6934H115.95V36.2549H113.555C109.837 36.2549 106.812 33.2511 106.812 29.5586V15.916H112.411V19.1074ZM25.8863 23.5127C23.6698 23.5128 21.8726 25.2978 21.8726 27.499C21.8728 29.7001 23.6699 31.4842 25.8863 31.4844C28.1028 31.4844 29.8998 29.7002 29.9 27.499C29.9 25.2977 28.1029 23.5127 25.8863 23.5127ZM53.7916 23.5127C51.575 23.5127 49.7779 25.2977 49.7779 27.499C49.7781 29.7002 51.5751 31.4844 53.7916 31.4844C56.0079 31.4842 57.8051 29.7001 57.8053 27.499C57.8053 25.2978 56.008 23.5129 53.7916 23.5127ZM95.1969 23.5156C93.5898 23.5156 92.2036 24.4531 91.5631 25.8086H98.8307C98.1902 24.4543 96.8039 23.5157 95.1969 23.5156ZM8.33065 17.9209C9.17869 15.8877 11.5265 14.9215 13.5738 15.7637C15.6211 16.6059 16.5927 18.9375 15.7447 20.9707C14.8965 23.0035 12.5497 23.9691 10.5025 23.127C8.45538 22.2848 7.48301 19.954 8.33065 17.9209Z"

# --- Compose the full SVG ---
$svg = @"
<?xml version="1.0" encoding="UTF-8"?>
<!--
  Kiosk Design B — Bold Light Mockup
  Design system tokens (packages/frontend/src/lib/design-system/tokens.css):
    --color-background:  #fafafa
    --color-surface:     #ffffff
    --color-text:        #18181b
    --color-primary:     #030712
    --color-border:      rgba(3,7,18,.50)
    --font-family:       Inter, system-ui
    NEW --font-size-5xl: 3.5rem / 56px  (countdown number)
    NEW --font-size-4xl: 2.5rem / 40px  (not used here, available)
    --font-size-3xl:     2rem   / 32px  (heading base)
    --font-size-2xl:     1.5rem / 24px
    --radius-md:         0.5rem / 8px
    --space-6:           1.5rem / 24px
    --space-8:           2rem   / 32px
-->
<svg width="540" height="960" viewBox="0 0 540 960" fill="none"
  xmlns="http://www.w3.org/2000/svg"
  font-family="'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif">

  <!-- Background (#fafafa = --color-background) -->
  <rect width="540" height="960" fill="#fafafa"/>

  <!-- ══ HEADER ══ (#ffffff = --color-surface) -->
  <rect width="540" height="64" fill="#ffffff"/>
  <line x1="0" y1="64" x2="540" y2="64" stroke="rgba(3,7,18,0.12)" stroke-width="1"/>

  <!-- Planet logo (from Planet Logo.svg, 132x55 viewBox, scaled ~0.757 → 100x42px) -->
  <g transform="translate(20,11) scale(0.757)" fill="#18181B">
    <path d="$pp"/>
  </g>

  <!-- Connectivity dot (green #22c55e, permanent indicator) -->
  <circle cx="516" cy="32" r="7" fill="#22c55e"/>

  <!-- ══ HEADING ══
       Design B: clamp(3rem, 8vw, 5rem) at 540px → ~52px; font-weight 800
       vs original: clamp(2rem, 5vw, 3.5rem) weight 600
  -->
  <text x="270" y="150"
    font-size="52" font-weight="800" fill="#030712" letter-spacing="-0.5"
    text-anchor="middle" dominant-baseline="alphabetic">Tax Free Shopping</text>

  <!-- ══ QR CARD ══ (300x300 QR + 8px padding = 316x316, --color-surface, --radius-md) -->
  <rect x="112" y="188" width="316" height="316" fill="#ffffff" rx="8"
    stroke="rgba(3,7,18,0.10)" stroke-width="1"
    filter="url(#cardShadow)"/>

  <!-- QR Modules (25x25 grid, module=12px, origin 120,196) -->
  <g fill="#000000">
$qrRects
  </g>

  <!-- Planet logo overlay in QR center (white backing + scaled logo) -->
  <rect x="236" y="332" width="68" height="30" fill="#ffffff" rx="2"/>
  <g transform="translate(238,334) scale(0.47)" fill="#18181B">
    <path d="$pp"/>
  </g>

  <!-- ══ COUNTDOWN PILL ══
       Design B: large number + SECONDS label below, in a bordered pill
       --color-border rgba(3,7,18,0.50), --radius-md 8px
       vs original: tiny uppercase "14 SECONDS" at --font-size-sm 14px, opacity 0.6
  -->
  <rect x="170" y="532" width="200" height="136" fill="none" rx="8"
    stroke="rgba(3,7,18,0.50)" stroke-width="2"/>

  <!-- Countdown number: NEW --font-size-5xl (3.5rem = 56px scaled to 80px for 540px canvas) -->
  <text x="270" y="608"
    font-size="80" font-weight="800" fill="#030712"
    text-anchor="middle" dominant-baseline="alphabetic"
    font-variant-numeric="tabular-nums">14</text>

  <!-- Countdown label: --font-size-sm 14px, uppercase, letter-spacing, 50% opacity -->
  <text x="270" y="629"
    font-size="13" font-weight="400" fill="#030712" opacity="0.5"
    letter-spacing="2" text-anchor="middle" dominant-baseline="alphabetic">SECONDS</text>

  <!-- ══ CTA SUBTITLE ══
       Design B: clamp(1.5rem, 3.5vw, 2rem) = ~26px, font-weight 600
       vs original: 1.25rem (20px), no weight change
       Hindi: "Scan to start your tax refund"
  -->
  <text x="270" y="726"
    font-size="26" font-weight="600" fill="#030712"
    text-anchor="middle" dominant-baseline="alphabetic">&#x905;&#x92A;&#x928;&#x93E; &#x915;&#x930; &#x935;&#x93E;&#x92A;&#x938;&#x940; &#x936;&#x941;&#x930;&#x942; &#x915;&#x930;&#x928;&#x947;</text>
  <text x="270" y="762"
    font-size="26" font-weight="600" fill="#030712"
    text-anchor="middle" dominant-baseline="alphabetic">&#x915;&#x947; &#x932;&#x93F;&#x090F; &#x938;&#x94D;&#x915;&#x948;&#x928; &#x915;&#x930;&#x947;&#x902;</text>

  <!-- ══ DEFS ══ -->
  <defs>
    <filter id="cardShadow" x="-4%" y="-4%" width="108%" height="108%">
      <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="rgba(3,7,18,0.08)"/>
    </filter>
  </defs>

</svg>
"@

$outPath = "c:\Development\shopper-integrator\planning\Designs\Kiosk Design B - Bold Light.svg"
$utf8 = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText($outPath, $svg, $utf8)
Write-Host "Created: $outPath"
