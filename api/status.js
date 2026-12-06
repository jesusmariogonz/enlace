module.exports = (req, res) => {
  res.setHeader('cache-control', 'no-store');
  res.status(200).json({ storage: !!process.env.BLOB_READ_WRITE_TOKEN, whatsapp: !!(process.env.WA_TOKEN && process.env.WA_PHONE_ID && process.env.BLOB_READ_WRITE_TOKEN), number: process.env.WA_DISPLAY_NUMBER || null });
};
