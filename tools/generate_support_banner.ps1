# tools/generate_support_banner.ps1
Add-Type -AssemblyName System.Drawing

$width = 1280
$height = 720
$bitmap = New-Object System.Drawing.Bitmap($width, $height)
$g = [System.Drawing.Graphics]::FromImage($bitmap)

$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

# 1. Background: Dark Obsidian to Deep Emerald Gradient
$bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)),
    (New-Object System.Drawing.Point($width, $height)),
    [System.Drawing.Color]::FromArgb(255, 6, 12, 19),      # #060c13 Deep dark
    [System.Drawing.Color]::FromArgb(255, 4, 30, 22)       # #041e16 Emerald tint
)
$g.FillRectangle($bgBrush, 0, 0, $width, $height)

# 2. Glowing Radial Lights / Ambient Orbs
$pathGlow = New-Object System.Drawing.Drawing2D.GraphicsPath
$pathGlow.AddEllipse(700, 80, 560, 560)
$pbg = New-Object System.Drawing.Drawing2D.PathGradientBrush($pathGlow)
$pbg.CenterColor = [System.Drawing.Color]::FromArgb(90, 16, 185, 129)  # Emerald glow
$pbg.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 6, 12, 19))
$g.FillPath($pbg, $pathGlow)

$pathGlow2 = New-Object System.Drawing.Drawing2D.GraphicsPath
$pathGlow2.AddEllipse(920, 200, 320, 320)
$pbg2 = New-Object System.Drawing.Drawing2D.PathGradientBrush($pathGlow2)
$pbg2.CenterColor = [System.Drawing.Color]::FromArgb(120, 37, 211, 102) # WhatsApp bright green glow
$pbg2.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 6, 12, 19))
$g.FillPath($pbg2, $pathGlow2)

# Ambient bottom left glow
$pathGlow3 = New-Object System.Drawing.Drawing2D.GraphicsPath
$pathGlow3.AddEllipse(-100, 400, 400, 400)
$pbg3 = New-Object System.Drawing.Drawing2D.PathGradientBrush($pathGlow3)
$pbg3.CenterColor = [System.Drawing.Color]::FromArgb(40, 16, 185, 129)
$pbg3.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 6, 12, 19))
$g.FillPath($pbg3, $pathGlow3)

# 3. Grid line accents (futuristic mesh effect)
$gridPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(15, 255, 255, 255), 1)
for ($x = 60; $x -lt $width; $x += 60) {
    $g.DrawLine($gridPen, $x, 0, $x, $height)
}
for ($y = 60; $y -lt $height; $y += 60) {
    $g.DrawLine($gridPen, 0, $y, $width, $y)
}

# 4. Right Side: 3D-Like WhatsApp Glass Card & Floating Widgets
# Card Background (Glassmorphism)
$cardRect = New-Object System.Drawing.Rectangle(740, 110, 460, 500)
$cardPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$cr = 28 # Corner radius
$cardPath.AddArc($cardRect.X, $cardRect.Y, $cr*2, $cr*2, 180, 90)
$cardPath.AddArc($cardRect.Right - $cr*2, $cardRect.Y, $cr*2, $cr*2, 270, 90)
$cardPath.AddArc($cardRect.Right - $cr*2, $cardRect.Bottom - $cr*2, $cr*2, $cr*2, 0, 90)
$cardPath.AddArc($cardRect.X, $cardRect.Bottom - $cr*2, $cr*2, $cr*2, 90, 90)
$cardPath.CloseFigure()

# Drop shadow for card
$shadowPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(50, 0, 0, 0), 12)
$g.DrawPath($shadowPen, $cardPath)

$cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(210, 15, 23, 42)) # Deep slate glass
$g.FillPath($cardBrush, $cardPath)

$cardBorderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(100, 52, 211, 153), 2)
$g.DrawPath($cardBorderPen, $cardPath)

# Top Bar of Card
$topBarBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 9, 38, 27))
$topBarPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$topBarPath.AddArc($cardRect.X, $cardRect.Y, $cr*2, $cr*2, 180, 90)
$topBarPath.AddArc($cardRect.Right - $cr*2, $cardRect.Y, $cr*2, $cr*2, 270, 90)
$topBarPath.AddLine($cardRect.Right, $cardRect.Y + 80, $cardRect.X, $cardRect.Y + 80)
$topBarPath.CloseFigure()
$g.FillPath($topBarBrush, $topBarPath)

# Avatar Circle in Top Bar
$avatarBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(765, 125)),
    (New-Object System.Drawing.Point(815, 175)),
    [System.Drawing.Color]::FromArgb(255, 37, 211, 102),
    [System.Drawing.Color]::FromArgb(255, 16, 185, 129)
)
$g.FillEllipse($avatarBrush, 765, 125, 50, 50)
$g.DrawEllipse((New-Object System.Drawing.Pen([System.Drawing.Color]::White, 2)), 765, 125, 50, 50)

# Online status dot
$onlineBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 74, 222, 128))
$g.FillEllipse($onlineBrush, 804, 162, 14, 14)
$g.DrawEllipse((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 9, 38, 27), 2)), 804, 162, 14, 14)

# Top Bar Text
$fontBold = New-Object System.Drawing.Font("Segoe UI", 13, [System.Drawing.FontStyle]::Bold)
$fontRegular = New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Regular)
$fontSmall = New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Regular)
$textWhite = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$textGreen = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 110, 231, 183))
$textMuted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 148, 163, 184))

$g.DrawString("Khodim Support VIP", $fontBold, $textWhite, 830, 128)
$g.DrawString("● Selalu Online (24/7 Siaga)", $fontSmall, $textGreen, 830, 152)

# Chat Bubble 1 (User / Client)
$b1Rect = New-Object System.Drawing.Rectangle(765, 210, 350, 68)
$b1Brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(200, 30, 41, 59))
$g.FillRectangle($b1Brush, $b1Rect)
$g.DrawRectangle((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(60, 255, 255, 255), 1)), $b1Rect)
$g.DrawString("Halo tim Khodim! Mau tanya untuk", $fontRegular, $textWhite, 775, 220)
$g.DrawString("update materi promo di web bisa dibantu?", $fontRegular, $textWhite, 775, 242)

# Chat Bubble 2 (Agent / Khodim)
$b2Rect = New-Object System.Drawing.Rectangle(820, 295, 360, 85)
$b2Brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(230, 6, 78, 59)) # Emerald bubble
$g.FillRectangle($b2Brush, $b2Rect)
$g.DrawRectangle((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(120, 52, 211, 153), 1)), $b2Rect)
$g.DrawString("Halo Kak! Siap langsung kami bantu.", $fontBold, $textWhite, 832, 305)
$g.DrawString("Kirimkan materinya sekarang, tim kami", $fontRegular, $textWhite, 832, 328)
$g.DrawString("update dalam hitungan menit ya! ✓✓", $fontRegular, $textGreen, 832, 350)

# Stat Floating Badges on Card Bottom
# Badge 1: Respon < 15 Menit
$badge1Rect = New-Object System.Drawing.Rectangle(765, 410, 195, 75)
$g.FillRectangle((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 16, 185, 129))), $badge1Rect)
$g.DrawString("⚡ KECEPATAN", (New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Bold)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 6, 78, 59))), 778, 420)
$g.DrawString("< 15 Menit", (New-Object System.Drawing.Font("Segoe UI", 16, [System.Drawing.FontStyle]::Bold)), $textWhite, 776, 440)

# Badge 2: Bintang 5 Kepuasan
$badge2Rect = New-Object System.Drawing.Rectangle(980, 410, 195, 75)
$g.FillRectangle((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 30, 41, 59))), $badge2Rect)
$g.DrawRectangle((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(100, 245, 158, 11), 1)), $badge2Rect)
$g.DrawString("⭐ KEPUASAN", (New-Object System.Drawing.Font("Segoe UI", 9, [System.Drawing.FontStyle]::Bold)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 245, 158, 11))), 992, 420)
$g.DrawString("100% Ramah", (New-Object System.Drawing.Font("Segoe UI", 15, [System.Drawing.FontStyle]::Bold)), $textWhite, 990, 442)

# WhatsApp Big Floating 3D Badge on Card
$waBadge = New-Object System.Drawing.Rectangle(765, 510, 410, 70)
$waGrad = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(765, 510)),
    (New-Object System.Drawing.Point(1175, 580)),
    [System.Drawing.Color]::FromArgb(255, 37, 211, 102),
    [System.Drawing.Color]::FromArgb(255, 16, 185, 129)
)
$g.FillRectangle($waGrad, $waBadge)
$g.DrawString("KONSULTASI SANTAI VIA WHATSAPP", (New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Bold)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 6, 78, 59))), 800, 522)
$g.DrawString("Tanya Apapun Seputar Website Kapan Saja ➔", (New-Object System.Drawing.Font("Segoe UI", 10, [System.Drawing.FontStyle]::Regular)), $textWhite, 800, 545)


# 5. Left Side: Punchy Headlines & Value Pillars
# Tag Pill
$pillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 6, 78, 59))
$pillRect = New-Object System.Drawing.Rectangle(80, 115, 310, 42)
$g.FillRectangle($pillBrush, $pillRect)
$g.DrawRectangle((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 52, 211, 153), 1)), $pillRect)
$g.DrawString("💬 FULL SUPPORT RAMAH 24/7", (New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Bold)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 110, 231, 183))), 95, 124)

# Main Title (Large, Modern, Clean)
$titleFont = New-Object System.Drawing.Font("Segoe UI", 33, [System.Drawing.FontStyle]::Bold)
$g.DrawString("Full Support Ramah", $titleFont, $textWhite, 75, 180)
$g.DrawString("via WhatsApp", $titleFont, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 52, 211, 153))), 75, 235)

# Subtitle
$subFont = New-Object System.Drawing.Font("Segoe UI", 13, [System.Drawing.FontStyle]::Regular)
$g.DrawString("Bukan robot atau tiket antrean yang lama dibalas.", $subFont, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 203, 213, 225))), 80, 315)
$g.DrawString("Anda terhubung langsung dengan tim teknis profesional kami.", $subFont, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 148, 163, 184))), 80, 345)

# 3 Feature Checkmarks
$checkFont = New-Object System.Drawing.Font("Segoe UI", 13, [System.Drawing.FontStyle]::Bold)
$checkDescFont = New-Object System.Drawing.Font("Segoe UI", 11, [System.Drawing.FontStyle]::Regular)

# Row 1
$g.FillEllipse((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 185, 129))), 80, 410, 26, 26)
$g.DrawString("✓", (New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)), $textWhite, 84, 409)
$g.DrawString("Respon Gerak Cepat (< 15 Menit)", $checkFont, $textWhite, 120, 410)
$g.DrawString("Kapanpun ada kendala atau pertanyaan teknis, tim langsung siap membantu.", $checkDescFont, $textMuted, 120, 436)

# Row 2
$g.FillEllipse((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 185, 129))), 80, 480, 26, 26)
$g.DrawString("✓", (New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)), $textWhite, 84, 479)
$g.DrawString("Bimbingan Kelola Web & Update Konten", $checkFont, $textWhite, 120, 480)
$g.DrawString("Dapat panduan video santai, ganti banner, teks, produk & nomor WA.", $checkDescFont, $textMuted, 120, 506)

# Row 3
$g.FillEllipse((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 185, 129))), 80, 550, 26, 26)
$g.DrawString("✓", (New-Object System.Drawing.Font("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)), $textWhite, 84, 549)
$g.DrawString("Konsultasi Strategi Digital Gratis", $checkFont, $textWhite, 120, 550)
$g.DrawString("Diskusi cara promosi website ke media sosial, SEO & Google Bisnisku.", $checkDescFont, $textMuted, 120, 576)

# Save to JPG with quality 82
$destPath = "assets/banners/banner-support.jpg"
$encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 82)

$bitmap.Save($destPath, $encoder, $encoderParams)

$g.Dispose()
$bitmap.Dispose()

$fileInfo = Get-Item $destPath
$sizeKb = [Math]::Round($fileInfo.Length / 1024, 1)
Write-Host "Generated $destPath : $($fileInfo.Length) bytes ($sizeKb KB)"
