import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function getPrismaClient(): PrismaClient {
  // Fallback to placeholder in build/CI phase to prevent build crash when env is not set
  const databaseUrl = process.env.DATABASE_URL || 'mysql://builder:builder@localhost:3306/placeholder'

  try {
    const parsedUrl = new URL(databaseUrl)
    const host = parsedUrl.hostname
    const port = parsedUrl.port ? parseInt(parsedUrl.port) : 3306
    const user = parsedUrl.username
    const password = decodeURIComponent(parsedUrl.password)
    const database = parsedUrl.pathname.substring(1)

    const sslaccept = parsedUrl.searchParams.get('sslaccept')
    const sslmode = parsedUrl.searchParams.get('sslmode')
    const useSsl = host.includes('tidbcloud.com') ||
                    sslaccept !== null ||
                    sslmode !== null ||
                    parsedUrl.searchParams.get('ssl') === 'true'

    const sslConfig = useSsl
      ? {
          rejectUnauthorized: sslaccept !== 'accept_invalid_certs',
        }
      : undefined

    const adapter = new PrismaMariaDb({
      host,
      port,
      user,
      password,
      database,
      connectionLimit: 10,
      charset: 'utf8mb4',
      ...(sslConfig ? { ssl: sslConfig } : {}),
    })

    return new PrismaClient({
      adapter,
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    })
  } catch (error) {
    console.error('Failed to parse DATABASE_URL or initialize Prisma Client', error)
    throw error
  }
}

export const db = globalForPrisma.prisma ?? getPrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
