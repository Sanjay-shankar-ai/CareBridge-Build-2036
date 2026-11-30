param(
    [string]$ReviewDir = "",
    [string]$ThumbsDir = ""
)
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$reviewDir = if ($ReviewDir) { $ReviewDir } else { Join-Path $root "out\review" }
$thumbsDir = if ($ThumbsDir) { $ThumbsDir } else { Join-Path $reviewDir "_thumbs" }

function Build-ContactSheet($files, $startIndex, $outPath) {
    $cols = 5
    $rows = [Math]::Ceiling($files.Count / $cols)
    $cellW = 480
    $cellH = 270
    $bmp = New-Object System.Drawing.Bitmap ($cols * $cellW), ($rows * $cellH)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear([System.Drawing.Color]::FromArgb(255, 43, 42, 38))
    $bgBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(215, 43, 42, 38))
    $fgBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 246, 241, 228))
    $font = New-Object System.Drawing.Font ("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)

    for ($i = 0; $i -lt $files.Count; $i++) {
        $col = $i % $cols
        $row = [Math]::Floor($i / $cols)
        $x = $col * $cellW
        $y = $row * $cellH
        $img = [System.Drawing.Image]::FromFile($files[$i].FullName)
        $g.DrawImage($img, $x, $y, $cellW, $cellH)
        $img.Dispose()

        $sec = ($startIndex + $i) * 3
        $label = "{0}:{1:D2}" -f [Math]::Floor($sec / 60), ($sec % 60)
        $g.FillRectangle($bgBrush, $x + 8, $y + 8, 60, 26)
        $g.DrawString($label, $font, $fgBrush, $x + 14, $y + 11)
    }

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    $bgBrush.Dispose()
    $fgBrush.Dispose()
    $font.Dispose()
    Write-Host "  [ok] $(Split-Path -Leaf $outPath) ($($files.Count) frames)"
}

$thumbs = Get-ChildItem -Path $thumbsDir -Filter "thumb-*.png" | Sort-Object Name
if ($thumbs.Count -gt 0) {
    $part1 = $thumbs | Select-Object -First 30
    $part2 = $thumbs | Select-Object -Skip 30
    Build-ContactSheet $part1 0 (Join-Path $reviewDir "contact-sheet-part1.png")
    if ($part2.Count -gt 0) {
        Build-ContactSheet $part2 30 (Join-Path $reviewDir "contact-sheet-part2.png")
    }
}

$crops = @(
    @{ name = "crop-100pct-scene05-options.png"; x = 480; y = 220 },
    @{ name = "crop-100pct-scene08-report.png"; x = 480; y = 240 },
    @{ name = "crop-100pct-scene11-continuity.png"; x = 480; y = 240 }
)

foreach ($c in $crops) {
    $srcPath = Join-Path $thumbsDir ("full-" + $c.name)
    if (Test-Path $srcPath) {
        $src = [System.Drawing.Image]::FromFile($srcPath)
        $dst = New-Object System.Drawing.Bitmap 960, 540
        $g = [System.Drawing.Graphics]::FromImage($dst)
        $srcRect = New-Object System.Drawing.Rectangle $c.x, $c.y, 960, 540
        $dstRect = New-Object System.Drawing.Rectangle 0, 0, 960, 540
        $g.DrawImage($src, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
        $dst.Save((Join-Path $reviewDir $c.name), [System.Drawing.Imaging.ImageFormat]::Png)
        $g.Dispose()
        $dst.Dispose()
        $src.Dispose()
        Write-Host "  [ok] $($c.name) (100% native pixel crop 960x540)"
    }
}
