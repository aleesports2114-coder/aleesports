

async function test() {
  const res = await fetch('https://dev-zone-streaming-panel.vercel.app/push-notifications/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Test', body: 'Test' })
  });
  console.log('Status:', res.status);
  console.log('Body:', await res.text());
}
test();
