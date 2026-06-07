import { currentUser } from "@clerk/nextjs/server"
import { db } from "./db"

/**
 * 检查并同步 Clerk 用户至本地 MySQL 数据库中
 * 该方法采用按需同步 (On-demand Sync) 机制，无需配置公网 Webhook 即可在本地开发及生产环境完美运行。
 */
export async function checkAndSyncUser() {
  const clerkUser = await currentUser()
  if (!clerkUser) {
    return null
  }

  // 获取主邮箱地址
  const email = clerkUser.emailAddresses[0]?.emailAddress
  if (!email) {
    throw new Error("Clerk user has no email address")
  }

  // 查询本地数据库
  let dbUser = await db.user.findUnique({
    where: { id: clerkUser.id }
  })

  const name = clerkUser.firstName 
    ? `${clerkUser.firstName} ${clerkUser.lastName || ""}`.trim() 
    : clerkUser.username || "User"

  if (!dbUser) {
    // 首次登录，在 MySQL 中创建镜像用户记录
    dbUser = await db.user.create({
      data: {
        id: clerkUser.id,
        email,
        name,
        image: clerkUser.imageUrl,
      }
    })
  } else {
    // 如果用户基本资料发生改变，进行增量更新
    if (dbUser.email !== email || dbUser.name !== name || dbUser.image !== clerkUser.imageUrl) {
      dbUser = await db.user.update({
        where: { id: clerkUser.id },
        data: {
          email,
          name,
          image: clerkUser.imageUrl,
        }
      })
    }
  }

  return dbUser
}
