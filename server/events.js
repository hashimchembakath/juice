const clients = new Set();

export function addSseClient(res, meta = {}) {
  const client = { res, ...meta };
  clients.add(client);

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      clients.delete(client);
    }
  }, 25000);

  res.on('close', () => {
    clearInterval(keepAlive);
    clients.delete(client);
  });
}

export function broadcastOrderEvent(eventType, order) {
  const payload = JSON.stringify({ event: eventType, order, timestamp: new Date().toISOString() });
  for (const client of clients) {
    const isAdmin = client.role === 'admin';
    const isOwner = client.userId && order.user_id && Number(client.userId) === Number(order.user_id);
    const matchesOrderCode = client.orderCode && client.orderCode === order.order_code;

    if (isAdmin || isOwner || matchesOrderCode) {
      try {
        client.res.write(`event: ${eventType}\ndata: ${payload}\n\n`);
      } catch {
        clients.delete(client);
      }
    }
  }
}
