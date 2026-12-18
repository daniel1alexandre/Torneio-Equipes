// Reduz a imagem da logo para no máximo `maxSize` px (lado maior) e devolve um dataURL leve.
// Assim fotos grandes do celular cabem no armazenamento do navegador.
export const resizeImageFile = (file, maxSize = 256) =>
  new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Arquivo não é uma imagem.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem não suportado.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        // PNG preserva transparência; se ficar pesado, usa JPEG
        let url = canvas.toDataURL('image/png');
        if (url.length > 150000) url = canvas.toDataURL('image/jpeg', 0.85);
        resolve(url);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
