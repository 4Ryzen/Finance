const express = require('express');
const { exportCsv, exportPdf } = require('../controllers/exportController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/csv', exportCsv);
router.get('/pdf', exportPdf);

module.exports = router;
