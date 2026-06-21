const express = require('express');
const {
  list,
  create,
  update,
  toggleActive,
  remove,
  runDue,
} = require('../controllers/recurringController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', list);
router.post('/', create);
router.post('/run-due', runDue);
router.put('/:id', update);
router.patch('/:id/toggle', toggleActive);
router.delete('/:id', remove);

module.exports = router;
