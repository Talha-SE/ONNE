import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="description" content="Saya - Smart Discord Bot for Server Management" />
        <link rel="icon" type="image/png" href="/Sayafav.png?v=2" />
        <link rel="apple-touch-icon" href="/Sayalogo.png" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
