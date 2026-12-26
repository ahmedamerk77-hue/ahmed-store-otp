const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

const otpStore = new Map();

const INSTANCE_ID = process.env.INSTANCE_ID || 'instanceXXXXX';
const TOKEN = process.env.TOKEN || 'YOUR_API_TOKEN';

app.post('/api/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: 'رقم الهاتف مطلوب' });

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  otpStore.set(phone, { code, expires: Date.now() + 5 * 60 * 1000 });

  const message = `كود التفعيل الخاص بك في *AHMED STORE* هو:\n*${code}*\nلا تشارك هذا الكود مع أي شخص.`;

  try {
    await axios.post(`https://api.ultramsg.com/${INSTANCE_ID}/messages/chat`, {
      token: TOKEN,
      to: `+${phone.replace(/\D/g, '')}`,
      body: message
    });
    res.json({ success: true, message: 'تم إرسال الكود على واتساب' });
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({ error: 'فشل إرسال الرسالة عبر واتساب' });
  }
});

app.post('/api/verify-otp', (req, res) => {
  const { phone, code } = req.body;
  const record = otpStore.get(phone);

  if (!record) return res.status(400).json({ valid: false, error: 'لم يتم طلب كود لهذا الرقم' });
  if (Date.now() > record.expires) {
    otpStore.delete(phone);
    return res.status(400).json({ valid: false, error: 'انتهت صلاحية الكود' });
  }
  if (record.code !== code) return res.status(400).json({ valid: false, error: 'الكود غير صحيح' });

  otpStore.delete(phone);
  res.json({ valid: true, message: 'تم توثيق الرقم بنجاح' });
});

app.get('/', (req, res) => {
  res.send('AHMED STORE OTP Server is running!');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`AHMED STORE OTP Server running on port ${PORT}`));
