# Quick Start Script for Windows PowerShell

Write-Host "ðŸš€ Starting Saya Setup..." -ForegroundColor Cyan
Write-Host ""

# Check for Node.js
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "âœ… Node.js $nodeVersion found" -ForegroundColor Green
} catch {
    Write-Host "âŒ Node.js not found. Please install Node.js 18+ from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Check for npm
try {
    $npmVersion = npm --version
    Write-Host "âœ… npm $npmVersion found" -ForegroundColor Green
} catch {
    Write-Host "âŒ npm not found" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "ðŸ“¦ Installing Backend Dependencies..." -ForegroundColor Cyan
Set-Location backend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "âŒ Backend installation failed" -ForegroundColor Red
    exit 1
}
Write-Host "âœ… Backend dependencies installed" -ForegroundColor Green

Write-Host ""
Write-Host "ðŸ“¦ Installing Frontend Dependencies..." -ForegroundColor Cyan
Set-Location ../frontend
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "âŒ Frontend installation failed" -ForegroundColor Red
    exit 1
}
Write-Host "âœ… Frontend dependencies installed" -ForegroundColor Green

Set-Location ..

Write-Host ""
Write-Host "âœ… Installation Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "âš ï¸  IMPORTANT: Before running, you must:" -ForegroundColor Yellow
Write-Host "   1. Edit backend\.env with your Discord bot token" -ForegroundColor Yellow
Write-Host "   2. Start MongoDB (or use MongoDB Atlas)" -ForegroundColor Yellow
Write-Host "   3. Run: cd backend && node src/utils/deploy-commands.js" -ForegroundColor Yellow
Write-Host ""
Write-Host "ðŸ“– See SETUP.md for detailed instructions" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start the bot:" -ForegroundColor Cyan
Write-Host "   cd backend && npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "To start the dashboard:" -ForegroundColor Cyan
Write-Host "   cd frontend && npm run dev" -ForegroundColor White
