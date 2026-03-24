import { Request, Response, NextFunction } from 'express';
import { prisma } from '$prisma/client';
import { NotificationQueries } from '$queries/notification.queries';

// DEPRECATED - use services in controllers instead of
// direct/inline code executions of e.g. prisma calls
export class NotificationsController {
  private notificationQueries: NotificationQueries;

  constructor() {
    this.notificationQueries = new NotificationQueries();
  }

  /**
   * POST /api/notifications
   */
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // NOTIFICATION_REVIEW - medium - validate the request body before writing to the database.
      // NOTIFICATION_REVIEW - high - controller writes to Prisma directly; move this through NotificationService.
      const notification = await prisma.notification.create({
        data: {
          // NOTIFICATION_REVIEW - low - avoid req.user! here, and below; use AuthenticatedRequest type.
          userId: req.user!.id,
          message: req.body.message,
          type: req.body.type,
        },
      });

      // NOTIFICATION_REVIEW - low - return 201 Created; consider returning only the new ID.
      res.json(notification);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/notifications
   * Get all notifications for authenticated user
   */
  async getForUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // NOTIFICATION_REVIEW - medium - reads go through queries while writes bypass the service; no single source of truth.
      const notifications = await this.notificationQueries.getNotificationsForUser(req.user!.id);
      res.json(notifications);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/notifications/unread-count
   * Get unread notification count for authenticated user
   */
  async getUnreadCount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // NOTIFICATION_REVIEW - medium - controller queries Prisma directly; move notification reads into the service layer.
      const count = await prisma.notification.count({
        where: {
          userId: req.user!.id,
          readAt: null,
        },
      });
      res.json({ count });
    } catch (error) {
      next(error);
    }
  }
}
