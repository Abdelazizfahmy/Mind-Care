/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        port: '',
        pathname: '/vi/**'
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
        port: '',
        pathname: '/a/**' // Google user content often follows this pattern
      },
      {
        protocol: 'https',
        hostname: 'imgs.search.brave.com',
        port: '',
        pathname: '/**' // Brave search cached images
      },
      {
        protocol: 'https',
        hostname: 'www.google.com',
        port: '',
        pathname: '/s2/favicons/**' // Google Favicon API
      }
    ]
  },
  // Suppress React 19 script tag warning from next-themes
  logging: {
    fetches: {
      fullUrl: false
    }
  },
  reactStrictMode: true,
  async rewrites() {
    const supabaseUrl = process.env.SUPABASE_INTERNAL_URL || 'http://supabase-kong:8000'
    return [
      {
        source: '/supabase-api/:path*',
        destination: `${supabaseUrl}/:path*`
      },
      {
        source: '/auth/v1/:path*',
        destination: `${supabaseUrl}/auth/v1/:path*`
      }
    ]
  }
}

export default nextConfig
