export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  try {
    const { nombre, telefono, correo, tipoProyecto, mensaje } = req.body || {};

    if (!nombre || !telefono || !correo || !tipoProyecto) {
      return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const toEmail = process.env.MACA_GMAIL_TO;

    if (!apiKey || !toEmail) {
      return res.status(500).json({ error: 'Faltan variables de entorno en Vercel' });
    }

    const asunto = `Cotización ${tipoProyecto} — ${nombre}`;
    const textoPlano = [
      `Nueva cotización desde M.E ESTUDIO DECO (mestudio.cl)`,
      `Nombre: ${nombre}`,
      `Teléfono: ${telefono}`,
      `Correo: ${correo}`,
      `Tipo de proyecto: ${tipoProyecto}`,
      `Detalles del proyecto: ${mensaje || 'Sin detalles adicionales'}`
    ].join('\n');

    const htmlBody = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1F1D1B;">
        <h2 style="margin-bottom: 12px;">Nueva cotización — M.E ESTUDIO DECO</h2>
        <p><strong>Nombre:</strong> ${escapeHtml(nombre)}</p>
        <p><strong>Teléfono:</strong> ${escapeHtml(telefono)}</p>
        <p><strong>Correo:</strong> ${escapeHtml(correo)}</p>
        <p><strong>Tipo de proyecto:</strong> ${escapeHtml(tipoProyecto)}</p>
        <p><strong>Detalles del proyecto:</strong><br/>${escapeHtml(mensaje || 'Sin detalles adicionales').replace(/\n/g, '<br/>')}</p>
      </div>
    `;

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'M.E ESTUDIO DECO <contacto@mestudio.cl>',
        to: [toEmail],
        reply_to: correo,
        subject: asunto,
        text: textoPlano,
        html: htmlBody
      })
    });

    const data = await resendResponse.json();

    if (!resendResponse.ok) {
      return res.status(502).json({ error: 'Error al enviar correo con Resend', details: data });
    }

    return res.status(200).json({ ok: true, id: data.id });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno al procesar la cotización' });
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
