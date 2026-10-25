# tools/optimize_banners.ps1
New-Item -ItemType Directory -Force -Path 'assets/banners' | Out-Null

Add-Type -AssemblyName System.Drawing

function Save-OptimizedJpg {
    param(
        [string]$sourcePath,
        [string]$destPath,
        [long]$quality = 82,
        [int]$maxWidth = 1280
    )
    $source = [System.Drawing.Image]::FromFile($sourcePath)
    
    # Calculate dimensions maintaining 16:9
    $newWidth = [Math]::Min($source.Width, $maxWidth)
    $newHeight = [int]($newWidth * 9 / 16)
    
    $destBitmap = New-Object System.Drawing.Bitmap($newWidth, $newHeight)
    $graphics = [System.Drawing.Graphics]::FromImage($destBitmap)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    
    $graphics.DrawImage($source, 0, 0, $newWidth, $newHeight)
    
    $encoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
    $encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $quality)
    
    $destBitmap.Save($destPath, $encoder, $encoderParams)
    
    $graphics.Dispose()
    $destBitmap.Dispose()
    $source.Dispose()
    
    $fileInfo = Get-Item $destPath
    $sizeKb = [Math]::Round($fileInfo.Length / 1024, 1)
    Write-Host "Saved $destPath : $($fileInfo.Length) bytes ($sizeKb KB)"
}

Save-OptimizedJpg 'C:\Users\pc\.gemini\antigravity-ide\brain\cfd194f1-731c-4d05-aec1-6443325a5948\banner_garansi_1tahun_1792917891163.jpg' 'assets/banners/banner-garansi.jpg' 82 1280
Save-OptimizedJpg 'C:\Users\pc\.gemini\antigravity-ide\brain\cfd194f1-731c-4d05-aec1-6443325a5948\banner_domain_ssl_1792917923010.jpg' 'assets/banners/banner-domain-ssl.jpg' 82 1280
Save-OptimizedJpg 'C:\Users\pc\.gemini\antigravity-ide\brain\cfd194f1-731c-4d05-aec1-6443325a5948\banner_desain_responsive_1792917945861.jpg' 'assets/banners/banner-responsive.jpg' 82 1280
