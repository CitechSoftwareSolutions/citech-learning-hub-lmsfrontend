import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

import { withBasePath } from "@/lib/basePath";
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CITECH LMS — CITECH Learning Hub",
  description:
    "Learning management portal for courses, workshops and practice questions.",
  icons: {
    icon: [
      { url: withBasePath("/favicon.ico") },
      { url: withBasePath("/favicon-32x32.png"), sizes: "32x32", type: "image/png" },
      { url: withBasePath("/favicon-16x16.png"), sizes: "16x16", type: "image/png" },
    ],
    apple: [
      { url: withBasePath("/apple-touch-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600;700&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var path = window.location.pathname || '';
                  var isAdmin = path.indexOf('/admin') === 0;
                  var isStudent = path.indexOf('/student') === 0;

                  var themeKey = isAdmin ? 'citech_admin_theme_mode' : (isStudent ? 'citech_student_theme_mode' : null);
                  var accentKey = isAdmin ? 'citech_admin_accent_color' : (isStudent ? 'citech_student_accent_color' : null);

                  var accent = (accentKey ? localStorage.getItem(accentKey) : null) || 'blue';
                  document.documentElement.setAttribute('data-accent', accent);
                  
                  function updateTheme() {
                    var theme = (themeKey ? localStorage.getItem(themeKey) : null) || 'light';
                    var isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
                    if (isDark) {
                      document.documentElement.classList.add('dark');
                      document.documentElement.classList.remove('light');
                      document.documentElement.style.colorScheme = 'dark';
                    } else {
                      document.documentElement.classList.remove('dark');
                      document.documentElement.classList.add('light');
                      document.documentElement.style.colorScheme = 'light';
                    }
                  }
                  updateTheme();

                  var mq = window.matchMedia('(prefers-color-scheme: dark)');
                  if (mq && mq.addEventListener) {
                    mq.addEventListener('change', function() {
                      var currentTheme = (themeKey ? localStorage.getItem(themeKey) : null) || 'light';
                      if (currentTheme === 'system') {
                        updateTheme();
                      }
                    });
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className="min-h-full flex flex-col bg-[#f8f9fa] dark:bg-slate-950 text-[#191c1d] dark:text-slate-100 transition-colors"
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
