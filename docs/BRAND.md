# Polyvo brand

Full guide with logo directions: https://claude.ai/artifact/FkXbLpR5AJb73BbUGkUTXN

## Logo
Direction A, "speech-bubble P": the P of Polyvo drawn as a speech bubble with three voice bars cut out. Wordmark is lowercase "polyvo" in Space Grotesk Bold, outlined as paths.

Files in `assets/brand/`:
- `polyvo-logo.svg`: blue symbol + navy wordmark, for light backgrounds (default)
- `polyvo-logo-white.svg`: on blue or navy backgrounds
- `polyvo-logo-navy.svg`, `polyvo-symbol*.svg`, `polyvo-wordmark.svg`
- `polyvo-app-icon.svg`: app icon source (square, iOS rounds corners)

In the app use `<PolyvoMark />` (`components/PolyvoMark.tsx`).

Rules: clear space at least 1/4 of the symbol height; symbol min 24 px, full logo min 96 px wide; no rotation, shadows, gradients or recolouring; never orange.

## App icon
Blue gradient #2F78F0 → #1550B8, white symbol, blue bars. `assets/images/` holds the Expo files (`icon.png`, Android adaptive foreground/background/monochrome, `splash-icon.png`, `favicon.png`). Sizes for native stores (iOS 20–1024, Android mipmaps, Play Store 512) are in the brand zip.

## Colours
Tokens live in `theme/index.ts`. Blue #1D64D8 is the brand face; navy #0B3A82 is the one primary button per screen; background #F3F7FD with white cards. Orange is only for the streak badge (#B5470B on #FFF1E6). Rough balance: 70% light ground, 20% blues, 8% navy, under 2% orange.

## Type
Space Grotesk 700 for headings and level labels (A1, B2); Inter 400/500/600 for text.

## Voice
Warm, short, encouraging. Never shames a mistake ("try it this way"). Address the learner as "sen". At most one emoji.
