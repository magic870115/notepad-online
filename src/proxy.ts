import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

// 排除登录、注册页以及文档分享页面，让这些路由公开访问
const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/share/(.*)',
  '/api/share/(.*)', // 分享文档数据 API 也设为公开
])

export const proxy = clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    // 保护所有路由，除了静态资源
    '/((?!_next|[^?]*\\.(?:html|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // API 路由同样运行鉴权中间件
    '/(api|trpc)(.*)',
  ],
}
