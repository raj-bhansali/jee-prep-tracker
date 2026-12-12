param(
  [int]$Port = 4173
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$FullRoot = [System.IO.Path]::GetFullPath($Root)
$Listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
$Listener.Start()
Write-Host "JEEForge running at http://127.0.0.1:$Port/ (Press Ctrl+C to stop)"

$MimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.svg'  = 'image/svg+xml'
}

try {
  while ($true) {
    $Client = $Listener.AcceptTcpClient()
    try {
      $Stream = $Client.GetStream()
      $Reader = New-Object System.IO.StreamReader($Stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $RequestLine = $Reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($RequestLine)) { $Client.Close(); continue }

      while ($true) {
        $HeaderLine = $Reader.ReadLine()
        if ([string]::IsNullOrEmpty($HeaderLine)) { break }
      }

      $Parts = $RequestLine.Split(' ')
      $RawUrl = if ($Parts.Length -ge 2) { $Parts[1] } else { '/' }
      $PathOnly = ($RawUrl.Split('?')[0]).TrimStart('/')
      if ([string]::IsNullOrEmpty($PathOnly)) { $PathOnly = 'index.html' }

      $Candidate = [System.IO.Path]::GetFullPath((Join-Path $FullRoot ($PathOnly -replace '/', '\')))
      if (-not $Candidate.StartsWith($FullRoot) -or -not (Test-Path $Candidate -PathType Leaf)) {
        $Body = [System.Text.Encoding]::UTF8.GetBytes('Not Found')
        $Head = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 404 Not Found`r`nContent-Length: $($Body.Length)`r`nConnection: close`r`n`r`n")
        $Stream.Write($Head, 0, $Head.Length)
        $Stream.Write($Body, 0, $Body.Length)
      } else {
        $Ext = [System.IO.Path]::GetExtension($Candidate).ToLowerInvariant()
        $Mime = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { 'application/octet-stream' }
        $Body = [System.IO.File]::ReadAllBytes($Candidate)
        $Head = [System.Text.Encoding]::ASCII.GetBytes("HTTP/1.1 200 OK`r`nContent-Type: $Mime`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n")
        $Stream.Write($Head, 0, $Head.Length)
        $Stream.Write($Body, 0, $Body.Length)
      }
      $Stream.Flush()
    } finally {
      $Client.Close()
    }
  }
} finally {
  $Listener.Stop()
}
