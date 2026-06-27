# Start Backend Script
Write-Host "ðŸ¤– Starting Saya Backend..." -ForegroundColor Cyan
Write-Host ""

# Check if .env exists and has token
$envPath = "backend\.env"
if (Test-Path $envPath) {
    $envContent = Get-Content $envPath -Raw
    if ($envContent -match "DISCORD_TOKEN=your_discord_bot_token_here") {
        Write-Host "âš ï¸  WARNING: You haven't set your Discord bot token!" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "Please edit backend\.env and add:" -ForegroundColor Cyan
        Write-Host "  DISCORD_TOKEN=your_actual_token_here" -ForegroundColor White
        Write-Host "  DISCORD_CLIENT_ID=your_client_id_here" -ForegroundColor White
        Write-Host ""
        Write-Host "Get your token from:" -ForegroundColor Cyan
        Write-Host "  https://discord.com/developers/applications" -ForegroundColor White
        Write-Host ""
        $continue = Read-Host "Continue anyway? (y/N)"
        if ($continue -ne "y" -and $continue -ne "Y") {
            exit 0
        }
    }
} else {
    Write-Host "âŒ .env file not found!" -ForegroundColor Red
    Write-Host "Please copy .env.example to .env and configure it" -ForegroundColor Yellow
    exit 1
}

# Start the backend
Set-Location backend
Write-Host "Starting development server..." -ForegroundColor Green
npm run dev
