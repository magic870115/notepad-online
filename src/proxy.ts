import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

// 排除登录、注册页以及文档分享页面，以及 Clerk 内部路由，让这些路由公开访问
const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/share/(.*)',
  '/api/share/(.*)', // 分享文档数据 API 也设为公开
  '/__clerk/(.*)',    // Clerk 内部 API 路由设为公开
])

const middleware = clerkMiddleware(async (auth, req) => {
  console.log("[Proxy] Request intercepted by clerkMiddleware:", req.nextUrl.pathname)
  if (!isPublicRoute(req)) {
    console.log("[Proxy] Route is protected, checking auth for:", req.nextUrl.pathname)
    await auth.protect()
  }
})

export const proxy = middleware
export default middleware

export const config = {
  matcher: [
    // 保护所有路由，除了静态资源
    '/((?!_next|[^?]*\\.(?:html|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // API 路由同样运行鉴权中间件
    '/(api|trpc)(.*)',
    // Clerk 内部路由也需通过中间件但设为公开
    '/__clerk/(.*)',
  ],
}
