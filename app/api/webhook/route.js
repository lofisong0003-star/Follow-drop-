export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verifyToken = process.env.VERIFY_TOKEN || "followdrop_verify_123";

  if (mode === "subscribe" && token === verifyToken) {
    return new Response(challenge, { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const accessToken = process.env.IG_ACCESS_TOKEN;

  try {
    const entries = body.entry || [];
    for (const entry of entries) {
      const changes = entry.changes || [];
      for (const change of changes) {
        if (change.field === "comments") {
          const commentId = change.value?.id;
          const text = (change.value?.text || "").toUpperCase();

          if (commentId && accessToken && text.includes("LINK")) {
            const replyText =
              "Thanks for commenting! Ye raha aapka link: https://follow-drop.vercel.app";

            await fetch(
              `https://graph.facebook.com/v21.0/me/messages?access_token=${encodeURIComponent(accessToken)}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  recipient: { comment_id: commentId },
                  message: { text: replyText },
                }),
              }
            );
          }
        }
      }
    }
  } catch (err) {
    console.error("Webhook error:", err);
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
