# 001: App crashed to a blank page on navigation (found before first release)

**Problem:** changing route (for example to the sign-in page) left a blank screen. Type-check, build and API tests all passed.

**Logs:** browser console `pageerror: z is not a function` (minified React cleanup call).

**Root cause:** `useEffect(() => window.scrollTo(0, 0), [pathname])` returned scrollTo's result. Current Chromium returns a Promise from scroll calls, and React treats any returned value as the cleanup function.

**Fix:** give the effect a block body so it returns nothing.

**Prevention:** never use expression-bodied effects. Test UI flows in a real browser, not only the API. Adding browser tests to CI and an error boundary to the app are open follow-ups.
