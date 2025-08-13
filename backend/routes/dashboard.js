const express = require('express');
const router = express.Router();
const {
  getProductionMetrics,
  getCustomerDetails,
  getWeeklySchedule,
  getFilterOptions
} = require('../controllers/dashboardController');

// Dashboard data routes
router.get('/production-metrics', getProductionMetrics);
router.get('/customer-details', getCustomerDetails);
router.get('/weekly-schedule', getWeeklySchedule);
router.get('/filter-options', getFilterOptions);

// Health check route
router.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Dashboard API is running',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
