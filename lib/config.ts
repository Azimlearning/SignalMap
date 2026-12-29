// Centralised env var access. Never use process.env directly in feature code.

export const config = {
  openrouterApiKey: process.env.OPENROUTER_API_KEY ?? '',
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'https://signal-map-silk.vercel.app',
} as const
