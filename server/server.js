import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import Stripe from 'stripe';

const app = express();
app.disable('x-powered-by');
app.use(helmet());
const port = Number(process.env.PORT || 4242);
const site = process.env.PUBLIC_SITE_URL;
const stripeKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeKey && !stripeKey.includes('substitua') ? new Stripe(stripeKey) : null;
const allowedPlans = { mensal: { name: 'Essencial · mensal', price: 14990 }, trimestral: { name: 'Evolução · trimestral', price: 39990 }, anual: { name: 'Constância · anual', price: 129990 } };
const allowedModalities = ['musculacao', 'artes-marciais', 'crossfit'];

// A assinatura do webhook só pode ser verificada com o corpo original.
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).send('Pagamento não configurado.');
  let event;
  try { event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET); }
  catch { return res.status(400).send('Assinatura inválida.'); }
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    if (session.payment_status === 'paid') {
      const enrollment = session.metadata || {};
      const destination = process.env.GYM_ENROLLMENT_API_URL;
      const token = process.env.GYM_ENROLLMENT_API_TOKEN;
      // Sem endpoint autenticado, não afirmar que a academia recebeu os dados.
      if (destination && token) {
        try {
          const response = await fetch(destination, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ name: enrollment.name, phone: enrollment.phone, email: enrollment.email, modality: enrollment.modality, plan: enrollment.plan, contactTime: enrollment.contactTime, paymentStatus: 'paid', providerSessionId: session.id }), signal: AbortSignal.timeout(8000) });
          if (!response.ok) console.error('CRM recusou o recebimento da matrícula:', response.status);
        } catch (error) { console.error('Falha no envio ao CRM:', error.message); }
      } else console.error('Pagamento confirmado; CRM não configurado. Solicitação não encaminhada à academia.');
    }
  }
  res.json({ received: true });
});

app.use(express.json({ limit: '10kb' }));
app.get('/api/enrollments/status', async (req, res) => {
  if (!stripe) return res.status(503).json({ message: 'Pagamento não configurado.' });
  const id = req.query.session_id;
  if (typeof id !== 'string' || !id.startsWith('cs_') || id.length > 200) return res.status(400).json({ message: 'Sessão inválida.' });
  try {
    const session = await stripe.checkout.sessions.retrieve(id);
    res.json({ paymentStatus: session.payment_status === 'paid' ? 'paid' : 'unpaid' });
  } catch { res.status(404).json({ message: 'Sessão não encontrada.' }); }
});
app.post('/api/enrollments/checkout', async (req, res) => {
  if (!stripe || !site) return res.status(503).json({ message: 'Pagamento ainda não configurado pela academia.' });
  const { name, phone, email, modality, plan, contactTime, consent } = req.body || {};
  if (typeof name !== 'string' || name.trim().length < 3 || name.length > 100 || typeof phone !== 'string' || phone.length < 10 || phone.length > 20 || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !allowedModalities.includes(modality) || !allowedPlans[plan] || typeof contactTime !== 'string' || contactTime.length > 50 || consent !== true) return res.status(400).json({ message: 'Confira os dados obrigatórios e o consentimento.' });
  try {
    const selected = allowedPlans[plan];
    const checkout = await stripe.checkout.sessions.create({ mode: 'payment', customer_email: email.trim(), line_items: [{ price_data: { currency: 'brl', unit_amount: selected.price, product_data: { name: `Matrícula ${modality} — ${selected.name}` } }, quantity: 1 }], success_url: `${site}/cadastro.html?checkout=success&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${site}/cadastro.html?checkout=cancelled`, metadata: { name: name.trim(), phone: phone.trim(), email: email.trim(), modality, plan, contactTime } });
    res.json({ checkoutUrl: checkout.url });
  } catch (error) { console.error('Falha ao criar checkout:', error.message); res.status(502).json({ message: 'Não foi possível iniciar o checkout seguro.' }); }
});
app.listen(port, () => console.log(`Backend da academia disponível na porta ${port}`));
