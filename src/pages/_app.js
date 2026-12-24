import { useEffect } from "react";
import Head from "next/head";
import ErrorBoundary from "@/components/ErrorBoundary";
import { LanguageProvider } from "@/context/LanguageContext";
import { testConnection } from "@/lib/firebase";
import AppHelperWidget from "@/components/AppHelperWidget";
import AppUpdatePopup from "@/components/AppUpdatePopup";
import "@/styles/globals.css";

export default function App({ Component, pageProps }) {
  useEffect(() => {
    testConnection();
  }, []);

  return (
    <ErrorBoundary>
      <LanguageProvider>
        <Head>
          <title>LawExplorer</title>
          <meta
            name="description"
            content="AI-powered Indian legal intelligence and Constitution exploration platform"
          />
          <meta property="og:title" content="LawExplorer" />
          <meta
            property="og:description"
            content="AI-powered Indian legal intelligence and Constitution exploration platform"
          />
        </Head>
        <Component {...pageProps} />
        <AppHelperWidget />
        <AppUpdatePopup />
      </LanguageProvider>
    </ErrorBoundary>
  );
}
