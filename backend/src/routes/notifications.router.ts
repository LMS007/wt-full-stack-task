import { Router } from 'express';
import { NotificationsController } from '$controllers/notifications';

const router: Router = Router();
const controller = new NotificationsController();

// NOTIFICATION_REVIEW - urgent - bind controller methods so Express preserves `this`; otherwise the handlers fail at runtime.
router.get('/', controller.getForUser);
router.get('/unread-count', controller.getUnreadCount);
router.post('/', controller.create);

export default router;
