import { Response, NextFunction } from 'express';
import { prisma } from '$prisma/client';
import { NotificationQueries } from '$queries/notification.queries';
import { ValidationError } from '$root/src/utils/errors';
import type { AuthenticatedRequest } from '$express';
import { NotificationService } from '$services/notification.service';

// DEPRECATED - use services in controllers instead of
// direct/inline code executions of e.g. prisma calls
export type NotificationsControllerParams = {
  notificationsService?: NotificationService;
  notificationQueries?: NotificationQueries;
};

export class NotificationsController {
  private readonly notificationQueries: NotificationQueries;
  private readonly notificationsService: NotificationService;

  constructor(params: NotificationsControllerParams = {}) {
    this.notificationQueries = params.notificationQueries ?? new NotificationQueries();
    this.notificationsService = params.notificationsService ?? new NotificationService();
  }

  /**
   * POST /api/notifications
   */
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const notification = await prisma.notification.create({
        data: {
          userId: req.user.id,
          message: req.body.message,
          type: req.body.type,
        },
      });

      res.json(notification);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/notifications
   * Get all notifications for authenticated user
   */
  async getForUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const notifications = await this.notificationQueries.getNotificationsForUser(req.user.id);
      res.json(notifications);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/notifications/unread-count
   * Get unread notification count for authenticated user
   */
  async getUnreadCount(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const count = await prisma.notification.count({
        where: {
          userId: req.user.id,
          readAt: null,
        },
      });
      res.json({ count });
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/notifications/read
   * Mark notifications as read
   */
  async markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      // ensure ids is an array of strings
      if (!Array.isArray(req.body.ids)) {
        throw new ValidationError('ids must be an array');
      }
      // only use the ids that are strings
      const filteredIds = (req.body.ids as unknown[]).filter((id): id is string => typeof id === 'string');

      const count = await this.notificationsService.markAsRead(filteredIds, req.user.id);
      res.json({ count });
    } catch (error) {
      next(error);
    }
  }
}
