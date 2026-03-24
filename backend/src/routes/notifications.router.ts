import { Router, RequestHandler } from 'express';
import { NotificationsController } from '$controllers/notifications';

const router: Router = Router();
const controller = new NotificationsController();

router.get('/', controller.getForUser.bind(controller) as RequestHandler);
router.get('/unread-count', controller.getUnreadCount.bind(controller) as RequestHandler);
router.post('/', controller.create.bind(controller) as RequestHandler);
router.patch('/read', controller.markAsRead.bind(controller) as RequestHandler);

export default router;
