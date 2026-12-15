const router = require('express').Router();
const controller = require('../controllers/publicFarmer.controller');
const validate = require('../middlewares/validate');
const { idParam } = require('../validators/common.validator');

router.get('/:id', idParam, validate, controller.detail);

module.exports = router;
