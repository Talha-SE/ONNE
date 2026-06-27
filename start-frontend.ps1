# Start Frontend Script
Write-Host "ðŸŒ Starting Saya Dashboard..." -ForegroundColor Cyan
Write-Host ""

Set-Location frontend

Write-Host "Starting Next.js development server..." -ForegroundColor Green
Write-Host "Dashboard will be available at: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""

npm run dev
