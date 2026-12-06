# Vértice Fitness — site de academia

Site responsivo em HTML, CSS e JavaScript, com páginas independentes para início, modalidades, contato, cadastro e privacidade. A marca, contatos, modalidades e planos ficam centralizados em `js/config.js`.

## Personalização

1. Abra `js/config.js` e altere `name`, `shortName` e `logoText` para a academia. O símbolo do cabeçalho é texto para permitir troca rápida; substitua o elemento `.brand-mark` por uma imagem/SVG se houver logotipo.
2. Atualize telefone, número WhatsApp (somente dígitos com código do país), endereço, busca do mapa e link do Instagram.
3. Edite os nomes, valores em centavos (`priceCents`) e descrições dos planos. Os valores são demonstrativos e precisam ser confirmados antes da publicação.
4. Ajuste modalidades e horários nas páginas HTML correspondentes. Troque as fotos Unsplash por imagens autorizadas da academia; ajuste texto alternativo para descrever cada imagem.
5. Revise a política de privacidade com os serviços e práticas reais da academia antes de publicar.

## Pagamento e envio seguro

O formulário funciona sem backend, mas sem `apiBaseUrl` configurado informa que não houve pagamento nem envio e oferece o contato da academia. Não marque uma matrícula como recebida por causa do retorno ao navegador: a confirmação válida vem do webhook assinado do provedor.

O backend de exemplo usa Stripe Checkout hospedado. O navegador recebe apenas o endereço de checkout; dados completos do cartão são inseridos diretamente no Stripe. O endpoint do webhook confirma `checkout.session.completed` com `payment_status=paid` e pode encaminhar os campos mínimos ao CRM configurado.

1. Instale Node.js 20+ e execute `npm install` dentro de `server/`.
2. Copie `.env.example` para `.env` no servidor e preencha chaves de teste do Stripe, `PUBLIC_SITE_URL` e a URL HTTPS e token do endpoint do CRM. Nunca coloque `.env` no site público, no Git ou em `js/config.js`.
3. Configure no Stripe um webhook para `/api/webhooks/stripe`, evento `checkout.session.completed`, e coloque o segredo de assinatura em `STRIPE_WEBHOOK_SECRET`.
4. O navegador deve apontar `apiBaseUrl` para o endereço HTTPS do backend em `js/config.js`. Publique arquivos estáticos por HTTPS e restrinja CORS/rede conforme o domínio real.
5. Substitua os valores de preço do backend (`allowedPlans`) e a lista de modalidades pelos mesmos valores aprovados no `config.js`. Para maior segurança contra divergência, em produção prefira IDs de preço criados no painel Stripe.
6. O CRM recebe os dados só após confirmação assinada do pagamento. Sem URL e token CRM, o backend registra a ocorrência no log sem afirmar que a matrícula foi encaminhada. Implemente fila/retentativas e monitoração para produção.

O servidor nunca recebe número de cartão. O exemplo mantém dados da matrícula em metadados da sessão Stripe; para produção, avalie armazenamento mínimo em banco próprio, retenção definida, controle de acesso, política de privacidade e obrigações LGPD. Use chaves restritas, HTTPS, logs sem dados pessoais e um processo para atender pedidos dos titulares.

## Arquivos

- `index.html`: início e destaques.
- `musculacao.html`, `artes-marciais.html`, `crossfit.html`: páginas individuais de modalidades.
- `contato.html`: canais, mapa e redes sociais.
- `cadastro.html`: cadastro, consentimento, validação e resumo.
- `politica-de-privacidade.html`: modelo inicial da política.
- `css/style.css`: layout, cores, tipografia e responsividade.
- `js/config.js`: identidade e informações de personalização.
- `js/main.js`: navegação responsiva, cabeçalho/rodapé e canais de contato.
- `js/cadastro.js`: validação e criação do checkout sem alegar sucesso por conta própria.
- `server/server.js`: criação de Checkout e recepção segura do webhook.
- `server/.env.example`: nomes das variáveis privadas necessárias.

Para visualizar as páginas estáticas, abra `index.html` ou sirva a pasta por um servidor local. O checkout requer o backend e credenciais configurados.
