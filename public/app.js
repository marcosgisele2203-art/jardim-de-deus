const byId = id => document.getElementById(id);
const dialog = byId('options');
const composer = byId('composer');
let preferences = {};

function updateOptions() {
  byId('care').hidden = byId('occasion').value !== 'Acolher alguém';
  byId('occasion-detail').hidden = byId('occasion').value !== 'Outra';
  byId('situation-detail').hidden = byId('situation').value !== 'Outra situação';
}

byId('customize').addEventListener('click', () => {
  dialog.returnValue = '';
  dialog.showModal();
});
dialog.addEventListener('change', updateOptions);
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'apply') return;
  const occasion = byId('occasion').value;
  const situation = byId('situation').value;
  preferences = {
    occasion: occasion === 'Outra' ? byId('other-occasion').value.trim() || 'Outra' : occasion,
    tone: byId('tone').value,
    situation: occasion !== 'Acolher alguém' ? '' :
      situation === 'Outra situação' ? byId('other-situation').value.trim() || situation : situation,
    fruit: byId('fruit').value,
    blessing: byId('blessing').checked,
  };
  const summary = [preferences.occasion, preferences.tone, preferences.fruit, preferences.blessing && 'Bênção']
    .filter(Boolean).join(' · ');
  byId('preferences').textContent = summary;
  byId('preferences').hidden = !summary;
});

function showMessage(message) {
  byId('message').value = message;
  byId('result').hidden = false;
  byId('copy-status').textContent = '';
  byId('result').querySelector('h2').focus();
}

composer.addEventListener('submit', async event => {
  event.preventDefault();
  const idea = byId('idea').value.trim();
  if (!idea) {
    byId('status').textContent = 'Escreva o que você quer dizer.';
    return;
  }
  byId('generate').disabled = true;
  byId('original').disabled = true;
  byId('status').textContent = 'Criando sua frase…';
  try {
    const response = await fetch('/api/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: byId('name').value.trim(), idea, ...preferences }),
    });
    if (!response.headers.get('content-type')?.includes('application/json')) {
      throw new Error('O servidor retornou uma resposta inesperada (HTTP ' + response.status + '). Aguarde a implantação terminar e tente novamente.');
    }
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    byId('status').textContent = '';
    showMessage(result.message);
  } catch (error) {
    byId('status').textContent = error.message || 'Tente novamente.';
  } finally {
    byId('generate').disabled = false;
    byId('original').disabled = false;
  }
});

byId('original').addEventListener('click', () => {
  const idea = byId('idea').value.trim();
  if (!idea) {
    byId('status').textContent = 'Escreva o que você quer dizer.';
    byId('idea').focus();
    return;
  }
  byId('status').textContent = '';
  showMessage(idea);
});

byId('copy').addEventListener('click', async () => {
  const field = byId('message');
  if (!field.value.trim()) {
    byId('copy-status').textContent = 'Escreva uma mensagem para copiar.';
    field.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(field.value);
    byId('copy-status').textContent = 'Mensagem copiada.';
  } catch {
    field.select();
    byId('copy-status').textContent = 'Texto selecionado. Use o comando Copiar do dispositivo.';
  }
});
