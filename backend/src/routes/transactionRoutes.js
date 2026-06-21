const express = require('express');
const {
  list,
  create,
  update,
  remove,
  summary,
  history,
  monthlyReport,
} = require('../controllers/transactionController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', list);
router.get('/summary', summary);
router.get('/history', history);
router.get('/monthly-report', monthlyReport);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
