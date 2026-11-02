Add-Type -AssemblyName System.Drawing

$publicPacksDir = Join-Path $PSScriptRoot "..\public\packs"
if (-not (Test-Path $publicPacksDir)) {
    New-Item -ItemType Directory -Path $publicPacksDir -Force | Out-Null
}

function New-UltraResBoosterPack {
    param (
        [string]$Filename,
        [int]$Width = 800,
        [int]$Height = 1200,
        [string]$PrimaryColorHex,
        [string]$SecondaryColorHex,
        [string]$AccentColorHex,
        [string]$Title,
        [string]$Subtitle,
        [string]$SeriesName = "POKÉMINT TRADING CARD GAME",
        [string]$TierBadge = "HIGH TIER BOOSTED ODDS",
        [string]$PayoutBadge = "PAYS OUT UP TO $20,000",
        [string]$PokemonMascot = "CHARIZARD",
        [string]$FoilPattern = "PRISMATIC"
    )

    $bmp = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

    $c1 = [System.Drawing.ColorTranslator]::FromHtml($PrimaryColorHex)
    $c2 = [System.Drawing.ColorTranslator]::FromHtml($SecondaryColorHex)
    $accent = [System.Drawing.ColorTranslator]::FromHtml($AccentColorHex)
    $darkBase = [System.Drawing.Color]::FromArgb(255, 10, 12, 18)
    $lime = [System.Drawing.ColorTranslator]::FromHtml("#CCFF00")
    $gold = [System.Drawing.ColorTranslator]::FromHtml("#FFD700")

    # Clear transparent
    $g.Clear([System.Drawing.Color]::Transparent)

    # 1. Outer Pack Rounded Rectangle Path
    $packRect = New-Object System.Drawing.Rectangle(20, 20, ($Width - 40), ($Height - 40))
    $packPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $radius = 48
    $diam = $radius * 2
    $packPath.AddArc($packRect.X, $packRect.Y, $diam, $diam, 180, 90)
    $packPath.AddArc($packRect.Right - $diam, $packRect.Y, $diam, $diam, 270, 90)
    $packPath.AddArc($packRect.Right - $diam, $packRect.Bottom - $diam, $diam, $diam, 0, 90)
    $packPath.AddArc($packRect.X, $packRect.Bottom - $diam, $diam, $diam, 90, 90)
    $packPath.CloseFigure()

    # Drop Shadow behind pack
    for ($s = 18; $s -ge 2; $s -= 2) {
        $shadowColor = [System.Drawing.Color]::FromArgb([int](80 / $s), 0, 0, 0)
        $shadowPen = New-Object System.Drawing.Pen($shadowColor, $s)
        $g.DrawPath($shadowPen, $packPath)
        $shadowPen.Dispose()
    }

    # 2. Base Foil Metallic Gradient Fill
    $baseBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        [System.Drawing.Point]::new(20, 20),
        [System.Drawing.Point]::new($Width - 20, $Height - 20),
        $c1, $c2
    )
    # 5-stop color blend for authentic metallic sheen
    $blend = New-Object System.Drawing.Drawing2D.ColorBlend(5)
    $blend.Colors = @($c1, [System.Drawing.Color]::FromArgb(255, [Math]::Min(255, $c1.R + 60), [Math]::Min(255, $c1.G + 60), [Math]::Min(255, $c1.B + 60)), $accent, [System.Drawing.Color]::FromArgb(255, 30, 35, 50), $c2)
    $blend.Positions = @(0.0, 0.25, 0.55, 0.85, 1.0)
    $baseBrush.InterpolationColors = $blend
    $g.FillPath($baseBrush, $packPath)
    $baseBrush.Dispose()

    # 3. Holographic Prism Diagonal Light Streaks
    $prismPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(40, 255, 255, 255), 45)
    for ($i = -600; $i -lt $Width + 600; $i += 160) {
        $g.DrawLine($prismPen, $i, 0, $i + 400, $Height)
    }
    $prismPen.Dispose()

    # Dynamic Prismatic Starburst in Center
    $centerPt = [System.Drawing.Point]::new([int]($Width / 2), [int]($Height / 2) + 20)
    $starBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($packPath)
    $starBrush.CenterPoint = $centerPt
    $starBrush.CenterColor = [System.Drawing.Color]::FromArgb(120, $accent.R, $accent.G, $accent.B)
    $starBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, $c1.R, $c1.G, $c1.B))
    $g.FillPath($starBrush, $packPath)
    $starBrush.Dispose()

    # 4. Top & Bottom Metallic Crimped Seals with Serrated Teeth
    $crimpHeight = 110
    # Top Crimp
    $topCrimpRect = New-Object System.Drawing.Rectangle(20, 20, ($Width - 40), $crimpHeight)
    $topCrimpBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $topCrimpRect,
        [System.Drawing.Color]::FromArgb(255, 45, 48, 60),
        [System.Drawing.Color]::FromArgb(255, 15, 18, 25),
        [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
    )
    $g.FillRectangle($topCrimpBrush, $topCrimpRect)
    $topCrimpBrush.Dispose()

    # Top Crimp Ridges (embossed metallic teeth)
    for ($x = 24; $x -lt ($Width - 30); $x += 12) {
        $ridgePenLight = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(130, 255, 255, 255), 3)
        $ridgePenDark = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(160, 0, 0, 0), 3)
        $g.DrawLine($ridgePenLight, $x, 24, $x, 24 + $crimpHeight - 10)
        $g.DrawLine($ridgePenDark, $x + 4, 24, $x + 4, 24 + $crimpHeight - 10)
        $ridgePenLight.Dispose()
        $ridgePenDark.Dispose()
    }

    # Bottom Crimp
    $botCrimpRect = New-Object System.Drawing.Rectangle(20, ($Height - $crimpHeight - 20), ($Width - 40), $crimpHeight)
    $botCrimpBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $botCrimpRect,
        [System.Drawing.Color]::FromArgb(255, 15, 18, 25),
        [System.Drawing.Color]::FromArgb(255, 45, 48, 60),
        [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
    )
    $g.FillRectangle($botCrimpBrush, $botCrimpRect)
    $botCrimpBrush.Dispose()

    # Bottom Crimp Ridges
    for ($x = 24; $x -lt ($Width - 30); $x += 12) {
        $ridgePenLight = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(130, 255, 255, 255), 3)
        $ridgePenDark = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(160, 0, 0, 0), 3)
        $g.DrawLine($ridgePenLight, $x, $botCrimpRect.Y + 8, $x, $botCrimpRect.Bottom - 8)
        $g.DrawLine($ridgePenDark, $x + 4, $botCrimpRect.Y + 8, $x + 4, $botCrimpRect.Bottom - 8)
        $ridgePenLight.Dispose()
        $ridgePenDark.Dispose()
    }

    # 5. Interactive Tear Line on Top Crimp (Tear Notch & Dashed Line)
    $tearPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 255, 255, 255), 3)
    $tearPen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
    $tearY = 20 + $crimpHeight - 18
    $g.DrawLine($tearPen, 40, $tearY, $Width - 40, $tearY)
    $tearPen.Dispose()

    # Tear Notch Pill
    $notchRect = New-Object System.Drawing.Rectangle(50, ($tearY - 18), 160, 36)
    $notchBrush = New-Object System.Drawing.SolidBrush($lime)
    $g.FillRectangle($notchBrush, $notchRect)
    $notchBrush.Dispose()

    $notchFont = [System.Drawing.Font]::new("Arial", [float]12.0, [System.Drawing.FontStyle]::Bold)
    $notchTextBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Black)
    $g.DrawString("✂  TEAR HERE", $notchFont, $notchTextBrush, 62, ($tearY - 12))
    $notchFont.Dispose()
    $notchTextBrush.Dispose()

    # 6. Center Emblem & Mascot Aura (Cosmic Ring)
    $ringRect = New-Object System.Drawing.Rectangle([int]($Width / 2 - 250), [int]($Height / 2 - 220), 500, 500)
    $ringPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, $accent.R, $accent.G, $accent.B), 8)
    $g.DrawEllipse($ringPen, $ringRect)
    $ringPen.Dispose()

    $innerRing = New-Object System.Drawing.Rectangle([int]($Width / 2 - 220), [int]($Height / 2 - 190), 440, 440)
    $innerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(80, 255, 255, 255), 4)
    $g.DrawEllipse($innerPen, $innerRing)
    $innerPen.Dispose()

    # Mascot Stylized Silhouette / Vector Shape
    $mascotBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $innerRing,
        [System.Drawing.Color]::FromArgb(240, 255, 255, 255),
        [System.Drawing.Color]::FromArgb(180, $accent.R, $accent.G, $accent.B),
        [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal
    )

    # Stylized Mascot Wings / Claws / Aura depending on Pokemon
    if ($PokemonMascot -eq "LUGIA") {
        # Aerodynamic Guardian Wings & Eye
        $wingPath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $wingPath.AddArc([int]($Width/2 - 180), [int]($Height/2 - 100), 360, 260, 200, 140)
        $wingPath.AddLine([int]($Width/2 + 160), [int]($Height/2 + 40), [int]($Width/2), [int]($Height/2 + 120))
        $wingPath.CloseFigure()
        $g.FillPath($mascotBrush, $wingPath)
        $wingPath.Dispose()

        # Center Crest
        $crestFont = [System.Drawing.Font]::new("Arial", [float]64.0, [System.Drawing.FontStyle]::Bold)
        $crestBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
        $sf = New-Object System.Drawing.StringFormat
        $sf.Alignment = [System.Drawing.StringAlignment]::Center
        $g.DrawString("✦", $crestFont, $crestBrush, [float]($Width/2), [float]($Height/2 - 60), $sf)
        $crestFont.Dispose()
        $crestBrush.Dispose()
    }
    elseif ($PokemonMascot -eq "GENGAR") {
        # Menacing Horns & Grin
        $gengarPath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $gengarPath.AddEllipse([int]($Width/2 - 140), [int]($Height/2 - 80), 280, 240)
        $g.FillPath($mascotBrush, $gengarPath)
        $gengarPath.Dispose()

        # Eyes & Grin
        $eyeBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 255, 50, 50))
        $g.FillPolygon($eyeBrush, @([System.Drawing.Point]::new($Width/2 - 60, $Height/2 - 20), [System.Drawing.Point]::new($Width/2 - 20, $Height/2 - 20), [System.Drawing.Point]::new($Width/2 - 40, $Height/2)))
        $g.FillPolygon($eyeBrush, @([System.Drawing.Point]::new($Width/2 + 20, $Height/2 - 20), [System.Drawing.Point]::new($Width/2 + 60, $Height/2 - 20), [System.Drawing.Point]::new($Width/2 + 40, $Height/2)))
        $eyeBrush.Dispose()
    }
    elseif ($PokemonMascot -eq "RAYQUAZA") {
        # Serpentine Dragon Rings
        $rayPath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $rayPath.AddArc([int]($Width/2 - 160), [int]($Height/2 - 110), 320, 240, 45, 270)
        $rayPen = New-Object System.Drawing.Pen($gold, 18)
        $g.DrawPath($rayPen, $rayPath)
        $rayPen.Dispose()
        $rayPath.Dispose()

        $crestFont = [System.Drawing.Font]::new("Arial", [float]56.0, [System.Drawing.FontStyle]::Bold)
        $crestBrush = New-Object System.Drawing.SolidBrush($gold)
        $sf = New-Object System.Drawing.StringFormat
        $sf.Alignment = [System.Drawing.StringAlignment]::Center
        $g.DrawString("⚡", $crestFont, $crestBrush, [float]($Width/2), [float]($Height/2 - 45), $sf)
        $crestFont.Dispose()
        $crestBrush.Dispose()
    }
    else {
        # Universal Majestic Star / Dragon Crest
        $crestFont = [System.Drawing.Font]::new("Arial", [float]84.0, [System.Drawing.FontStyle]::Bold)
        $crestBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 255, 255, 255))
        $sf = New-Object System.Drawing.StringFormat
        $sf.Alignment = [System.Drawing.StringAlignment]::Center
        $g.DrawString("★", $crestFont, $crestBrush, [float]($Width/2), [float]($Height/2 - 70), $sf)
        $crestFont.Dispose()
        $crestBrush.Dispose()
    }
    $mascotBrush.Dispose()

    # 7. Typography & Badges
    $sfCenter = New-Object System.Drawing.StringFormat
    $sfCenter.Alignment = [System.Drawing.StringAlignment]::Center

    # Payout Capsule Pill (Top)
    $pillWidth = 560
    $pillHeight = 52
    $pillRect = New-Object System.Drawing.Rectangle([int]($Width / 2 - $pillWidth / 2), 160, $pillWidth, $pillHeight)
    $pillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 10, 14, 22))
    $pillBorderPen = New-Object System.Drawing.Pen($lime, 3)
    $g.FillRectangle($pillBrush, $pillRect)
    $g.DrawRectangle($pillBorderPen, $pillRect)
    $pillBrush.Dispose()
    $pillBorderPen.Dispose()

    $payoutFont = [System.Drawing.Font]::new("Arial", [float]15.0, [System.Drawing.FontStyle]::Bold)
    $payoutTextBrush = New-Object System.Drawing.SolidBrush($lime)
    $g.DrawString($PayoutBadge, $payoutFont, $payoutTextBrush, [float]($Width / 2), 174, $sfCenter)
    $payoutFont.Dispose()
    $payoutTextBrush.Dispose()

    # Series Header
    $seriesFont = [System.Drawing.Font]::new("Arial", [float]14.0, [System.Drawing.FontStyle]::Bold)
    $seriesBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 255, 255, 255))
    $g.DrawString($SeriesName, $seriesFont, $seriesBrush, [float]($Width / 2), 232, $sfCenter)
    $seriesFont.Dispose()
    $seriesBrush.Dispose()

    # Pack Title (Ultra Bold with Shadow)
    $titleFont = [System.Drawing.Font]::new("Impact", [float]56.0, [System.Drawing.FontStyle]::Regular)
    $titleShadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 0, 0, 0))
    $titleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.DrawString($Title, $titleFont, $titleShadowBrush, [float]($Width / 2 + 4), 264, $sfCenter)
    $g.DrawString($Title, $titleFont, $titleBrush, [float]($Width / 2), 260, $sfCenter)
    $titleFont.Dispose()
    $titleShadowBrush.Dispose()
    $titleBrush.Dispose()

    # Subtitle Pill
    $subFont = [System.Drawing.Font]::new("Arial", [float]16.0, [System.Drawing.FontStyle]::Bold)
    $subBrush = New-Object System.Drawing.SolidBrush($accent)
    $g.DrawString($Subtitle, $subFont, $subBrush, [float]($Width / 2), 336, $sfCenter)
    $subFont.Dispose()
    $subBrush.Dispose()

    # Tier Badge Capsule (Bottom Area)
    $tierRect = New-Object System.Drawing.Rectangle([int]($Width / 2 - 240), 920, 480, 56)
    $tierBgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 0, 0, 0))
    $tierPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 255, 255, 255), 2)
    $g.FillRectangle($tierBgBrush, $tierRect)
    $g.DrawRectangle($tierPen, $tierRect)
    $tierBgBrush.Dispose()
    $tierPen.Dispose()

    $tierFont = [System.Drawing.Font]::new("Arial", [float]15.0, [System.Drawing.FontStyle]::Bold)
    $tierTextBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.DrawString($TierBadge, $tierFont, $tierTextBrush, [float]($Width / 2), 936, $sfCenter)
    $tierFont.Dispose()
    $tierTextBrush.Dispose()

    # Official Seal & Barcode (Bottom Crimp)
    $crimpFont = [System.Drawing.Font]::new("Arial", [float]13.0, [System.Drawing.FontStyle]::Bold)
    $crimpTextBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 255, 255, 255))
    $g.DrawString("10 DIGITAL CARDS  •  AUTHENTIC BLOCKCHAIN ODDS  •  POKEYMINT.COM", $crimpFont, $crimpTextBrush, [float]($Width / 2), ($Height - 80), $sfCenter)
    $crimpFont.Dispose()
    $crimpTextBrush.Dispose()

    # Border Highlight around entire pack
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(200, 255, 255, 255), 3)
    $g.DrawPath($borderPen, $packPath)
    $borderPen.Dispose()
    $packPath.Dispose()

    $destPath = Join-Path $publicPacksDir $Filename
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Host "Created ultra-res pack: $destPath"
}

# 1. $2,500 High Roller Whale Pack (Lugia Metallic Deep Cyan & Indigo)
New-UltraResBoosterPack `
    -Filename "pack-whale-2500.png" `
    -PrimaryColorHex "#0C2340" `
    -SecondaryColorHex "#051026" `
    -AccentColorHex "#00F0FF" `
    -Title "POKÉMON $2500" `
    -Subtitle "WHALE APEX EDITION" `
    -TierBadge "★ GUARANTEED ULTRA/SIR  •  ODDS: 72% ★" `
    -PayoutBadge "JACKPOT HIT: PAYS UP TO $20,000 USD" `
    -PokemonMascot "LUGIA"

# 2. Supernova Blue Pack (Cobalt & Electric Blue)
New-UltraResBoosterPack `
    -Filename "pack-blue-supernova.png" `
    -PrimaryColorHex "#0F3875" `
    -SecondaryColorHex "#081B3B" `
    -AccentColorHex "#38BDF8" `
    -Title "SUPERNOVA" `
    -Subtitle "COBALT GRAIL EDITION" `
    -TierBadge "HIGH TIER  •  TOP ODDS: 45% SIR" `
    -PayoutBadge "PAYS OUT UP TO $12,500 USD" `
    -PokemonMascot "CHARIZARD"

# 3. Explorer Purple Gengar Pack (Deep Violet & Phantom Purple)
New-UltraResBoosterPack `
    -Filename "pack-purple-explorer.png" `
    -PrimaryColorHex "#4A1278" `
    -SecondaryColorHex "#21053B" `
    -AccentColorHex "#C084FC" `
    -Title "EXPLORER" `
    -Subtitle "SHADOW GENGAR EDITION" `
    -TierBadge "GRAIL BOOSTER  •  BOOSTED SIR HIT RATE" `
    -PayoutBadge "PAYS OUT UP TO $8,500 USD" `
    -PokemonMascot "GENGAR"

# 4. Emerald Green Rayquaza Pack (Emerald & Jade Gold)
New-UltraResBoosterPack `
    -Filename "pack-green-emerald.png" `
    -PrimaryColorHex "#064E3B" `
    -SecondaryColorHex "#022C22" `
    -AccentColorHex "#34D399" `
    -Title "EMERALD" `
    -Subtitle "RAYQUAZA SKY COLLECTION" `
    -TierBadge "MASTER TIER  •  38% HOLO/SIR HIT RATE" `
    -PayoutBadge "PAYS OUT UP TO $15,000 USD" `
    -PokemonMascot "RAYQUAZA"

# 5. Free Welcome Starter Pack (Electric Lime & Carbon Slate)
New-UltraResBoosterPack `
    -Filename "pack-free-welcome.png" `
    -PrimaryColorHex "#162810" `
    -SecondaryColorHex "#0A1208" `
    -AccentColorHex "#CCFF00" `
    -Title "FREE STARTER" `
    -Subtitle "NEW TRAINER WELCOME PACK" `
    -TierBadge "100% FREE SIGNUP BONUS  •  REAL CARDS" `
    -PayoutBadge "GUARANTEED HIT (VALUED UP TO $7.45)" `
    -PokemonMascot "GENGAR"

# 6. Ultra-High-Resolution Hero Trio Composite (1920x1080)
function New-UltraResHeroTrio {
    param(
        [string]$Filename = "hero-trio.png",
        [int]$Width = 1920,
        [int]$Height = 1080
    )

    $bmp = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

    $g.Clear([System.Drawing.Color]::Transparent)

    # Load high-res individual packs
    $pBlue = [System.Drawing.Image]::FromFile((Join-Path $publicPacksDir "pack-blue-supernova.png"))
    $pPurple = [System.Drawing.Image]::FromFile((Join-Path $publicPacksDir "pack-purple-explorer.png"))
    $pGreen = [System.Drawing.Image]::FromFile((Join-Path $publicPacksDir "pack-green-emerald.png"))

    $packW = 480
    $packH = 720

    # Draw Back Glow Vortex
    $centerGlowRect = New-Object System.Drawing.Rectangle([int]($Width/2 - 600), [int]($Height/2 - 400), 1200, 800)
    $glowPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $glowPath.AddEllipse($centerGlowRect)
    $centerGlowBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush($glowPath)
    $centerGlowBrush.CenterColor = [System.Drawing.Color]::FromArgb(100, 204, 255, 0)
    $centerGlowBrush.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 0, 0, 0))
    $g.FillPath($centerGlowBrush, $glowPath)
    $centerGlowBrush.Dispose()
    $glowPath.Dispose()

    # Draw Left Pack: Supernova Blue (Angled & Tilted)
    $g.TranslateTransform(520, 540)
    $g.RotateTransform(-12)
    $g.DrawImage($pBlue, -($packW/2), -($packH/2), $packW, $packH)
    $g.ResetTransform()

    # Draw Right Pack: Emerald Green (Angled & Tilted)
    $g.TranslateTransform(1400, 540)
    $g.RotateTransform(12)
    $g.DrawImage($pGreen, -($packW/2), -($packH/2), $packW, $packH)
    $g.ResetTransform()

    # Draw Center King Pack: Explorer Purple Gengar (Hero Size Front & Center)
    $centerW = 540
    $centerH = 810
    $g.TranslateTransform(960, 510)
    $g.DrawImage($pPurple, -($centerW/2), -($centerH/2), $centerW, $centerH)
    $g.ResetTransform()

    # Swirling Luminous Energy Ribbons in Neon Lime and Gold
    $ribbonPen1 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 204, 255, 0), 10)
    $ribbonPen2 = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 255, 215, 0), 6)
    $ribbonPath1 = New-Object System.Drawing.Drawing2D.GraphicsPath
    $ribbonPath1.AddBezier(280, 720, 680, 420, 1240, 760, 1680, 480)
    $g.DrawPath($ribbonPen1, $ribbonPath1)

    $ribbonPath2 = New-Object System.Drawing.Drawing2D.GraphicsPath
    $ribbonPath2.AddBezier(320, 520, 780, 780, 1180, 360, 1640, 680)
    $g.DrawPath($ribbonPen2, $ribbonPath2)

    $ribbonPen1.Dispose()
    $ribbonPen2.Dispose()
    $ribbonPath1.Dispose()
    $ribbonPath2.Dispose()

    # Floating Metallic Confetti Sparks
    $rnd = New-Object System.Random(42)
    $confettiColors = @(
        [System.Drawing.Color]::FromArgb(240, 204, 255, 0),
        [System.Drawing.Color]::FromArgb(240, 255, 215, 0),
        [System.Drawing.Color]::FromArgb(220, 255, 255, 255),
        [System.Drawing.Color]::FromArgb(200, 56, 189, 248)
    )

    for ($k = 0; $k -lt 70; $k++) {
        $cx = $rnd.Next(200, $Width - 200)
        $cy = $rnd.Next(150, $Height - 150)
        $cColor = $confettiColors[$rnd.Next(0, $confettiColors.Length)]
        $cBrush = New-Object System.Drawing.SolidBrush($cColor)
        $cSize = $rnd.Next(10, 24)
        $rot = $rnd.Next(0, 360)

        $g.TranslateTransform($cx, $cy)
        $g.RotateTransform($rot)
        $g.FillRectangle($cBrush, -($cSize/2), -($cSize/4), $cSize, [int]($cSize/2))
        $g.ResetTransform()
        $cBrush.Dispose()
    }

    $pBlue.Dispose()
    $pPurple.Dispose()
    $pGreen.Dispose()

    $destPath = Join-Path $publicPacksDir $Filename
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Host "Created ultra-res hero trio: $destPath"
}

New-UltraResHeroTrio
Write-Host "All ultra-res pack graphics successfully generated!"
