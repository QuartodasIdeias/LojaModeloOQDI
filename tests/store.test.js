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
        email: 'oquartodasideias@gmail.com',
        password: process.env.ADMIN_INITIAL_PASSWORD || 'Quarto@2026!'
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

  } finally {
    server.close();
  }
});
