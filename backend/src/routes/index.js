const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/profile', require('./profile.routes'));
router.use('/notifications', require('./notification.routes'));
router.use('/categories', require('./category.routes'));
router.use('/products', require('./product.routes'));
router.use('/farmers', require('./publicFarmer.routes'));
router.use('/farmer', require('./farmer.routes'));
router.use('/admin', require('./admin.routes'));
router.use('/buyer', require('./buyer.routes'));
router.use('/cart', require('./cart.routes'));
router.use('/addresses', require('./address.routes'));
router.use('/checkout', require('./checkout.routes'));
router.use('/orders', require('./order.routes'));
router.use('/payments', require('./payment.routes'));
router.use('/reviews', require('./review.routes'));

module.exports = router;
