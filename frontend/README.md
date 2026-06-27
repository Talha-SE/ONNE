# Saya Dashboard

Modern web dashboard for Saya Discord bot.

## Features

- ðŸ“Š Real-time server analytics
- âš™ï¸ Bot configuration interface
- ðŸ“ˆ Interactive charts and statistics
- ðŸŽ¨ Modern, responsive design
- ðŸŒ“ Light/dark mode support

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment:
```bash
cp .env.local.example .env.local
# Edit .env.local with your API URL
```

3. Run development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build for Production

```bash
npm run build
npm start
```

## Deploy on Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. Push code to GitHub
2. Import repository in Vercel
3. Set environment variables
4. Deploy!

## Tech Stack

- **Framework:** Next.js 14
- **Styling:** TailwindCSS
- **Charts:** Recharts
- **Icons:** Lucide React
- **Animations:** Framer Motion
