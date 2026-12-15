const router = require('express').Router();
const controller = require('../controllers/payment.controller');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { idParam } = require('../validators/common.validator');
const { orderIdParam, createPaymentRules } = require('../validators/payment.validator');
const { uploadProof, verifyProofFile } = require('../utils/uploadProof');

// Notifikasi dari payment gateway (publik, divalidasi lewat signature)
router.post('/webhook', controller.webhook);

router.use(authenticate);

// Bukti pembayaran: pemilik pesanan atau admin
router.get('/:id/proof', idParam, validate, controller.proof);

router.use(authorize('BUYER'));
router.get('/methods', controller.methods);
router.get('/order/:orderId', orderIdParam, validate, controller.forOrder);
router.post('/', createPaymentRules, validate, controller.create);
router.post('/:id/proof', idParam, validate, uploadProof, verifyProofFile, controller.uploadProof);
router.get('/:id', idParam, validate, controller.get);

module.exports = router;
