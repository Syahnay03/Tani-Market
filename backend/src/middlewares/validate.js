const { validationResult } = require('express-validator');
const { removeFiles } = require('../utils/files');

module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  removeFiles(req.files); // buang file yang sudah terunggah jika data tidak valid

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  return res.status(422).json({
    success: false,
    message: errors[0].message,
    errors,
  });
};
