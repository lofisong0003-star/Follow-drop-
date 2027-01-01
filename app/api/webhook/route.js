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
  console.log("WEBHOOK BODY:", JSON.stringify(body));

  const accessToken = process.env.IG_ACCESS_TOKEN;

  try {
    const entries = body.entry || [];
    for (const entry of entries) {
      const igAccountId = entry.id;
      const changes = entry.changes || [];

      for (const change of changes) {
        if (change.field === "comments") {
          const commentId = change.value?.id;
          const senderId = change.value?.from?.id;
          const text = (change.value?.text || "").toUpperCase();

          console.log("COMMENT:", { igAccountId, senderId, commentId, text });

          if (igAccountId && commentId && accessToken && text.includes("LINK")) {
            const host = accessToken.startsWith("IG")
              ? "https://graph.instagram.com"
              : "https://graph.facebook.com";

            // 1. Follow status check
            let isFollowing = false;
            if (senderId) {
              const followRes = await fetch(
                `${host}/v21.0/${senderId}?fields=is_user_follow_business&access_token=${encodeURIComponent(accessToken)}`
              );
              const followData = await followRes.json().catch(() => ({}));
              console.log("FOLLOW CHECK:", followRes.status, JSON.stringify(followData));
              isFollowing = followData.is_user_follow_business === true;
            }

            // 2. Follow ke hisaab se DM message
            const replyText = isFollowing
              ? "Thanks for following! Ye raha aapka link: https://follow-drop.vercel.app"
              : "Pehle @sahil_ro_c ko follow karo! Follow karne ke baad dubara LINK comment karo, main turant link bhej dunga 🙌";

            const dmRes = await fetch(
              `${host}/v21.0/${igAccountId}/messages?access_token=${encodeURIComponent(accessToken)}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  recipient: { comment_id: commentId },
                  message: { text: replyText },
                }),
              }
            );
            const dmText = await dmRes.text();
            console.log("DM RESPONSE:", dmRes.status, dmText);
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
