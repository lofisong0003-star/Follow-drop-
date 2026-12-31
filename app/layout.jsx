import "./globals.css";

export const metadata = {
  title: "FollowDrop — Instagram Comment to DM Automation",
  description: "Auto-reply to Instagram comments with DMs after follow verification.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
