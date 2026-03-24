import { prisma } from '$prisma/client';

// DEPRECATED 
export class NotificationQueries {
  async getNotificationsForUser(userId: string) {
    // OLD PATTERN - No DTO mapping
    // NOTIFICATION_REVIEW - low - add pagination or limits; this can return too many rows.
    return prisma.notification.findMany({
      where: { userId },
    });
  }
  // NOTIFICATION_REVIEW - low - dead code; remove if unused.
  async getNotificationsWithDetailsForUser(userId: string) {
    const notifications = await prisma.notification.findMany({
      where: { userId },
    });
    // NOTIFICATION_REVIEW - low - N+1 query; or remove if unused
    for (const notification of notifications) {
      const user = await prisma.user.findUnique({
        where: { id: notification.userId },
      });
      (notification as any).user = user;
    }

    return notifications;
  }

  // NOTIFICATION_REVIEW - low - dead code; remove if unused.
  async getUnreadCountForUsers(userIds: string) {
    // TODO: Return count of unread notifications for the given userIds as a map
  }
}
