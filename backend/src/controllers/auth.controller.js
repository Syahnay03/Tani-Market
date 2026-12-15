const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const authService = require('../services/auth.service');

exports.register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  success(res, result, 'Registrasi berhasil', 201);
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  success(res, result, 'Login berhasil');
});

// JWT bersifat stateless: logout sebenarnya dilakukan klien dengan menghapus token.
exports.logout = asyncHandler(async (req, res) => {
  success(res, null, 'Logout berhasil. Hapus token di sisi klien.');
});

exports.me = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id);
  success(res, { user }, 'Data pengguna');
});
