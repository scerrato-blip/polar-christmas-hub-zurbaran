export async function onRequest(context) {
  if (!context.env.ROOM_WORKER) {
    return new Response(JSON.stringify({ error: 'ROOM_WORKER binding missing' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }
  return context.env.ROOM_WORKER.fetch(context.request);
}
