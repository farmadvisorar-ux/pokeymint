Add-Type -AssemblyName System.Drawing

$width = 1200
$height = 630

$bmp = New-Object System.Drawing.Bitmap($width, $height)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

# 1. Base dark background gradient
$bgRect = New-Object System.Drawing.Rectangle(0, 0, $width, $height)
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point($width, $height)),
    [System.Drawing.Color]::FromArgb(255, 8, 9, 13),
    [System.Drawing.Color]::FromArgb(255, 14, 17, 26)
)
$g.FillRectangle($bgBrush, $bgRect)
$bgBrush.Dispose()

# 2. Ambient neon glow ellipses
$glowBrush1 = New-Object System.Drawing.Drawing2D.PathGradientBrush(@(
    [System.Drawing.PointF]::new(0, 0),
    [System.Drawing.PointF]::new(600, 0),
    [System.Drawing.PointF]::new(600, 400),
    [System.Drawing.PointF]::new(0, 400)
))
$limeColor = [System.Drawing.Color]::FromArgb(204, 255, 0)
$limeSoft = [System.Drawing.Color]::FromArgb(35, 204, 255, 0)
$purpleSoft = [System.Drawing.Color]::FromArgb(45, 168, 85, 247)

$radialBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(22, 204, 255, 0))
$g.FillEllipse($radialBrush, -100, -100, 500, 500)
$radialBrush.Dispose()

$purpleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(35, 147, 51, 234))
$g.FillEllipse($purpleBrush, 700, 100, 600, 500)
$purpleBrush.Dispose()

# Subtle tech grid pattern
$gridPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(15, 255, 255, 255), 1)
for ($x = 0; $x -lt $width; $x += 40) {
    $g.DrawLine($gridPen, $x, 0, $x, $height)
}
for ($y = 0; $y -lt $height; $y += 40) {
    $g.DrawLine($gridPen, 0, $y, $width, $y)
}
$gridPen.Dispose()

# 3. Draw Hero Packs on the right side
$heroPath = Join-Path $PSScriptRoot "..\public\packs\hero-trio.png"
if (Test-Path $heroPath) {
    $heroImg = [System.Drawing.Image]::FromFile($heroPath)
    # Draw right side with nice scaling
    # Source is 1920x1080. We can place it on right half from x=540, y=30 to x=1180, y=600
    $destRect = New-Object System.Drawing.Rectangle(530, 40, 650, 550)
    $g.DrawImage($heroImg, $destRect)
    $heroImg.Dispose()
}

# 4. Draw Typography & Badges on the left
# Badge at top
$badgePen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(60, 204, 255, 0), 1)
$badgeBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 18, 22, 33))
$badgeRect = New-Object System.Drawing.Rectangle(60, 55, 410, 36)
$g.FillRectangle($badgeBg, $badgeRect)
$g.DrawRectangle($badgePen, $badgeRect)

$badgeFont = New-Object System.Drawing.Font("Arial", 9, [System.Drawing.FontStyle]::Bold)
$badgeTextBrush = New-Object System.Drawing.SolidBrush($limeColor)
$g.DrawString("100% SELL BACK - INSTANT BUYBACK - FAIR ODDS", $badgeFont, $badgeTextBrush, 75, 65)

# Logo & Brand Name
# Hexagon icon
$hexPen = New-Object System.Drawing.Pen($limeColor, 3)
$hexPoints = @(
    [System.Drawing.PointF]::new(82, 120),
    [System.Drawing.PointF]::new(98, 110),
    [System.Drawing.PointF]::new(114, 120),
    [System.Drawing.PointF]::new(114, 140),
    [System.Drawing.PointF]::new(98, 150),
    [System.Drawing.PointF]::new(82, 140)
)
$g.DrawPolygon($hexPen, $hexPoints)
$hexBrush = New-Object System.Drawing.SolidBrush($limeColor)
$g.FillEllipse($hexBrush, 94, 126, 8, 8)
$hexPen.Dispose()
$hexBrush.Dispose()

$brandFont = New-Object System.Drawing.Font("Arial Black", 38, [System.Drawing.FontStyle]::Bold)
$whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$g.DrawString("POKÉ", $brandFont, $whiteBrush, 130, 105)
$limeBrush = New-Object System.Drawing.SolidBrush($limeColor)
$g.DrawString("MINT", $brandFont, $limeBrush, 310, 105)

# Huge Headline
$headFont = New-Object System.Drawing.Font("Arial Black", 32, [System.Drawing.FontStyle]::Bold)
$g.DrawString("RIP PACKS.", $headFont, $whiteBrush, 60, 190)
$g.DrawString("GET REAL CARDS.", $headFont, $limeBrush, 60, 245)

# Description
$descFont = New-Object System.Drawing.Font("Arial", 14, [System.Drawing.FontStyle]::Regular)
$descBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(210, 160, 175, 200))
$descRect = New-Object System.Drawing.RectangleF(60, 320, 480, 80)
$g.DrawString("Digital Pokémon card unboxings powered by real TCG market data. Stash grails to your digital vault or sell back instantly for 100% cash.", $descFont, $descBrush, $descRect)

# Call to Action Pill
$ctaBg = New-Object System.Drawing.SolidBrush($limeColor)
$ctaRect = New-Object System.Drawing.Rectangle(60, 425, 340, 56)
$g.FillRectangle($ctaBg, $ctaRect)
$ctaFont = New-Object System.Drawing.Font("Arial Black", 13, [System.Drawing.FontStyle]::Bold)
$blackBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 10, 12, 16))
$g.DrawString("1 FREE PACK ON SIGNUP", $ctaFont, $blackBrush, 80, 442)

# Domain URL Pill
$urlFont = New-Object System.Drawing.Font("Courier New", 12, [System.Drawing.FontStyle]::Bold)
$urlBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 150, 165, 190))
$g.DrawString("SECURE DOMAIN: POKEYMINT.COM", $urlFont, $urlBrush, 65, 520)

# Clean up
$badgePen.Dispose()
$badgeBg.Dispose()
$badgeFont.Dispose()
$badgeTextBrush.Dispose()
$brandFont.Dispose()
$whiteBrush.Dispose()
$limeBrush.Dispose()
$headFont.Dispose()
$descFont.Dispose()
$descBrush.Dispose()
$ctaBg.Dispose()
$ctaFont.Dispose()
$blackBrush.Dispose()
$urlFont.Dispose()
$urlBrush.Dispose()
$g.Dispose()

$outPath = Join-Path $PSScriptRoot "..\public\og-preview.png"
$bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()

Write-Output "Successfully generated OpenGraph image: $outPath"
