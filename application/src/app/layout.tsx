// src/app/layout.tsx
import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import Header from "@/components/header";
import { MotionProvider } from "@/components/MotionProvider";
import { SITE } from "@/config/site";
import "@/styles/globals.css";
import { GoogleAnalytics } from "@next/third-parties/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.name,
    template: `%s — ${SITE.domain}`,
  },
  description: SITE.description,
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": [{ url: "/rss.xml", title: `${SITE.domain} RSS Feed` }],
    },
  },
  openGraph: {
    title: SITE.name,
    description: SITE.description,
    url: SITE.url,
    siteName: SITE.domain,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.name,
    description: SITE.description,
    creator: SITE.twitter,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

const DIFFUSE_BOOTSTRAP_SCRIPT = `
(function(){
  if (window.__diffuseBootstrapped) return;
  window.__diffuseBootstrapped = true;
  var ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var rm = function(){ return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  function settle(root, wrap) {
    if (!root || root.dataset.diffuseStatus === 'settled') return;
    root.dataset.diffuseStatus = 'settled';
    if (wrap) {
      wrap.style.opacity = '1';
      wrap.style.filter = 'none';
      wrap.style.transform = 'none';
      wrap.style.transition = '';
      wrap.style.willChange = '';
    }
    var low = root.querySelector('[data-d-stages]');
    if (low) low.style.display = 'none';
  }
  function onImgReady(img) {
    if (!img || img.tagName !== 'IMG' || img.naturalWidth === 0) return;
    var root = img.closest('[data-diffuse-status]');
    if (!root) return;
    var status = root.dataset.diffuseStatus;
    if (status === 'settled') return;
    var dur = parseInt(root.dataset.diffuseDuration || '380', 10) || 380;
    var opDur = Math.min(260, Math.round(dur * 0.68));
    if (img.hasAttribute('data-d-final')) {
      var wrap = img.parentElement;
      if (!wrap || status === 'diffusing') return;
      if (rm()) { settle(root, wrap); return; }
      var curBlur = root.dataset.diffuseBlur || '14';
      var curScale = root.dataset.diffuseScale || '1.03';
      wrap.style.opacity = '0';
      wrap.style.filter = 'blur(' + curBlur + 'px)';
      wrap.style.transform = 'scale(' + curScale + ')';
      root.dataset.diffuseStatus = 'diffusing';
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          if (root.dataset.diffuseStatus !== 'diffusing') return;
          wrap.style.transition = 'opacity ' + opDur + 'ms ease-out, filter ' + dur + 'ms ' + ease + ', transform ' + dur + 'ms ' + ease;
          wrap.style.opacity = '1';
          wrap.style.filter = 'blur(0px)';
          wrap.style.transform = 'scale(1)';
          var done = function(ev){
            if (ev && ev.target !== wrap) return;
            if (ev && ev.propertyName && ev.propertyName !== 'filter') return;
            wrap.removeEventListener('transitionend', done);
            settle(root, wrap);
          };
          wrap.addEventListener('transitionend', done);
          setTimeout(function(){ done(); }, dur + 120);
        });
      });
      return;
    }
    var stageAttr = img.getAttribute('data-d-stage');
    if (stageAttr !== null && status === 'loading') {
      var idx = parseInt(stageAttr, 10);
      var cur = parseInt(root.dataset.diffuseStage || '-1', 10);
      if (idx <= cur) return;
      var blurTo = img.getAttribute('data-d-blur') || '11';
      var scaleTo = img.getAttribute('data-d-scale') || '1.02';
      root.dataset.diffuseStage = String(idx);
      root.dataset.diffuseBlur = blurTo;
      root.dataset.diffuseScale = scaleTo;
      if (rm()) {
        img.style.opacity = '1';
        img.style.filter = 'blur(' + blurTo + 'px)';
        img.style.transform = 'scale(' + scaleTo + ')';
        return;
      }
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){
          if (root.dataset.diffuseStatus === 'settled') return;
          img.style.transition = 'opacity ' + opDur + 'ms ease-out, filter ' + dur + 'ms ' + ease + ', transform ' + dur + 'ms ' + ease;
          img.style.opacity = '1';
          img.style.filter = 'blur(' + blurTo + 'px)';
          img.style.transform = 'scale(' + scaleTo + ')';
        });
      });
    }
  }
  document.addEventListener('load', function(e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG') return;
    if (!img.hasAttribute('data-d-stage') && !img.hasAttribute('data-d-final')) return;
    if (typeof img.decode === 'function') {
      img.decode().then(function(){ onImgReady(img); }, function(){ onImgReady(img); });
    } else {
      onImgReady(img);
    }
  }, true);
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${ibmPlexMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: DIFFUSE_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-[#2E2E2B] font-sans antialiased selection:bg-neutral-950 selection:text-white">
        <MotionProvider>
          <Header />
          <main className="flex-1 py-8 md:py-12">{children}</main>
        </MotionProvider>
        <GoogleAnalytics gaId={SITE.gaId} />
      </body>
    </html>
  );
}
