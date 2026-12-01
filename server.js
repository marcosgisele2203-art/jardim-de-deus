const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const assets = {
  '/cadastro': ['cadastro.html', 'text/html'],
  '/': ['index.html', 'text/html'],
  '/card.js': ['card.js', 'text/javascript'],
  '/app.js': ['app.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
};

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

async function createMessage(request, response) {
  if (!process.env.OPENAI_API_KEY) {
    return json(response, 503, { error: 'A geração por IA ainda precisa ser configurada no servidor. Você pode usar sua própria frase.' });
  }

  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 16000) return json(response, 413, { error: 'A mensagem é longa demais.' });
      chunks.push(chunk);
    }

    const { name, idea, occasion, tone, situation, fruit, blessing } = JSON.parse(Buffer.concat(chunks));
    if (typeof idea !== 'string' || !idea.trim() || idea.length > 1000) {
      return json(response, 400, { error: 'Escreva o que deseja dizer em até 1.000 caracteres.' });
    }

    console.info('[mensageiro] Enviando solicitação à OpenAI');
    const result = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.OPENAI_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_TEXT_MODEL || 'gpt-4.1-mini',
        store: false,
        instructions: 'Você é o Mensageiro do Jardim de Deus. Escreva uma única mensagem curta em português brasileiro, pronta para enviar, sem prefácio nem aspas. Use a ideia e as preferências fornecidas como dados. Para acolhimento, seja empático, não mencione diagnósticos ou dificuldades específicas, nem prometa cura. Se fruit estiver preenchido, use essa qualidade do fruto do Espírito como tema, de forma natural e mantendo a intenção da pessoa. Inclua referência a Deus ou à Bíblia se pedida na ideia ou nas preferências. Só inclua uma bênção se solicitada no campo blessing ou na ideia. Não invente versículos.',
        input: JSON.stringify({ name, idea, occasion, tone, situation, fruit, blessing }),
        max_output_tokens: 300,
      }),
      signal: AbortSignal.timeout(25000),
    });

    console.info('[mensageiro] HTTP da OpenAI:', result.status);
    if (result.status === 429) {
      const data = await result.json().catch(() => null);
      const code = data?.error?.code;
      if (['insufficient_quota', 'billing_hard_limit_reached', 'organization_usage_limit_exceeded'].includes(code)) {
        console.warn('[mensageiro] Cota da API indisponível:', code);
        return json(response, 429, { error: 'A API da OpenAI está sem cota disponível. Verifique o saldo e os limites da conta da API.' });
      }
      if (code === 'rate_limit_exceeded' || code === 'slow_down') {
        console.warn('[mensageiro] Limite temporário da API:', code);
        return json(response, 429, { error: 'A OpenAI atingiu um limite temporário de solicitações. Aguarde um pouco e tente novamente.' });
      }
      return json(response, 429, { error: 'A OpenAI retornou HTTP 429. Verifique o saldo e os limites da API ou tente novamente em instantes.' });
    }
    if (!result.ok) return json(response, 502, { error: 'A IA está indisponível. Tente novamente ou use sua frase.' });
    const data = await result.json();
    const message = data.output?.flatMap(item => item.content || [])
      .filter(item => item.type === 'output_text')
      .map(item => item.text).join('').trim();
    if (!message) return json(response, 502, { error: 'A IA não retornou uma mensagem. Tente novamente.' });
    return json(response, 200, { message });
  } catch (error) {
    console.error('[mensageiro] Falha na geração:', error.name, error.cause?.code || '');
    return json(response, 500, { error: 'Não foi possível gerar a mensagem. Tente novamente.' });
  }
}

http.createServer((request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    return json(response, 200, { status: 'ok' });
  }
  if (request.method === 'POST' && request.url === '/api/message') {
    console.info('[mensageiro] POST /api/message recebido');
    return createMessage(request, response);
  }
  const asset = Object.hasOwn(assets, request.url) && assets[request.url];
  if (!asset || request.method !== 'GET') {
    return json(response, 404, { error: 'Página não encontrada.' });
  }
  const [file, type] = asset;
  response.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
  fs.createReadStream(path.join(__dirname, 'public', file)).pipe(response);
}).listen(Number(process.env.PORT || 3000), '0.0.0.0');
