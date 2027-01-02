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
  if (!accessToken) {
    return new Response(JSON.stringify({ ok: false, error: "No IG_ACCESS_TOKEN" }), { status: 200 });
  }

  const host = accessToken.startsWith("IG")
    ? "https://graph.instagram.com"
    : "https://graph.facebook.com";

  async function sendFollowPrompt(igAccountId, recipient, text) {
    const res = await fetch(
      `${host}/v21.0/${igAccountId}/messages?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient,
          message: {
            text,
            quick_replies: [
              {
                content_type: "text",
                title: "Check Follow ✅",
                payload: "CHECK_FOLLOW",
              },
            ],
          },
        }),
      }
    );
    const resText = await res.text();
    console.log("PROMPT DM RESPONSE:", res.status, resText);
  }

  async function sendTextDM(igAccountId, recipientId, text) {
    const res = await fetch(
      `${host}/v21.0/${igAccountId}/messages?access_token=${encodeURIComponent(accessToken)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: { text },
        }),
      }
    );
    const resText = await res.text();
    console.log("FINAL DM RESPONSE:", res.status, resText);
  }

  try {
    const entries = body.entry || [];
    for (const entry of entries) {
      const igAccountId = entry.id;

      // STEP 1: Reel/Post Comment ("LINK")
      const changes = entry.changes || [];
      for (const change of changes) {
        if (change.field === "comments") {
          const commentId = change.value?.id;
          const senderId = change.value?.from?.id;
          const text = (change.value?.text || "").toUpperCase();

          console.log("COMMENT:", { igAccountId, senderId, commentId, text });

          if (igAccountId && commentId && text.includes("LINK")) {
            await sendFollowPrompt(
              igAccountId,
              { comment_id: commentId },
              "Pehle @sahil_ro_c ko follow karo! Follow karke neeche button tap karo (ya CHECK reply karo) — main turant link bhej dunga 🙌"
            );
          }
        }
      }

      // STEP 2: User ne button tap kiya ya DM mein "CHECK" reply kiya
      const messagingEvents = entry.messaging || [];
      for (const event of messagingEvents) {
        if (event.message?.is_echo) continue; // Bot ke apne DM echo ko ignore karo

        const senderId = event.sender?.id;
        const quickReplyPayload = event.message?.quick_reply?.payload;
        const msgText = (event.message?.text || "").toUpperCase();

        const shouldCheckFollow =
          quickReplyPayload === "CHECK_FOLLOW" || msgText.includes("CHECK");

        if (igAccountId && senderId && shouldCheckFollow) {
          const followRes = await fetch(
            `${host}/v21.0/${senderId}?fields=is_user_follow_business&access_token=${encodeURIComponent(accessToken)}`
          );
          const followData = await followRes.json().catch(() => ({}));
          console.log("FOLLOW CHECK:", followRes.status, JSON.stringify(followData));

          if (followData.is_user_follow_business === true) {
            await sendTextDM(
              igAccountId,
              senderId,
              "Thanks for following! Ye raha aapka link: https://follow-drop.vercel.app"
            );
          } else {
            await sendFollowPrompt(
              igAccountId,
              { id: senderId },
              "Abhi @sahil_ro_c follow nahi dikh raha! Pehle follow karo, phir dubara neeche button tap karo 👇"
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
