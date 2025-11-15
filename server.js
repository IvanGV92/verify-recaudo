const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 8083;

// Utility function to validate recaudo data
function validateRecaudo(data) {
  const errors = [];

  if (!data.customer || !data.customer.name) {
    errors.push('Missing customer name');
  }

  if (isNaN(data.invoice.amount)) {
    errors.push('Invalid invoice amount');
  }

  const validStatuses = ['PAID', 'PENDING', 'FAILED'];
  if (!validStatuses.includes(data.payment.status)) {
    errors.push(`Invalid payment status: ${data.payment.status}`);
  }

  return errors;
}

// GET endpoint to verify any service
app.get('/verify-recaudo', async (req, res) => {
  const targetUrl = req.query.url; // Service URL to verify
  const count = req.query.count || 1;
  const errorRate = req.query.errorRate;

  if (!targetUrl) {
    return res.status(400).json({ message: 'Missing required parameter: url' });
  }

  try {
    // Call the target service
    const response = await axios.get(`${targetUrl}?count=${count}&errorRate=${errorRate}`);
    const data = response.data;

    // Validate each record
    const results = Array.isArray(data)
      ? data.map(item => ({ transactionId: item.transactionId, errors: validateRecaudo(item) }))
      : [{ transactionId: data.transactionId, errors: validateRecaudo(data) }];

    res.json({
      verifiedAt: new Date().toISOString(),
      targetUrl,
      totalRecords: results.length,
      results
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify target service', error: error.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Verification service running on http://localhost:${PORT}`);
});
