export const metadata = {
  title: 'WebhookVault - Secure Webhook Testing',
  description: 'Capture, inspect, and replay webhook payloads',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">
        {children}
      </body>
    </html>
  );
}