document.addEventListener('DOMContentLoaded', () => {
  // Elements UI
  const chatBox = document.getElementById('chat-box');
  const chatUserInput = document.getElementById('chat-user-input');
  const chatSendBtn = document.getElementById('chat-send-btn');
  const quickOptionsContainer = document.getElementById('quick-options-container');
  const btnShareQr = document.getElementById('btn-share-qr');
  const qrModal = document.getElementById('qr-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const btnDownloadQr = document.getElementById('btn-download-qr');
  const qrCodeCanvasContainer = document.getElementById('qr-code-canvas');

  // Modals for Posters
  const posterModal = document.getElementById('poster-modal');
  const btnClosePosterModal = document.getElementById('btn-close-poster-modal');
  const posterImageModal = document.getElementById('poster-image-modal');

  // WhatsApp Configuration (Reemplazar con el número de teléfono real del vendedor, ej. 51930170182)
  const WHATSAPP_PHONE = '51930170182'; 

  // Bot State Machine
  let botState = 0; 
  // 0: Initial greeting -> Check if product is set. If not, ask for product (State 1). If set, ask for name (State 2).
  // 1: Ask for Product -> Product received, ask for Name (State 2).
  // 2: Ask for Name -> Name received, ask for Address (State 3).
  // 3: Ask for Address -> Address received, ask for Payment (State 4).
  // 4: Ask for Payment -> Payment received, show summary & WhatsApp link (State 5).
  // 5: Finished
  
  let orderData = {
    product: "",
    name: "",
    address: "",
    paymentMethod: ""
  };

  // --- TAB SYSTEM (Tasting Notes) ---
  const tabButtons = document.querySelectorAll('.tab-btn');
  const notesFresa = document.getElementById('notes-fresa');
  const notesAnis = document.getElementById('notes-anis');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Toggle active classes on tab buttons
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Toggle display of notes grids
      const tabTarget = btn.getAttribute('data-tab');
      if (tabTarget === 'fresa') {
        notesFresa.style.display = 'grid';
        notesAnis.style.display = 'none';
      } else {
        notesFresa.style.display = 'none';
        notesAnis.style.display = 'grid';
      }
    });
  });

  // --- POSTER VISOR MODAL ---
  const viewPosterButtons = document.querySelectorAll('.btn-view-poster');
  viewPosterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const posterPath = btn.getAttribute('data-poster');
      posterImageModal.src = posterPath;
      posterModal.classList.add('active');
    });
  });

  function closePosterModal() {
    posterModal.classList.remove('active');
    posterImageModal.src = '';
  }

  btnClosePosterModal.addEventListener('click', closePosterModal);
  posterModal.addEventListener('click', (e) => {
    if (e.target === posterModal) closePosterModal();
  });


  // --- BOT CHAT LOGIC ---

  // Append a message to the chat container
  function appendMessage(sender, text, isHtml = false) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', sender);
    
    if (isHtml) {
      messageDiv.innerHTML = text;
    } else {
      messageDiv.textContent = text;
    }
    
    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  // Show the bouncing dots typing indicator
  let typingIndicator = null;
  function showTypingIndicator() {
    if (typingIndicator) return;
    
    typingIndicator = document.createElement('div');
    typingIndicator.classList.add('typing-indicator');
    typingIndicator.innerHTML = `
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
      <span class="typing-dot"></span>
    `;
    chatBox.appendChild(typingIndicator);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  // Remove the typing indicator
  function removeTypingIndicator() {
    if (typingIndicator && typingIndicator.parentNode) {
      typingIndicator.parentNode.removeChild(typingIndicator);
      typingIndicator = null;
    }
  }

  // Handle Bot flow step-by-step
  function botReply(userText = '') {
    showTypingIndicator();
    chatUserInput.disabled = true;
    chatSendBtn.disabled = true;

    // Simulate typing latency
    setTimeout(() => {
      removeTypingIndicator();
      chatUserInput.disabled = false;
      chatSendBtn.disabled = false;
      chatUserInput.focus();

      switch(botState) {
        case 0:
          // Initial greeting
          if (orderData.product) {
            appendMessage('bot', `¡Excelente elección! 🥂 Veo que elegiste nuestro <strong>${orderData.product}</strong>. Para comenzar con tu pedido, ¿cuál es tu nombre completo?`, true);
            botState = 2; // Jump straight to asking for Name
          } else {
            appendMessage('bot', '¡Hola! 🥃 Bienvenido a la destilería de Licores Artesanales JHADEL. ¿Cuál de nuestras variedades artesanales deseas pedir hoy?');
            showQuickReplies(['Macerado de Fresa', 'Anisado de Anís']);
            botState = 1;
          }
          break;

        case 1:
          // Product selected in-chat
          orderData.product = userText.trim();
          hideQuickReplies();
          appendMessage('bot', `Perfecto, anotado: <strong>${orderData.product}</strong>. ¿Cuál es tu nombre completo para el registro del pedido?`, true);
          botState = 2;
          break;

        case 2:
          // Name received, ask for address
          orderData.name = userText.trim();
          appendMessage('bot', `Un placer saludarte, ${orderData.name}. ¿A qué dirección de envío enviamos tu botella de licor artesanal? (Por favor incluye distrito y alguna referencia)`);
          botState = 3;
          break;

        case 3:
          // Address received, ask for payment method
          orderData.address = userText.trim();
          appendMessage('bot', 'Recibido. ¿Qué medio de pago prefieres? Ofrecemos Efectivo contra entrega o Billetera Digital (Yape / Plin / Transferencia).');
          showQuickReplies(['Efectivo contra entrega', 'Billetera Digital (Yape/Plin)']);
          botState = 4;
          break;

        case 4:
          // Payment received, show summary
          orderData.paymentMethod = userText.trim();
          hideQuickReplies();
          
          const summaryHtml = `
            <strong>📝 RESUMEN DE TU PEDIDO:</strong><br>
            • <strong>Variedad:</strong> ${orderData.product}<br>
            • <strong>Cliente:</strong> ${orderData.name}<br>
            • <strong>Dirección:</strong> ${orderData.address}<br>
            • <strong>Pago:</strong> ${orderData.paymentMethod}<br><br>
            Haz clic en el botón de abajo para enviar los detalles a nuestro WhatsApp de ventas y coordinar el envío de inmediato.
          `;
          appendMessage('bot', summaryHtml, true);
          
          // Generate WhatsApp Link
          const waMessage = encodeURIComponent(
            `*NUEVO PEDIDO - LICORES JHADEL* 🥃✨\n\n` +
            `• *Variedad:* ${orderData.product}\n` +
            `• *Cliente:* ${orderData.name}\n` +
            `• *Dirección:* ${orderData.address}\n` +
            `• *Medio de Pago:* ${orderData.paymentMethod}\n\n` +
            `¡Hola! Vengo del micrositio QR y me gustaría completar mi pedido.`
          );
          
          const waUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${waMessage}`;
          
          // Add WhatsApp CTA button in chat
          setTimeout(() => {
            appendMessage('bot', `<a href="${waUrl}" target="_blank" class="action-btn btn-primary" style="display:inline-flex; width: 100%; text-decoration: none; margin-top: 8px;"><i class="fa-brands fa-whatsapp"></i> Confirmar por WhatsApp</a>`, true);
          }, 400);

          botState = 5;
          break;
      }
    }, 1000); // 1s delay
  }

  // Quick reply options helper
  function showQuickReplies(options) {
    quickOptionsContainer.innerHTML = '';
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.classList.add('quick-btn');
      btn.textContent = opt;
      btn.addEventListener('click', () => {
        appendMessage('user', opt);
        botReply(opt);
      });
      quickOptionsContainer.appendChild(btn);
    });
    quickOptionsContainer.style.display = 'flex';
  }

  function hideQuickReplies() {
    quickOptionsContainer.style.display = 'none';
    quickOptionsContainer.innerHTML = '';
  }

  // Handle User message submission
  function handleUserSubmit() {
    const text = chatUserInput.value.trim();
    if (!text) return;
    
    appendMessage('user', text);
    chatUserInput.value = '';
    
    if (botState === 1 || botState === 4) {
      // If waiting for product or payment, hide quick options and process
      hideQuickReplies();
      botReply(text);
    } else {
      botReply(text);
    }
  }

  // Event Listeners for chat inputs
  chatSendBtn.addEventListener('click', handleUserSubmit);
  chatUserInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      handleUserSubmit();
    }
  });

  // Start the bot initially
  botReply();


  // --- DYNAMIC QR CODE LOGIC ---

  let qrcodeInstance = null;

  function openQrModal() {
    qrModal.classList.add('active');
    
    let siteUrl = window.location.href;
    if (siteUrl.startsWith('file:') || siteUrl.includes('localhost') || siteUrl.includes('127.0.0.1')) {
      siteUrl = 'https://licores-jhadel.vercel.app'; 
    }
    
    qrCodeCanvasContainer.innerHTML = '';
    
    qrcodeInstance = new QRCode(qrCodeCanvasContainer, {
      text: siteUrl,
      width: 256,
      height: 256,
      colorDark : "#000000",
      colorLight : "#ffffff",
      correctLevel : QRCode.CorrectLevel.H
    });
  }

  function closeQrModal() {
    qrModal.classList.remove('active');
  }

  btnShareQr.addEventListener('click', openQrModal);
  btnCloseModal.addEventListener('click', closeQrModal);
  qrModal.addEventListener('click', (e) => {
    if (e.target === qrModal) closeQrModal();
  });

  btnDownloadQr.addEventListener('click', () => {
    const canvas = qrCodeCanvasContainer.querySelector('canvas');
    const img = qrCodeCanvasContainer.querySelector('img');
    let imageSrc = '';
    
    if (canvas) {
      imageSrc = canvas.toDataURL('image/png');
    } else if (img && img.src) {
      imageSrc = img.src;
    }
    
    if (imageSrc) {
      const downloadLink = document.createElement('a');
      downloadLink.href = imageSrc;
      downloadLink.download = 'codigo-qr-jhadel.png';
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    } else {
      alert('No se pudo generar el archivo de descarga. Intenta tomar una captura.');
    }
  });


  // --- PRODUCT CARDS EVENT HANDLERS ---

  // Handler for product card CTAs "Comprar"
  const buyButtons = document.querySelectorAll('.btn-buy-now');
  buyButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedProduct = btn.getAttribute('data-product');
      
      // Pre-fill the product in the order
      orderData.product = selectedProduct;
      
      // Auto-switch tasting notes tab just for consistency
      const productKey = selectedProduct.includes('Fresa') ? 'fresa' : 'anis';
      const correspondingTab = document.querySelector(`.tab-btn[data-tab="${productKey}"]`);
      if (correspondingTab) correspondingTab.click();
      
      // Scroll to chatbot
      const chatSection = document.getElementById('ventas-bot');
      chatSection.scrollIntoView({ behavior: 'smooth' });
      
      // Reset chatbot conversation state with pre-filled product
      botState = 0;
      chatBox.innerHTML = '';
      hideQuickReplies();
      botReply();
    });
  });

  // Smooth scroll shortcut "Comprar Ahora" in the sticky bottom bar
  document.getElementById('btn-order-shortcut').addEventListener('click', (e) => {
    e.preventDefault();
    
    const chatSection = document.getElementById('ventas-bot');
    chatSection.scrollIntoView({ behavior: 'smooth' });
    
    // Reset bot conversation without product pre-filled (starts clean asking which to buy)
    orderData.product = "";
    botState = 0;
    chatBox.innerHTML = '';
    hideQuickReplies();
    botReply();
  });
});
