# 🍽️ Loja Modelo Gastronomia & Delivery — O Quarto das Ideias

Plataforma completa de cardápio digital, delivery e gestão gastronômica desenvolvida especificamente para negócios de alimentação (hamburguerias, pizzarias, restaurantes artesanais e dark kitchens).

---

## 🚀 Principais Recursos & Adaptações do Nicho Gastrô

### 1. Cardápio Completo com Especificidades Gastronômicas
- **Tempo de Produção / Preparo**: Exibido em cada prato (ex: 15-25 min) e calculado no pedido.
- **Rendimento / Porção**: Informação clara (ex: "Individual 400g", "Serve 2 a 3 pessoas").
- **Ingredientes & Composição**: Lista completa de ingredientes e ficha técnica.
- **Etiquetas Dietéticas**: `Artesanal`, `Sem Glúten`, `Vegano`, `Vegetariano`, `Favorito do Chef`.
- **Personalização de Pratos**: Ponto da carne, borda recheada, molhos extras e observações para a cozinha ("sem cebola, campainha quebrada").

### 2. Acompanhamento ao Vivo do Pedido pelo Cliente (Live Tracker)
- Acesso direto via rota `/rastreio/:orderCode` ou `/pedido/:orderCode`.
- Stepper com as 6 etapas do ciclo de vida gastronômico:
  1. `recebido` — Pedido registrado na cozinha
  2. `confirmado` — Confirmado pela cozinha / na fila de produção
  3. `em_preparo` — No fogo / em preparação com ingredientes frescos
  4. `pronto` — Pronto na bancada (embalado para envio ou retirada)
  5. `saiu_entrega` — Saiu para entrega (motoboy a caminho)
  6. `entregue` — Entregue / Concluído (Bom apetite!)
- **Contagem Regressiva Inteligente**: Tempo estimado restante calculado dinamicamente.
- **Polling em Tempo Real**: O cliente vê a mudança de etapa ao vivo sem precisar recarregar a página!

### 3. KDS da Cozinha (Kitchen Display System)
- Tela operacional para a equipe da cozinha e chef executivo.
- Cards dos pedidos com cronômetro de tempo decorrido, itens e observações.
- Botão rápido de **1 clique** para avançar etapas (`Avançar Etapa`), sincronizando o rastreio do cliente e enviando notificação no chat!

### 4. Espaços Pré-determinados para Banners e Vídeos
Quatro slots protegidos para garantir estabilidade visual do layout:
- **Slot 1 (`hero_top`)**: Banner / Carrossel principal de topo (imagem ou vídeo de destaque).
- **Slot 2 (`promo_strip`)**: Faixa de oferta especial / cupom promocional.
- **Slot 3 (`video_showcase`)**: Vitrine para vídeo da cozinha ou institucional (YouTube, Vimeo ou MP4).
- **Slot 4 (`footer_callout`)**: Chamada VIP de rodapé para pedidos WhatsApp ou clube de fidelidade.

### 5. Central de Redes Sociais (Meta / Instagram & Facebook)
- Conexão nativa com a **Meta Graph API v20.0** (Instagram Business & Facebook Page).
- Compositor de posts no painel com pré-visualização em mockup de Feed do Instagram.
- Sugestão de hashtags gastronômicas.
- Publicação direta com 1 clique ou modo simulação assistida.

### 6. Atendimento Unificado & Transição Humana ("Assumir Atendimento")
- Centraliza conversas do **Site**, **Instagram Direct** e **Facebook Messenger**.
- Botão **"Assumir Atendimento"**:
  - Pausa imediatamente o chatbot de IA.
  - Envia automaticamente a mensagem exata requerida:
    > *"a partir daqui, um dos nossos colaboradores vai atender voce, foi um praze conversar contigo."*
  - Habilita campo para o atendente conversar em tempo real.
  - Botão de retorno **"Devolver para a IA"** ao finalizar o atendimento.

### 7. Hierarquia Rigorosa de Contas (7 Níveis)
1. `admin` — **Administrador Geral** (Acesso total irrestrito: configurações, credenciais, equipe e financeiro).
2. `gerencia_1` — **Gerência 1: Operações & Geral** (Cardápio, pedidos, banners, marketing, equipe).
3. `gerencia_2` — **Gerência 2: Cozinha & Produção (Chef)** (KDS, status de preparo, estoque de insumos).
4. `gerencia_3` — **Gerência 3: Atendimento & Marketing** (Chat unificado, redes sociais Meta, cupons, banners).
5. `gerencia_4` — **Gerência 4: Salão & Delivery** (Despacho de pedidos, motoboys, atendimento de mesa).
6. `funcionario` — **Funcionário: Balcão & Cozinha** (KDS, alteração de status e chat).
7. `cliente` — **Cliente Final** (Cardápio, sacola, checkout demonstrativo e rastreio ao vivo).

---

## 🔑 Contas Pré-configuradas para Demonstração

| Perfil | E-mail | Senha |
|---|---|---|
| **Admin Geral** | `oquartodasideias@gmail.com` | `Quarto@2026!` |
| **Gerente 1 (Operações)** | `gerente1@lojamodelo.com.br` | `Gerente@2026!` |
| **Gerente 2 (Chef Cozinha)** | `chefcarmelo@lojamodelo.com.br` | `Cozinha@2026!` |
| **Gerente 3 (Atendimento)** | `gerente3@lojamodelo.com.br` | `Atendimento@2026!` |
| **Gerente 4 (Delivery)** | `gerente4@lojamodelo.com.br` | `Turno@2026!` |
| **Funcionário (KDS)** | `funcionario1@lojamodelo.com.br` | `Equipe@2026!` |
| **Cliente Teste** | `cliente@lojamodelo.com.br` | `Cliente@2026!` |

---

## 🐳 Hospedagem na VPS (Deploy com Docker ou Node)

### Opção 1: Docker & Docker Compose (Recomendado na VPS)

1. Clone o repositório na sua VPS:
   ```bash
   git clone <repo-url> lojamodelo
   cd lojamodelo/loja-modelo-web
   ```

2. Crie e ajuste o arquivo `.env`:
   ```bash
   cp .env.example .env
   nano .env
   ```

3. Suba o container com persistência de dados:
   ```bash
   docker compose up -d --build
   ```
   A aplicação roda na porta `3090`, com volumes mapeados em `./data` (banco SQLite) e `./public/media` (uploads de imagens).

---

### Opção 2: Node.js & PM2 na VPS

1. Instale dependências e compile o frontend:
   ```bash
   npm install
   npm run build
   ```

2. Inicie com PM2:
   ```bash
   pm2 start "npm start" --name "lojamodelo-gastro"
   pm2 save
   ```

---

## 🧪 Testes Automatizados

Para executar toda a suíte de testes de integração (catálogo, KDS, rastreamento, banners, Meta API e transição do chat):

```bash
npm test
```
