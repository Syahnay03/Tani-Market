const { body } = require('express-validator');

exports.settingsRules = [
  body().custom((v) => v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0)
    .withMessage('Kirim minimal satu pengaturan'),
];
