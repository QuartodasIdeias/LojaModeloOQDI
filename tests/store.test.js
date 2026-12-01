import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/index.js';
import { getDb } from '../server/db.js';

test('Fluxo Completo Gastrô: Catálogo de Comida, Banners Pré-determinados, Rastreamento ao Vivo, KDS, Meta Social e Transição de Chat Humano', async () => {
  const tmpDb = path.join(os.tmpdir(), `lojamodelo-gastro-test-${Date.now()}.sqlite`);
  const db = getDb(tmpDb);

  const app = createApp(tmpDb);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Bootstrap Público: Categorias, Pratos Gastronômicos e Banners nos 4 Slots Fixos
    const bootRes = await fetch(`${baseUrl}/api/public/bootstrap`);
    assert.equal(bootRes.status, 200);
    const bootData = await bootRes.json();

    assert.ok(bootData.categories.length > 0, 'Deve conter categorias gastronômicas');
    assert.ok(bootData.featured.length > 0, 'Deve conter pratos em destaque');
    assert.ok(bootData.banners.length > 0, 'Deve conter banners pré-determinados');

    const sampleDish = bootData.featured[0];
    assert.ok(sampleDish.prep_time_minutes > 0, 'Prato deve ter tempo de preparo');
    assert.ok(sampleDish.portion_size, 'Prato deve ter rendimento / porção');

    // 2. Criação de Pedido Gastronômico com Rastreamento
    const orderRes = await fetch(`${baseUrl}/api/orders/demo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [{ productId: sampleDish.id, quantity: 2, selectedOptions: 'Ao ponto' }],
        couponCode: 'MODELO10',
        shippingCep: '53401000',
        shippingMethodId: 'delivery_express',
        paymentMethod: 'pix_demo',
        customerName: 'Cliente Teste Gastrô',
        customerEmail: 'cliente@teste.com',
        notes: 'Sem cebola, por favor'
      })
    });
    assert.equal(orderRes.status, 201);
    const { order } = await orderRes.json();
    assert.ok(order.order_code.startsWith('LMG-'), 'Código do pedido deve ser no formato LMG-');
    assert.equal(order.order_status, 'recebido', 'Status inicial deve ser recebido');
    assert.equal(order.notes, 'Sem cebola, por favor');

    // 3. Rastreamento do Pedido pelo Cliente (Live Tracker)
    const trackRes = await fetch(`${baseUrl}/api/orders/track/${order.order_code}`);
    assert.equal(trackRes.status, 200);
    const trackData = await trackRes.json();
    assert.equal(trackData.order.order_code, order.order_code);
    assert.equal(trackData.stages.length, 6, 'Deve conter 6 etapas gastronômicas');
    assert.equal(trackData.currentStageIndex, 0, 'Etapa inicial deve ser 0 (Recebido)');
    assert.ok(trackData.remainingMinutes > 0, 'Tempo restante deve ser calculado');
    assert.equal(trackData.history.length, 1, 'Histórico deve registrar o recebimento');

    // 4. Autenticação do Administrador / Chef
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'Contateste@gmail.com',
        password: process.env.ADMIN_INITIAL_PASSWORD || 'oquartodasideias'
      })
    });
    assert.equal(loginRes.status, 200);
    const loginCookie = loginRes.headers.get('set-cookie');
    assert.ok(loginCookie, 'Deve gerar cookie de sessão');

    // 5. KDS da Cozinha: Avançar Etapa com 1 Clique (Recebido -> Confirmado)
    const advanceRes = await fetch(`${baseUrl}/api/admin/orders/${order.id}/advance-stage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        cookie: loginCookie
      },
      body: JSON.stringify({ notes: 'Chef confirmou os itens do pedido' })
    });
    assert.equal(advanceRes.status, 200);
    const advanceData = await advanceRes.json();
    assert.equal(advanceData.order.order_status, 'confirmado');
    assert.equal(advanceData.nextStage.key, 'confirmado');

    // Verifica que o rastreio do cliente agora reflete a mudança ao vivo
    const trackAfter = await (await fetch(`${baseUrl}/api/orders/track/${order.order_code}`)).json();
    assert.equal(trackAfter.currentStageIndex, 1, 'Índice agora deve ser 1 (Confirmado)');

    // 6. Chat Unificado: Envio pelo Cliente e "Assumir Atendimento" pelo Colaborador
    // Inicia sessão de chat do visitante
    const chatSessRes = await fetch(`${baseUrl}/api/chat/session`);
    const chatCookie = chatSessRes.headers.get('set-cookie');
    const { contact } = await chatSessRes.json();

    // Cliente envia mensagem
    const chatSendRes = await fetch(`${baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: chatCookie },
      body: JSON.stringify({ message: 'Olá, gostaria de saber se meu pedido já está pronto!' })
    });
    assert.equal(chatSendRes.status, 200);

    // Colaborador clica no botão "Assumir Atendimento"
    const takeoverRes = await fetch(`${baseUrl}/api/admin/conversations/${contact.id}/takeover`, {
      method: 'POST',
      headers: { cookie: loginCookie }
    });
    assert.equal(takeoverRes.status, 200);
    const takeoverData = await takeoverRes.json();
    assert.equal(takeoverData.bot_paused, true, 'O bot deve ter sido pausado');

    // Verifica mensagem de transição exata requerida pelo usuário
    const expectedHandover = 'a partir daqui, um dos nossos colaboradores vai atender voce, foi um praze conversar contigo.';
    const foundHandoverMsg = takeoverData.messages.find((m) => m.body.includes('a partir daqui, um dos nossos colaboradores vai atender voce'));
    assert.ok(foundHandoverMsg, `Deve conter a mensagem exata: "${expectedHandover}"`);

    // 7. Central de Redes Sociais (Meta / Instagram & Facebook)
    const socialPubRes = await fetch(`${baseUrl}/api/admin/social/publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: loginCookie },
      body: JSON.stringify({
        platforms: ['instagram', 'facebook'],
        caption: 'Prato especial saindo quentinho da cozinha! 🍕 #delivery #gastronomia',
        media_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80'
      })
    });
    assert.equal(socialPubRes.status, 201);
    const socialData = await socialPubRes.json();
    assert.ok(socialData.post.id > 0, 'Publicação social deve ser registrada');

    // 8. Hierarquia de Usuários: Criação de conta de Gerência e Funcionário
    const createUserRes = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: loginCookie },
      body: JSON.stringify({
        name: 'Chef Assistente Pedro',
        email: 'chefpedro@lojamodelo.com.br',
        role: 'gerencia_2',
        password: 'CozinhaForte@2026!'
      })
    });
    assert.equal(createUserRes.status, 201);
    const newUserData = await createUserRes.json();
    assert.equal(newUserData.user.role, 'gerencia_2');
    assert.ok(newUserData.user.role_label.includes('Cozinha'));

    // 9. Comandos do Socialbot (Quantidade, Critérios, Horários, Tipos e Modelos Feed/Story/Reels)
    const sbSaveRes = await fetch(`${baseUrl}/api/admin/socialbot/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', cookie: loginCookie },
      body: JSON.stringify({
        enabled: true,
        posts_per_day: 3,
        posts_per_week: 21,
        active_days: ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'],
        post_schedules: ['11:30', '18:00', '20:30'],
        selection_criteria: 'featured_first',
        post_types: ['destaque_chef', 'promocao', 'bastidores'],
        preferred_formats: ['feed_post', 'story', 'reels'],
        auto_reels_when_video: true,
        platforms: ['instagram', 'facebook'],
        tone_of_voice: 'apetitoso_gourmet'
      })
    });
    assert.equal(sbSaveRes.status, 200);
    const sbSaved = await sbSaveRes.json();
    assert.equal(sbSaved.config.posts_per_day, 3);
    assert.deepEqual(sbSaved.config.post_schedules, ['11:30', '18:00', '20:30']);

    // Gera fila do Socialbot e valida Reels automático para pratos com vídeo
    const sbQueueRes = await fetch(`${baseUrl}/api/admin/socialbot/generate-queue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: loginCookie },
      body: JSON.stringify({ count: 4 })
    });
    assert.equal(sbQueueRes.status, 201);
    const sbQueue = await sbQueueRes.json();
    assert.equal(sbQueue.generated.length, 4);
    const hasAutoReels = sbQueue.generated.some((p) => p.format === 'reels' && p.media_type === 'video');
    assert.ok(hasAutoReels, 'Prato com vídeo cadastrado deve ser promovido automaticamente para Reels');

    // Dispara o próximo post da fila do Socialbot
    const sbDispatchRes = await fetch(`${baseUrl}/api/admin/socialbot/dispatch/next`, {
      method: 'POST',
      headers: { cookie: loginCookie }
    });
    assert.equal(sbDispatchRes.status, 200);
    const sbDispatched = await sbDispatchRes.json();
    assert.ok(['published', 'simulated'].includes(sbDispatched.post.status));

    // Endpoint de integração n8n do Socialbot
    const n8nSecret = process.env.N8N_WEBHOOK_SECRET || 'dev_n8n_secret_lojamodelo';
    const n8nCfgRes = await fetch(`${baseUrl}/api/integrations/n8n/socialbot-config`, {
      headers: { 'x-n8n-secret': n8nSecret }
    });
    assert.equal(n8nCfgRes.status, 200);
    const n8nCfg = await n8nCfgRes.json();
    assert.equal(n8nCfg.config.posts_per_day, 3);

    // 10. Roupagens Almoço vs Jantar baseadas no horário e separação do cardápio
    const lunchRes = await fetch(`${baseUrl}/api/public/bootstrap?local_hour=12:30`);
    const lunchData = await lunchRes.json();
    assert.equal(lunchData.activeMealPeriod, 'almoco', '12:30 deve ativar modo Almoço');
    assert.ok(lunchData.categories.some((c) => c.slug === 'executivos'), 'Almoço deve exibir Executivos');
    assert.ok(!lunchData.categories.some((c) => c.slug === 'pizzas'), 'Almoço não deve exibir Pizzas exclusivas do jantar');

    const dinnerRes = await fetch(`${baseUrl}/api/public/bootstrap?local_hour=20:00`);
    const dinnerData = await dinnerRes.json();
    assert.equal(dinnerData.activeMealPeriod, 'jantar', '20:00 deve ativar modo Jantar');
    assert.ok(dinnerData.categories.some((c) => c.slug === 'pizzas'), 'Jantar deve exibir Pizzas');
    assert.ok(!dinnerData.categories.some((c) => c.slug === 'executivos'), 'Jantar não deve exibir Executivos exclusivos do almoço');

    // 11. Cadastro de Usuário com Google + Cadastro Tradicional + Blindagem de Segurança
    const authCfgRes = await fetch(`${baseUrl}/api/auth/config`);
    assert.equal(authCfgRes.status, 200);
    const authCfg = await authCfgRes.json();
    assert.equal(authCfg.googleEnabled, true, 'Login com Google deve estar habilitado');

    // Criar nova conta cliente via Google
    const gSignupRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        demoGoogle: true,
        name: 'Carlos <script>alert(1)</script> Google',
        email: 'carlos.google@gmail.com'
      })
    });
    assert.equal(gSignupRes.status, 201);
    const gSignupData = await gSignupRes.json();
    assert.equal(gSignupData.created, true);
    assert.equal(gSignupData.user.role, 'cliente');
    assert.equal(gSignupData.user.auth_provider, 'google');
    assert.ok(!gSignupData.user.name.includes('<script>'), 'XSS deve ser sanitizado no nome');

    // Segurança: modo Google demo NÃO pode escalar privilégio para conta admin
    const gEscalationRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        demoGoogle: true,
        name: 'Tentativa Admin',
        email: 'Contateste@gmail.com'
      })
    });
    assert.equal(gEscalationRes.status, 403, 'Demo Google não pode autenticar conta admin');

    // Cadastro tradicional de cliente
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Ana Silva',
        email: 'ana.silva@exemplo.com',
        phone: '(81) 99999-1234',
        password: 'MinhaSenha2026'
      })
    });
    assert.equal(regRes.status, 201);
    const regData = await regRes.json();
    assert.equal(regData.user.role, 'cliente');

    // 12. Limites de Caracteres, URLs Seguras e Proteção de Segredos Públicos
    assert.equal(bootData.settings.meta_app_secret, undefined, 'Segredo Meta nunca pode vazar em bootstrap público');
    assert.equal(bootData.settings.meta_access_token, undefined, 'Token Meta nunca pode vazar em bootstrap público');
    assert.equal(bootData.settings.ai_worker_api_key, undefined, 'API key de IA nunca pode vazar em bootstrap público');

    const oversizedChatRes = await fetch(`${baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: chatCookie },
      body: JSON.stringify({ message: 'A'.repeat(900) })
    });
    assert.equal(oversizedChatRes.status, 400, 'Mensagem de chat acima do limite deve ser rejeitada');

    const xssBannerRes = await fetch(`${baseUrl}/api/admin/banners`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', cookie: loginCookie },
      body: JSON.stringify({
        slot: 'promo_strip',
        title: 'Banner XSS',
        media_url: 'javascript:alert(1)'
      })
    });
    assert.equal(xssBannerRes.status, 400, 'URL javascript: deve ser bloqueada');

    // 13. Pool de IA Operária e Teste de Conexão Social
    const aiStatusRes = await fetch(`${baseUrl}/api/admin/ai-worker/status`, {
      headers: { cookie: loginCookie }
    });
    assert.equal(aiStatusRes.status, 200);
    const aiStatusData = await aiStatusRes.json();
    assert.equal(aiStatusData.enabled, true);
    assert.ok(aiStatusData.workers.length >= 1, 'Deve listar ao menos 1 IA operária ativa');

    const metaTestRes = await fetch(`${baseUrl}/api/admin/social/test-connection`, {
      method: 'POST',
      headers: { cookie: loginCookie }
    });
    assert.equal(metaTestRes.status, 200);
    const metaTestData = await metaTestRes.json();
    assert.ok(metaTestData.message, 'Teste de conexão Meta deve retornar diagnóstico claro');

  } finally {
    server.close();
  }
});
