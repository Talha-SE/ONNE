# Deploy Commands Script
Write-Host "🚀 Deploying Discord Slash Commands..." -ForegroundColor Cyan
Write-Host ""

# Check if .env exists and has token
$envPath = "backend\.env"
if (Test-Path $envPath) {
    $envContent = Get-Content $envPath -Raw
    if ($envContent -match "DISCORD_TOKEN=your_discord_bot_token_here") {
        Write-Host "❌ ERROR: You haven't set your Discord credentials!" -ForegroundColor Red
        Write-Host ""
        Write-Host "Please edit backend\.env and add:" -ForegroundColor Yellow
        Write-Host "  DISCORD_TOKEN=your_actual_token_here" -ForegroundColor White
        Write-Host "  DISCORD_CLIENT_ID=your_client_id_here" -ForegroundColor White
        Write-Host ""
        Write-Host "Get these from:" -ForegroundColor Yellow
        Write-Host "  https://discord.com/developers/applications" -ForegroundColor White
        exit 1
    }
} else {
    Write-Host "❌ .env file not found!" -ForegroundColor Red
    exit 1
}

Set-Location backend

Write-Host "Registering commands with Discord..." -ForegroundColor Green
node src/utils/deploy-commands.js

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ Commands deployed successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Your bot now has these commands:" -ForegroundColor Cyan
    Write-Host "  • /help - Get help" -ForegroundColor White
    Write-Host "  • /appeal - Appeal moderation" -ForegroundColor White
    Write-Host "  • /leaderboard - XP rankings" -ForegroundColor White
    Write-Host "  • /moderation - AI moderation" -ForegroundColor White
    Write-Host "  • /reviewappeal - Review appeals" -ForegroundColor White
    Write-Host "  • /role - Manage roles" -ForegroundColor White
    Write-Host "  • /poll - Create polls" -ForegroundColor White
    Write-Host "  • /ticket - Support tickets" -ForegroundColor White
    Write-Host "  • /announce - Announcements" -ForegroundColor White
    Write-Host "  • /backup - Backup & restore" -ForegroundColor White
    Write-Host "  • /bridge - Cross-server bridge" -ForegroundColor White
    Write-Host "  • /setup - Configure features" -ForegroundColor White
    Write-Host "  • /stats - Server analytics" -ForegroundColor White
} else {
    Write-Host ""
    Write-Host "❌ Command deployment failed!" -ForegroundColor Red
    Write-Host "Please check your Discord token and client ID" -ForegroundColor Yellow
}
