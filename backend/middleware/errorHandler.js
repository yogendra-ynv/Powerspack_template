const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // SQL Server specific errors
  if (err.code === 'ELOGIN') {
    return res.status(500).json({
      error: 'Database authentication failed',
      message: 'Please check database credentials'
    });
  }

  if (err.code === 'ETIMEOUT') {
    return res.status(500).json({
      error: 'Database timeout',
      message: 'Database query took too long to execute'
    });
  }

  if (err.code === 'ECONNRESET') {
    return res.status(500).json({
      error: 'Database connection reset',
      message: 'Connection to database was lost'
    });
  }

  // Default error response
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;