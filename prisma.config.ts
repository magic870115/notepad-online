import "dotenv/config"
import { defineConfig } from "prisma/config"

function getDatabaseUrl() {
  const urlStr = process.env.DATABASE_URL
  if (!urlStr) return undefined

  try {
    const url = new URL(urlStr)
    if (
      url.hostname.includes("tidbcloud.com") ||
      url.hostname.includes("planetscale.com") ||
      process.env.DB_SSL === "true"
    ) {
      if (
        !url.searchParams.has("sslaccept") &&
        !url.searchParams.has("sslmode") &&
        !url.searchParams.has("ssl")
      ) {
        url.searchParams.set("sslaccept", "strict")
      }
    }
    return url.toString()
  } catch (error) {
    return urlStr
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: getDatabaseUrl(),
  },
})
