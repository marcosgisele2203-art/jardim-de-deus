const cardDialog = document.querySelector('#card-editor');
const photo = document.querySelector('#card-photo');
const canvas = document.querySelector('#card-preview');
const cardStatus = document.querySelector('#card-status');
const generateChibi = document.querySelector('#card-chibi');
const download = document.querySelector('#card-download');
const share = document.querySelector('#card-share');
const messageField = document.querySelector('#message');
const context = canvas.getContext('2d');
let illustration;
let imageVersion = 0;

function wrapMessage(text) {
  const lines = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (context.measureText(next).width <= 900) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const character of word) {
        if (context.measureText(line + character).width > 900) {
          lines.push(line);
          line = '';
        }
        line += character;
      }
    }
    lines.push(line);
  }
  return lines;
}

function drawCard() {
  context.font = '44px Georgia, serif';
  const lines = wrapMessage(messageField.value.trim());
  const textTop = illustration ? 1070 : 250;
  canvas.height = Math.max(760, textTop + lines.length * 62 + 150);
  const background = context.createLinearGradient(0, 0, 1080, canvas.height);
  background.addColorStop(0, '#e0eacb');
  background.addColorStop(1, '#fff6e8');
  context.fillStyle = background;
  context.fillRect(0, 0, 1080, canvas.height);
  context.strokeStyle = '#789466';
  context.lineWidth = 4;
  context.strokeRect(35, 35, 1010, canvas.height - 70);
  context.fillStyle = '#173a2a';
  context.textAlign = 'center';
  context.font = 'bold 45px Georgia, serif';
  context.fillText('Jardim de Deus', 540, 130);
  if (illustration) {
    const scale = Math.min(920 / illustration.width, 815 / illustration.height);
    const width = illustration.width * scale;
    context.drawImage(illustration, (1080 - width) / 2, 180, width, illustration.height * scale);
  }
  context.font = '44px Georgia, serif';
  lines.forEach((line, index) => context.fillText(line, 540, textTop + index * 62));
}

document.querySelector('#create-card').addEventListener('click', () => {
  if (!messageField.value.trim()) {
    messageField.focus();
    return;
  }
  drawCard();
  cardDialog.showModal();
});

photo.addEventListener('change', () => {
  imageVersion++;
  illustration = undefined;
  cardStatus.textContent = '';
  drawCard();
});

generateChibi.addEventListener('click', async () => {
  const file = photo.files[0];
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
    cardStatus.textContent = 'Escolha uma foto JPG, PNG ou WebP de até 8 MB.';
    return;
  }

  const version = ++imageVersion;
  generateChibi.disabled = true;
  cardStatus.textContent = 'Criando sua ilustração…';
  try {
    const response = await fetch('/api/card-image', { method: 'POST', body: file });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    const image = new Image();
    image.src = 'data:image/png;base64,' + data.image;
    await image.decode();
    if (version !== imageVersion) return;
    illustration = image;
    drawCard();
    cardStatus.textContent = 'Ilustração pronta.';
  } catch (error) {
    if (version === imageVersion) cardStatus.textContent = error.message || 'Tente novamente.';
  } finally {
    generateChibi.disabled = false;
  }
});

async function exportCard(shouldShare) {
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Não foi possível preparar o cartão.');
  const file = new File([blob], 'jardim-de-deus.png', { type: blob.type });
  if (shouldShare && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  if (shouldShare) cardStatus.textContent = 'Cartão baixado. Anexe a imagem no WhatsApp.';
}

for (const button of [download, share]) {
  button.addEventListener('click', async () => {
    try {
      await exportCard(button === share);
    } catch (error) {
      if (error.name !== 'AbortError') cardStatus.textContent = 'Não foi possível exportar o cartão.';
    }
  });
}
