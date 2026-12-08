(() => {
  if (window.__madMunchAIInstalled) return;
  window.__madMunchAIInstalled = true;

  const apiBase = (document.documentElement.dataset.aiApi || 'http://localhost:3001').replace(/\/$/, '');
  const panel = document.createElement('section');
  panel.className = 'mm-ai-panel';
  panel.setAttribute('aria-label', 'Mad Munch AI assistant');
  panel.innerHTML = `
    <div class="mm-ai-head">
      <div class="mm-ai-mark" aria-hidden="true">🍔</div>
      <div class="mm-ai-head-copy"><strong>Mad Munch AI</strong><small>Restaurant assistant</small></div>
      <button class="mm-ai-close" type="button" aria-label="Close chat">×</button>
    </div>
    <div class="mm-ai-messages" role="log" aria-live="polite">
      <div class="mm-ai-msg bot">Hi! I'm Mad Munch AI. Ask me about using the website, orders, billing, menu management, or general restaurant tasks.</div>
    </div>
    <div class="mm-ai-status">Uses local Ollama and read-only live Supabase data when signed in.</div>
    <div class="mm-ai-compose">
      <div class="mm-ai-inputrow">
        <textarea class="mm-ai-input" rows="2" placeholder="Ask Mad Munch AI…" aria-label="Message"></textarea>
        <button class="mm-ai-tool mm-ai-send" type="button">Send</button>
      </div>
      <div class="mm-ai-toolrow">
        <button class="mm-ai-tool mm-ai-voice" type="button" title="Use voice input">🎙 Voice</button>
        <button class="mm-ai-tool mm-ai-speak" type="button" title="Toggle spoken replies">🔊 Read replies</button>
        <button class="mm-ai-tool mm-ai-imagebtn" type="button" title="Attach an image">🖼 Image</button>
        <input class="mm-ai-file" type="file" accept="image/*" aria-label="Attach an image">
      </div>
    </div>`;
  const launcher = document.createElement('button');
  launcher.className = 'mm-ai-launcher';
  launcher.type = 'button';
  launcher.title = 'Chat with Mad Munch AI';
  launcher.setAttribute('aria-label', 'Open Mad Munch AI chat');
  launcher.textContent = '✦';
  document.body.append(launcher, panel);

  const messages = panel.querySelector('.mm-ai-messages');
  const input = panel.querySelector('.mm-ai-input');
  const status = panel.querySelector('.mm-ai-status');
  const sendBtn = panel.querySelector('.mm-ai-send');
  const fileInput = panel.querySelector('.mm-ai-file');
  let imageData = null;
  let speakReplies = false;
  const history = [];

  // Read-only live context uses the existing signed-in Supabase client. Supabase
  // Row Level Security remains responsible for deciding which rows are visible.
  async function loadLiveContext() {
    const db = window.db;
    if (!db || !db.auth) return { available: false, reason: 'Supabase client is not initialized on this page.' };

    const { data: userResult, error: userError } = await db.auth.getUser();
    const user = userResult && userResult.user;
    if (userError || !user) return { available: false, reason: 'No signed-in Supabase user was found. Ask the user to sign in before looking up private account data.' };

    const { data: profile, error: profileError } = await db
      .from('profiles').select('role, full_name').eq('id', user.id).maybeSingle();
    if (profileError || !profile || !['admin', 'guest'].includes(profile.role)) {
      return { available: false, reason: 'Could not verify the signed-in user role from the profiles table.' };
    }

    const role = profile.role;
    const result = { available: true, source: 'Supabase live read-only queries', portal: role, displayName: profile.full_name || null, fetchedAt: new Date().toISOString(), menu: [], orders: [], payments: [], inventory: [], feedbackCount: null, warnings: [] };

    const menuQuery = await db.from('menu_items')
      .select('id, name, description, category, price, is_available')
      .eq('is_available', true).order('name', { ascending: true }).limit(100);
    if (menuQuery.error) result.warnings.push('Menu data unavailable: ' + menuQuery.error.message);
    else result.menu = (menuQuery.data || []).map(x => ({ name: x.name, category: x.category, price: Number(x.price) || 0, description: x.description || '', available: x.is_available !== false }));

    if (role === 'admin') {
      const [ordersQ, paymentsQ, inventoryQ, feedbackQ] = await Promise.all([
        db.from('orders').select('id, order_number, order_type, status, subtotal, tax_amount, total, created_at').order('created_at', { ascending: false }).limit(100),
        db.from('payments').select('order_id, amount, status, payment_method, created_at').order('created_at', { ascending: false }).limit(250),
        db.from('inventory').select('item_name, quantity, unit').order('item_name', { ascending: true }).limit(100),
        db.from('feedback').select('id', { count: 'exact', head: true })
      ]);
      if (ordersQ.error) result.warnings.push('Order data unavailable: ' + ordersQ.error.message);
      else result.orders = (ordersQ.data || []).map(o => ({ id: o.id, number: o.order_number, type: o.order_type, status: o.status, subtotal: Number(o.subtotal) || 0, tax: Number(o.tax_amount) || 0, total: Number(o.total) || 0, createdAt: o.created_at }));
      if (paymentsQ.error) result.warnings.push('Payment data unavailable: ' + paymentsQ.error.message);
      else result.payments = (paymentsQ.data || []).map(p => ({ orderId: p.order_id, amount: Number(p.amount) || 0, status: p.status, method: p.payment_method, createdAt: p.created_at }));
      if (inventoryQ.error) result.warnings.push('Inventory data unavailable: ' + inventoryQ.error.message);
      else result.inventory = (inventoryQ.data || []).map(i => ({ item: i.item_name, quantity: Number(i.quantity) || 0, unit: i.unit || '' }));
      if (feedbackQ.error) result.warnings.push('Feedback count unavailable: ' + feedbackQ.error.message);
      else result.feedbackCount = feedbackQ.count ?? null;
      result.summary = { ordersLoaded: result.orders.length, menuItemsAvailable: result.menu.length, inventoryItemsLoaded: result.inventory.length, paymentsLoaded: result.payments.length, feedbackCount: result.feedbackCount, orderTotals: result.orders.reduce((acc, o) => { acc.count++; acc.total += o.total; if (String(o.status || '').toLowerCase() === 'pending') acc.pending++; return acc; }, { count: 0, total: 0, pending: 0 }) };
    } else {
      // Guest data is explicitly scoped to the authenticated user's own orders.
      const ordersQ = await db.from('orders')
        .select('id, order_number, order_type, status, subtotal, tax_amount, total, created_at')
        .eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
      if (ordersQ.error) result.warnings.push('Your order data is unavailable: ' + ordersQ.error.message);
      else result.orders = (ordersQ.data || []).map(o => ({ id: o.id, number: o.order_number, type: o.order_type, status: o.status, subtotal: Number(o.subtotal) || 0, tax: Number(o.tax_amount) || 0, total: Number(o.total) || 0, createdAt: o.created_at }));
      const orderIds = result.orders.map(o => o.id).filter(Boolean);
      if (orderIds.length) {
        const paymentsQ = await db.from('payments').select('order_id, amount, status, payment_method, created_at').in('order_id', orderIds).limit(150);
        if (paymentsQ.error) result.warnings.push('Your payment data is unavailable: ' + paymentsQ.error.message);
        else result.payments = (paymentsQ.data || []).map(p => ({ orderId: p.order_id, amount: Number(p.amount) || 0, status: p.status, method: p.payment_method, createdAt: p.created_at }));
      }
      const paidByOrder = {};
      result.payments.filter(p => String(p.status || '').toLowerCase() === 'paid').forEach(p => { paidByOrder[p.orderId] = (paidByOrder[p.orderId] || 0) + p.amount; });
      result.orders = result.orders.map(o => ({ ...o, paid: paidByOrder[o.id] || 0, balance: Math.max(0, o.total - (paidByOrder[o.id] || 0)) }));
      result.summary = { yourOrders: result.orders.length, menuItemsAvailable: result.menu.length, outstandingBalance: result.orders.reduce((sum, o) => sum + o.balance, 0) };
      // Do not send internal UUIDs to the model for guest context.
      result.orders = result.orders.map(({ id, ...o }) => o);
      result.payments = [];
    }
    return result;
  }

  function addMessage(text, role) {
    const el = document.createElement('div');
    el.className = `mm-ai-msg ${role}`;
    el.textContent = text;
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }
  function setStatus(text) { status.textContent = text; }
  launcher.addEventListener('click', () => {
    panel.classList.toggle('mm-open');
    if (panel.classList.contains('mm-open')) input.focus();
  });
  panel.querySelector('.mm-ai-close').addEventListener('click', () => panel.classList.remove('mm-open'));
  panel.querySelector('.mm-ai-imagebtn').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setStatus('Please choose an image file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setStatus('Image must be 5 MB or smaller.'); fileInput.value=''; return; }
    const reader = new FileReader();
    reader.onload = () => {
      imageData = String(reader.result).split(',')[1] || null;
      setStatus(imageData ? `Image attached: ${file.name}` : 'Could not read image.');
    };
    reader.readAsDataURL(file);
  });
  panel.querySelector('.mm-ai-speak').addEventListener('click', () => {
    speakReplies = !speakReplies;
    panel.querySelector('.mm-ai-speak').textContent = speakReplies ? '🔊 Read replies: On' : '🔊 Read replies';
    setStatus(speakReplies ? 'Spoken replies enabled.' : 'Spoken replies disabled.');
  });
  panel.querySelector('.mm-ai-voice').addEventListener('click', () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setStatus('Voice input is not supported by this browser. Try Chrome.'); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-PH';
    recognition.interimResults = false;
    recognition.onstart = () => setStatus('Listening… speak now.');
    recognition.onerror = (event) => setStatus(`Voice input error: ${event.error}`);
    recognition.onresult = (event) => { input.value = event.results[0][0].transcript; input.focus(); setStatus('Voice captured. Press Send to submit.'); };
    recognition.onend = () => { if (status.textContent === 'Listening… speak now.') setStatus('Voice input ended.'); };
    recognition.start();
  });

  async function send() {
    const message = input.value.trim();
    if (!message && !imageData) return;
    const sentText = message || 'Please describe or analyze this image.';
    addMessage((imageData ? '🖼 Image attached\n' : '') + sentText, 'user');
    input.value = '';
    sendBtn.disabled = true;
    setStatus('Thinking… make sure Ollama and the Mad Munch AI server are running.');
    const thinking = addMessage('Thinking…', 'bot');
    try {
      const pageContext = {
        title: document.title,
        path: location.pathname,
        portal: document.body.dataset.protected || (location.pathname.includes('/guest/') ? 'guest' : 'unknown')
      };
      const liveData = await loadLiveContext();
      const payload = { message: sentText, history: history.slice(-8), context: pageContext, liveData };
      if (imageData) payload.images = [imageData];
      const response = await fetch(`${apiBase}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `AI server returned HTTP ${response.status}`);
      const reply = data.reply || 'I could not create a reply.';
      thinking.textContent = reply;
      history.push({ role: 'user', content: sentText }, { role: 'assistant', content: reply });
      if (speakReplies && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(reply));
      }
      setStatus(liveData.available ? (liveData.warnings && liveData.warnings.length ? 'Connected to Supabase (some data unavailable)' : 'Connected to live Supabase data') : 'AI connected; live data unavailable');
    } catch (error) {
      thinking.textContent = `I couldn't connect to the AI service. ${error.message}\n\nCheck that Ollama is running and the Mad Munch AI server is started.`;
      setStatus('AI service unavailable');
    } finally {
      imageData = null;
      fileInput.value = '';
      sendBtn.disabled = false;
      messages.scrollTop = messages.scrollHeight;
    }
  }
  sendBtn.addEventListener('click', send);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); send(); }
  });
})();