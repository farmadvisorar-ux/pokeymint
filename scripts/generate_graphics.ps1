Add-Type -AssemblyName System.Drawing

$packDir = Join-Path $PSScriptRoot "..\public\packs"
if (-not (Test-Path $packDir)) {
    New-Item -ItemType Directory -Force -Path $packDir | Out-Null
}

function New-BoosterPackBitmap {
    param (
        [int]$Width = 440,
        [int]$Height = 620,
        [System.Drawing.Color]$TopColor,
        [System.Drawing.Color]$BottomColor,
        [System.Drawing.Color]$AccentColor,
        [string]$PackTitle,
        [string]$Subtitle,
        [string]$SeriesName,
        [string]$BadgeText,
        [string]$PokemonSymbol
    )

    $bmp = New-Object System.Drawing.Bitmap $Width, $Height
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    # Pack body dimensions (centered)
    $packX = 40
    $packY = 30
    $packW = $Width - 80
    $packH = $Height - 60

    # 1. Outer foil shadow
    $shadowRect = New-Object System.Drawing.Rectangle ($packX - 6), ($packY + 10), ($packW + 12), ($packH + 12)
    $shadowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(100, 0, 0, 0))
    $g.FillRectangle($shadowBrush, $shadowRect)
    $shadowBrush.Dispose()

    # 2. Main foil pack background gradient
    $packRect = New-Object System.Drawing.Rectangle $packX, $packY, $packW, $packH
    $foilBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        $packRect,
        $TopColor,
        $BottomColor,
        75.0
    )
    $g.FillRectangle($foilBrush, $packRect)
    $foilBrush.Dispose()

    # 3. Top and Bottom crimped foil seals
    $crimpHeight = 34
    
    # Top Crimp
    $topCrimpRect = New-Object System.Drawing.Rectangle $packX, $packY, $packW, $crimpHeight
    $crimpBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        $topCrimpRect,
        [System.Drawing.Color]::FromArgb(230, 255, 255, 255),
        [System.Drawing.Color]::FromArgb(60, 0, 0, 0),
        90.0
    )
    $g.FillRectangle($crimpBrush, $topCrimpRect)
    $crimpBrush.Dispose()

    # Vertical ridges on top crimp
    $penRidge = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(90, 0, 0, 0), 2)
    $penRidgeLight = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(140, 255, 255, 255), 1)
    for ($rx = $packX; $rx -lt ($packX + $packW); $rx += 7) {
        $g.DrawLine($penRidge, $rx, $packY, $rx, ($packY + $crimpHeight))
        $g.DrawLine($penRidgeLight, ($rx + 1), $packY, ($rx + 1), ($packY + $crimpHeight))
    }

    # Bottom Crimp
    $botCrimpY = $packY + $packH - $crimpHeight
    $botCrimpRect = New-Object System.Drawing.Rectangle $packX, $botCrimpY, $packW, $crimpHeight
    $crimpBrushBot = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        $botCrimpRect,
        [System.Drawing.Color]::FromArgb(80, 0, 0, 0),
        [System.Drawing.Color]::FromArgb(220, 255, 255, 255),
        90.0
    )
    $g.FillRectangle($crimpBrushBot, $botCrimpRect)
    $crimpBrushBot.Dispose()

    for ($rx = $packX; $rx -lt ($packX + $packW); $rx += 7) {
        $g.DrawLine($penRidge, $rx, $botCrimpY, $rx, ($botCrimpY + $crimpHeight))
        $g.DrawLine($penRidgeLight, ($rx + 1), $botCrimpY, ($rx + 1), ($botCrimpY + $crimpHeight))
    }
    $penRidge.Dispose()
    $penRidgeLight.Dispose()

    # 4. Diagonal Metallic Foil Sheen Across Pack
    $shinePen1 = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(65, 255, 255, 255), 45)
    $g.DrawLine($shinePen1, ($packX - 40), ($packY + $packH), ($packX + $packW + 40), $packY)
    $shinePen1.Dispose()

    $shinePen2 = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(120, 255, 255, 255), 16)
    $g.DrawLine($shinePen2, ($packX - 20), ($packY + $packH), ($packX + $packW + 60), $packY)
    $shinePen2.Dispose()

    # 5. Central glowing emblem circle
    $centerCircleX = $packX + [int]($packW / 2) - 95
    $centerCircleY = $packY + 140
    $circleRect = New-Object System.Drawing.Rectangle $centerCircleX, $centerCircleY, 190, 190

    $circleBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(40, 0, 0, 0))
    $g.FillEllipse($circleBrush, $circleRect)
    $circleBrush.Dispose()

    $ringPen = New-Object System.Drawing.Pen ($AccentColor, 3)
    $g.DrawEllipse($ringPen, $circleRect)
    $ringPen.Dispose()

    # Inner Glow
    $innerCircleRect = New-Object System.Drawing.Rectangle ($centerCircleX + 15), ($centerCircleY + 15), 160, 160
    $innerGlow = New-Object System.Drawing.Drawing2D.LinearGradientBrush (
        $innerCircleRect,
        [System.Drawing.Color]::FromArgb(140, $AccentColor.R, $AccentColor.G, $AccentColor.B),
        [System.Drawing.Color]::FromArgb(10, 0, 0, 0),
        45.0
    )
    $g.FillEllipse($innerGlow, $innerCircleRect)
    $innerGlow.Dispose()

    # 6. Top Branding
    $logoFont = [System.Drawing.Font]::new("Arial", [float]11.0, [System.Drawing.FontStyle]::Bold)
    $logoBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(235, 255, 255, 255))
    $sfCenter = New-Object System.Drawing.StringFormat
    $sfCenter.Alignment = [System.Drawing.StringAlignment]::Center

    $g.DrawString("POKEMINT EXCLUSIVE", $logoFont, $logoBrush, [float]($packX + ($packW / 2)), [float]($packY + $crimpHeight + 12), $sfCenter)

    # 7. Badge if present
    if ($BadgeText) {
        $badgeFont = [System.Drawing.Font]::new("Arial", [float]9.0, [System.Drawing.FontStyle]::Bold)
        $badgeBg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(240, 204, 255, 0))
        $badgeTextBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::Black)
        
        $badgeW = 200
        $badgeH = 24
        $badgeX = $packX + [int](($packW - $badgeW) / 2)
        $badgeY = $packY + $crimpHeight + 36
        $badgeRect = New-Object System.Drawing.Rectangle $badgeX, $badgeY, $badgeW, $badgeH
        
        $g.FillRectangle($badgeBg, $badgeRect)
        $g.DrawString($BadgeText.ToUpper(), $badgeFont, $badgeTextBrush, [float]($packX + ($packW / 2)), [float]($badgeY + 4), $sfCenter)
        
        $badgeFont.Dispose()
        $badgeBg.Dispose()
        $badgeTextBrush.Dispose()
    }

    # 8. Main Symbol Text
    $symbolFont = [System.Drawing.Font]::new("Impact", [float]38.0, [System.Drawing.FontStyle]::Bold)
    $symbolBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
    $g.DrawString($PokemonSymbol, $symbolFont, $symbolBrush, [float]($packX + ($packW / 2)), [float]($centerCircleY + 65), $sfCenter)
    $symbolFont.Dispose()
    $symbolBrush.Dispose()

    # 9. Pack Title
    $titleFont = [System.Drawing.Font]::new("Arial", [float]20.0, [System.Drawing.FontStyle]::Bold)
    $titleBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
    $titleShadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(180, 0, 0, 0))

    $titleY = $packY + $packH - $crimpHeight - 95
    $g.DrawString($PackTitle.ToUpper(), $titleFont, $titleShadow, [float]($packX + ($packW / 2) + 2), [float]($titleY + 2), $sfCenter)
    $g.DrawString($PackTitle.ToUpper(), $titleFont, $titleBrush, [float]($packX + ($packW / 2)), [float]$titleY, $sfCenter)

    # 10. Subtitle & Collection Name
    $subFont = [System.Drawing.Font]::new("Arial", [float]9.0, [System.Drawing.FontStyle]::Bold)
    $subBrush = New-Object System.Drawing.SolidBrush $AccentColor
    $g.DrawString($Subtitle.ToUpper(), $subFont, $subBrush, [float]($packX + ($packW / 2)), [float]($titleY + 34), $sfCenter)

    $seriesFont = [System.Drawing.Font]::new("Arial", [float]8.0, [System.Drawing.FontStyle]::Bold)
    $seriesBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(200, 255, 255, 255))
    $g.DrawString($SeriesName.ToUpper(), $seriesFont, $seriesBrush, [float]($packX + ($packW / 2)), [float]($titleY + 52), $sfCenter)

    # 11. Card count at bottom
    $botTagFont = [System.Drawing.Font]::new("Arial", [float]8.0, [System.Drawing.FontStyle]::Bold)
    $botTagBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(160, 255, 255, 255))
    $g.DrawString("5 CARDS · 100% BUYBACK · REAL TCG VALUES", $botTagFont, $botTagBrush, [float]($packX + ($packW / 2)), [float]($botCrimpY - 18), $sfCenter)

    # Clean up
    $logoFont.Dispose()
    $logoBrush.Dispose()
    $titleFont.Dispose()
    $titleBrush.Dispose()
    $titleShadow.Dispose()
    $subFont.Dispose()
    $subBrush.Dispose()
    $seriesFont.Dispose()
    $seriesBrush.Dispose()
    $botTagFont.Dispose()
    $botTagBrush.Dispose()
    $sfCenter.Dispose()
    $g.Dispose()

    return $bmp
}

# 1. Supernova Blue
Write-Host 'Generating Supernova Blue Pack...'
$blue = New-BoosterPackBitmap `
    -TopColor ([System.Drawing.Color]::FromArgb(255, 10, 65, 160)) `
    -BottomColor ([System.Drawing.Color]::FromArgb(255, 3, 20, 65)) `
    -AccentColor ([System.Drawing.Color]::FromArgb(255, 0, 220, 255)) `
    -PackTitle "SUPERNOVA" `
    -Subtitle "POKEMON EX APEX COLLECTION" `
    -SeriesName "AUTHENTIC TCG HITS" `
    -BadgeText "TOP PULL: $350.00" `
    -PokemonSymbol "CHARIZARD"
$pBlue = Join-Path $packDir "pack-blue-supernova.png"
$blue.Save($pBlue, [System.Drawing.Imaging.ImageFormat]::Png)

# 2. Explorer Purple
Write-Host 'Generating Explorer Purple Pack...'
$purple = New-BoosterPackBitmap `
    -TopColor ([System.Drawing.Color]::FromArgb(255, 85, 20, 140)) `
    -BottomColor ([System.Drawing.Color]::FromArgb(255, 25, 4, 50)) `
    -AccentColor ([System.Drawing.Color]::FromArgb(255, 215, 80, 255)) `
    -PackTitle "EXPLORER" `
    -Subtitle "SHADOW GENGAR COLLECTION" `
    -SeriesName "LOST ORIGIN AND CROWN ZENITH" `
    -BadgeText "SECRET RARE CHASE" `
    -PokemonSymbol "GENGAR"
$pPurple = Join-Path $packDir "pack-purple-explorer.png"
$purple.Save($pPurple, [System.Drawing.Imaging.ImageFormat]::Png)

# 3. Emerald Green
Write-Host 'Generating Emerald Green Pack...'
$green = New-BoosterPackBitmap `
    -TopColor ([System.Drawing.Color]::FromArgb(255, 12, 105, 55)) `
    -BottomColor ([System.Drawing.Color]::FromArgb(255, 4, 38, 18)) `
    -AccentColor ([System.Drawing.Color]::FromArgb(255, 204, 255, 0)) `
    -PackTitle "EMERALD" `
    -Subtitle "SKY STREAM RAYQUAZA" `
    -SeriesName "EVOLVING SKIES" `
    -BadgeText "HIGH HIT RATE" `
    -PokemonSymbol "RAYQUAZA"
$pGreen = Join-Path $packDir "pack-green-emerald.png"
$green.Save($pGreen, [System.Drawing.Imaging.ImageFormat]::Png)

# 4. Pokemon $2500 Pack (From user screenshot!)
Write-Host 'Generating Pokemon $2500 Whale Pack...'
$whale2500 = New-BoosterPackBitmap `
    -TopColor ([System.Drawing.Color]::FromArgb(255, 15, 30, 55)) `
    -BottomColor ([System.Drawing.Color]::FromArgb(255, 5, 10, 22)) `
    -AccentColor ([System.Drawing.Color]::FromArgb(255, 225, 245, 255)) `
    -PackTitle "POKEMON $2500" `
    -Subtitle "HIGH ROLLER WHALE VAULT" `
    -SeriesName "PAYS OUT UP TO $20,000 USD" `
    -BadgeText "$20,000 JACKPOT" `
    -PokemonSymbol "LUGIA"
$pWhale = Join-Path $packDir "pack-whale-2500.png"
$whale2500.Save($pWhale, [System.Drawing.Imaging.ImageFormat]::Png)
$whale2500.Dispose()

# 5. Free Welcome Starter Pack
Write-Host 'Generating Free Welcome Pack...'
$freePack = New-BoosterPackBitmap `
    -TopColor ([System.Drawing.Color]::FromArgb(255, 95, 30, 150)) `
    -BottomColor ([System.Drawing.Color]::FromArgb(255, 25, 10, 45)) `
    -AccentColor ([System.Drawing.Color]::FromArgb(255, 255, 215, 0)) `
    -PackTitle "STARTER BOOSTER" `
    -Subtitle "NEW TRAINER WELCOME PACK" `
    -SeriesName "100% FREE ON SIGN UP" `
    -BadgeText "100% FREE PACK" `
    -PokemonSymbol "PIKACHU"
$pFree = Join-Path $packDir "pack-free-welcome.png"
$freePack.Save($pFree, [System.Drawing.Imaging.ImageFormat]::Png)
$freePack.Dispose()

# 6. Hero Trio Composite
Write-Host 'Generating Hero Trio Composite...'
$heroW = 1000
$heroH = 680
$heroBmp = New-Object System.Drawing.Bitmap $heroW, $heroH
$hg = [System.Drawing.Graphics]::FromImage($heroBmp)
$hg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$hg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

# Ground glow
$glowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(25, 204, 255, 0))
$hg.FillEllipse($glowBrush, 120, 400, 760, 240)
$glowBrush.Dispose()

# Draw Left Pack (Blue Supernova - Angled slightly)
$hg.TranslateTransform(250, 310)
$hg.RotateTransform(-12)
$hg.DrawImage($blue, -140, -220, 280, 440)
$hg.ResetTransform()

# Draw Right Pack (Green Emerald - Angled slightly)
$hg.TranslateTransform(750, 310)
$hg.RotateTransform(12)
$hg.DrawImage($green, -140, -220, 280, 440)
$hg.ResetTransform()

# Draw Center Pack (Purple Explorer - Front and Center, largest)
$hg.TranslateTransform(500, 280)
$hg.DrawImage($purple, -165, -250, 330, 500)
$hg.ResetTransform()

# Swirling Luminous Energy Ribbons
$goldPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(240, 255, 215, 0), 4)
$limePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(250, 204, 255, 0), 5)
$cyanPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(220, 0, 240, 255), 3)

$hg.DrawArc($goldPen, 180, 180, 640, 280, 160, 220)
$hg.DrawArc($limePen, 160, 240, 680, 260, 30, 180)
$hg.DrawBezier($cyanPen, 180, 380, 360, 460, 620, 280, 820, 320)

$goldPen.Dispose()
$limePen.Dispose()
$cyanPen.Dispose()

# Golden & Metallic Foil Confetti Flakes floating in 3D
$rand = New-Object System.Random 42
for ($i = 0; $i -lt 45; $i++) {
    $cx = $rand.Next(100, 900)
    $cy = $rand.Next(100, 580)
    $cs = $rand.Next(6, 16)
    $cAngle = $rand.Next(0, 180)
    
    $colors = @(
        [System.Drawing.Color]::FromArgb(240, 204, 255, 0),
        [System.Drawing.Color]::FromArgb(240, 255, 215, 0),
        [System.Drawing.Color]::FromArgb(220, 0, 240, 255),
        [System.Drawing.Color]::FromArgb(200, 255, 255, 255)
    )
    $pickCol = $colors[$rand.Next(0, $colors.Length)]
    $cBrush = New-Object System.Drawing.SolidBrush $pickCol

    $hg.TranslateTransform($cx, $cy)
    $hg.RotateTransform($cAngle)
    $hg.FillRectangle($cBrush, [int](-$cs/2), [int](-$cs/4), $cs, [int]($cs/2))
    $hg.ResetTransform()
    $cBrush.Dispose()
}

$blue.Dispose()
$purple.Dispose()
$green.Dispose()
$hg.Dispose()

$pHero = Join-Path $packDir "hero-trio.png"
$heroBmp.Save($pHero, [System.Drawing.Imaging.ImageFormat]::Png)
$heroBmp.Dispose()

Write-Host "SUCCESS: All booster pack graphics generated successfully!"
