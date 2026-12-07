import type { NextConfig } from 'next'

// The browser calls the API at /api on this origin, see app/api/[...path]/route.ts.
const config: NextConfig = { reactStrictMode: true, poweredByHeader: false }
export default config
