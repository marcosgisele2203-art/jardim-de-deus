# Jardim de Deus

Aplicativo cristão para criar mensagens e cartões personalizados, ler devocionais e estudar a Bíblia.

## Mensageiro

A base inicial permite escrever uma ideia, escolher ocasião e tom no painel **Personalizar**, incluir uma bênção e usar **Acolher alguém**. A mensagem pode ser gerada com IA ou escrita pela própria pessoa, revisada e copiada.

## Executar localmente

Com Node.js 24, execute `node server.js` e abra `http://localhost:3000`.

## Preparar no Easypanel

Use o repositório como origem, a branch `main` e o Dockerfile da raiz. O servidor escuta na porta interna `3000`. O endpoint `/health` retorna o estado do servidor.

Configure `OPENAI_API_KEY` no ambiente do servidor para ativar a geração. `OPENAI_TEXT_MODEL` é opcional e o padrão é `gpt-4.1-mini`. Sem chave, **Usar minha frase** continua disponível.

A rota de geração ainda não exige autenticação. Use um ambiente de teste com acesso restrito ao ativar uma chave. Antes de abrir ao público, implemente controles de acesso e de consumo.

## Próximas funções

- Opções de mensagem gerada e novos estilos de cartão.
- Envio de foto, transformação em chibi, prévia e exportação do cartão.
- Devocional e estudo bíblico.
