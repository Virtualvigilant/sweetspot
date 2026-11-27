Add-Type -AssemblyName System.Drawing

$texDir = Join-Path $PSScriptRoot "..\public\textures"
New-Item -ItemType Directory -Force -Path $texDir | Out-Null

# ---------------------------------------------------------------------------
# 1. Front Circular Medallion Badge (1024 x 1024): THE SWEET SPOT • NAKURU
# ---------------------------------------------------------------------------
$size = 1024
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$creamBg = [System.Drawing.Color]::FromArgb(255, 246, 239, 228)
$g.Clear($creamBg)

$inkColor = [System.Drawing.Color]::FromArgb(255, 36, 25, 20)
$softInk = [System.Drawing.Color]::FromArgb(75, 36, 25, 20)

$penOuter = New-Object System.Drawing.Pen($inkColor, 8)
$g.DrawEllipse($penOuter, 74, 74, 876, 876)

$penInner = New-Object System.Drawing.Pen($softInk, 3)
$g.DrawEllipse($penInner, 94, 94, 836, 836)

$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = [System.Drawing.StringAlignment]::Center
$sf.LineAlignment = [System.Drawing.StringAlignment]::Center

$brushInk = New-Object System.Drawing.SolidBrush($inkColor)
$fontSmall = New-Object System.Drawing.Font("Segoe UI", 42, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$fontBig = New-Object System.Drawing.Font("Segoe UI Semibold", 116, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fontArc = New-Object System.Drawing.Font("Segoe UI Semibold", 34, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

$g.DrawString("T H E", $fontSmall, $brushInk, [float]512, [float]365, $sf)
$g.DrawString("SWEET", $fontBig, $brushInk, [float]512, [float]478, $sf)
$g.DrawString("SPOT", $fontBig, $brushInk, [float]512, [float]598, $sf)

# Little botanical two-leaf sprout icon at (512, 712)
$penLeaf = New-Object System.Drawing.Pen($inkColor, 6)
$g.DrawArc($penLeaf, 480, 690, 32, 36, 90, 180)
$g.DrawArc($penLeaf, 512, 690, 32, 36, 270, 180)
$g.DrawLine($penLeaf, 482, 706, 512, 726)
$g.DrawLine($penLeaf, 542, 706, 512, 726)

# Curved bottom arc text: HANDCRAFTED IN NAKURU
$arcText = "HANDCRAFTED IN NAKURU"
$radius = 366.0
$totalSpanDeg = 112.0
$startDeg = 90.0 + ($totalSpanDeg / 2.0)

for ($i = 0; $i -lt $arcText.Length; $i++) {
    $ch = $arcText[$i].ToString()
    $frac = $i / [double]($arcText.Length - 1)
    $deg = $startDeg - ($frac * $totalSpanDeg)
    $rad = $deg * [Math]::PI / 180.0
    $x = 512.0 + [Math]::Cos($rad) * $radius
    $y = 512.0 + [Math]::Sin($rad) * $radius

    $state = $g.Save()
    $g.TranslateTransform([float]$x, [float]$y)
    $g.RotateTransform([float]($deg - 90.0))
    $g.DrawString($ch, $fontArc, $brushInk, [float]0, [float]0, $sf)
    $g.Restore($state)
}

$badgePath = Join-Path $texDir "front_badge.png"
$bmp.Save($badgePath, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose()
$bmp.Dispose()

# ---------------------------------------------------------------------------
# 2. Kraft Tamper Seal Strip (512 x 2048): SEALED FRESH • PEEL TO INDULGE
# ---------------------------------------------------------------------------
$sw = 512
$sh = 2048
$bmpS = New-Object System.Drawing.Bitmap($sw, $sh)
$gs = [System.Drawing.Graphics]::FromImage($bmpS)
$gs.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$gs.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$kraftColor = [System.Drawing.Color]::FromArgb(255, 202, 163, 116)
$gs.Clear($kraftColor)

$rand = New-Object System.Random(42)
$penDarkFiber = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(22, 85, 52, 24), 2)
$penLightFiber = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(20, 255, 238, 212), 2)
for ($k = 0; $k -lt 2200; $k++) {
    $fx = $rand.Next(0, $sw)
    $fy = $rand.Next(0, $sh - 30)
    $flen = $rand.Next(8, 28)
    if ($k % 2 -eq 0) {
        $gs.DrawLine($penDarkFiber, $fx, $fy, $fx, $fy + $flen)
    } else {
        $gs.DrawLine($penLightFiber, $fx, $fy, $fx, $fy + $flen)
    }
}

$fontSeal = New-Object System.Drawing.Font("Segoe UI Semibold", 42, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$brushSeal = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 38, 24, 15))

$st1 = $gs.Save()
$gs.TranslateTransform(256, 410)
$gs.RotateTransform(-90)
$gs.DrawString("SEALED FRESH  •  PEEL TO INDULGE", $fontSeal, $brushSeal, [float]0, [float]0, $sf)
$gs.Restore($st1)

$st2 = $gs.Save()
$gs.TranslateTransform(256, 1520)
$gs.RotateTransform(90)
$gs.DrawString("SEALED FRESH  •  PEEL TO INDULGE", $fontSeal, $brushSeal, [float]0, [float]0, $sf)
$gs.Restore($st2)

$sealPath = Join-Path $texDir "seal_strip.png"
$bmpS.Save($sealPath, [System.Drawing.Imaging.ImageFormat]::Png)
$gs.Dispose()
$bmpS.Dispose()

Write-Host "TEXTURES_CREATED_OK: $badgePath , $sealPath"
