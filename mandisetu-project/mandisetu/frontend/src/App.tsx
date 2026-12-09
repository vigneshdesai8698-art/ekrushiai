import React, { useEffect, useState } from 'react';
import {
  Sprout,
  LayoutDashboard,
  Sparkles,
  BarChart3,
  Calculator,
  Building2,
  Users,
  ClipboardCheck,
  Globe,
  LogOut,
  UserCircle2,
  Menu,
  X,
} from 'lucide-react';
import { apiRequest, getStoredToken, setStoredToken } from './api/client';
import { AuthModal } from './components/AuthModal';
import { DashboardPage } from './pages/DashboardPage';
import { AiIntelligencePage } from './pages/AiIntelligencePage';
import { MandiComparisonPage } from './pages/MandiComparisonPage';
import { NetRealizationPage } from './pages/NetRealizationPage';
import { BuyersPage } from './pages/BuyersPage';
import { FpoPage } from './pages/FpoPage';
import { OrdersPage } from './pages/OrdersPage';
import { TRANSLATIONS } from './i18n/translations';
import type { Language, User } from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [language, setLanguage] = useState<Language>('en');
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [prefill, setPrefill] = useState<{ crop?: string; quantity?: number; price?: number }>({});

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      apiRequest<User>('/auth/me')
        .then((u) => {
          setUser(u);
          if (u.preferredLanguage) setLanguage(u.preferredLanguage);
        })
        .catch(() => {
          setStoredToken(null);
        });
    } else {
      // Auto-sign into Demo Farmer for seamless out-of-the-box Demonstration Mode
      apiRequest<{ token: string; user: User }>('/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role: 'farmer' }),
      })
        .then((res) => {
          setStoredToken(res.token);
          setUser(res.user);
        })
        .catch(() => {});
    }
  }, []);

  const handleLanguageChange = async (nextLang: Language) => {
    setLanguage(nextLang);
    if (user) {
      try {
        await apiRequest('/auth/language', {
          method: 'PATCH',
          body: JSON.stringify({ language: nextLang }),
        });
      } catch {
        // ignore if offline
      }
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const handleNavigate = (
    tab: string,
    nextPrefill?: { crop?: string; quantity?: number; price?: number }
  ) => {
    if (nextPrefill) setPrefill(nextPrefill);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const navItems = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'ai', label: t.navAiAdvisor, icon: Sparkles },
    { id: 'compare', label: t.navCompare, icon: BarChart3 },
    { id: 'calculator', label: t.navCalculator, icon: Calculator },
    { id: 'buyers', label: t.navBuyers, icon: Building2 },
    { id: 'fpo', label: t.navFpo, icon: Users },
    { id: 'orders', label: t.navOrders, icon: ClipboardCheck },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f6faf7]">
      {/* Top Demonstration Notice */}
      <div className="bg-emerald-900 text-emerald-50 text-[11px] px-4 py-1.5 text-center font-medium">
        {t.demoBanner}
      </div>

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-emerald-100 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-700 to-green-500 text-white flex items-center justify-center shadow-sm">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <div className="font-extrabold text-lg tracking-tight text-emerald-950 leading-none">
                MANDISETU
              </div>
              <div className="text-[11px] text-emerald-700 font-medium">{t.brandSubtitle}</div>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    active
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Language Switcher & User Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 rounded-xl bg-emerald-50 border border-emerald-200 p-1">
              <Globe className="w-3.5 h-3.5 text-emerald-700 ml-1.5 mr-1 hidden sm:block" />
              {(
                [
                  ['en', 'EN'],
                  ['hi', 'हिं'],
                  ['mr', 'मर'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  onClick={() => handleLanguageChange(code)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold transition ${
                    language === code
                      ? 'bg-emerald-700 text-white'
                      : 'text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {user ? (
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <UserCircle2 className="w-4 h-4 text-emerald-700" />
                  <span className="max-w-[110px] truncate">{user.fullName}</span>
                </button>
                <button
                  onClick={handleLogout}
                  title={t.signOut}
                  className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 text-xs font-bold"
              >
                {t.signIn}
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-emerald-50"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-emerald-100 bg-white px-4 py-3 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                    activeTab === item.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setAuthModalOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-emerald-800 bg-emerald-50"
            >
              <UserCircle2 className="w-4 h-4" />
              {user ? `${user.fullName} (Switch Account)` : t.signIn}
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'dashboard' && (
          <DashboardPage
            user={user}
            language={language}
            onNavigate={handleNavigate}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
        {activeTab === 'ai' && (
          <AiIntelligencePage
            language={language}
            initialCrop={prefill.crop}
            initialQuantity={prefill.quantity}
            onActionNavigate={(tab) => handleNavigate(tab)}
          />
        )}
        {activeTab === 'compare' && (
          <MandiComparisonPage
            language={language}
            onSelectForCalculator={(crop, quantity, price) =>
              handleNavigate('calculator', { crop, quantity, price })
            }
          />
        )}
        {activeTab === 'calculator' && (
          <NetRealizationPage
            language={language}
            initialCrop={prefill.crop}
            initialQuantity={prefill.quantity}
            initialPrice={prefill.price}
          />
        )}
        {activeTab === 'buyers' && (
          <BuyersPage
            user={user}
            language={language}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOrderCreated={() => handleNavigate('orders')}
          />
        )}
        {activeTab === 'fpo' && (
          <FpoPage
            user={user}
            language={language}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOrderCreated={() => handleNavigate('orders')}
          />
        )}
        {activeTab === 'orders' && (
          <OrdersPage
            user={user}
            language={language}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-emerald-100 bg-white py-4 px-4 text-center text-xs text-slate-500">
        MANDISETU — PromptWars × HackAegis (PS 2) • Transparent Market Intelligence & FPO Collective Selling •{' '}
        <span className="text-amber-700 font-medium">{t.disclaimerShort}</span>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u) => {
          setUser(u);
          if (u.preferredLanguage) setLanguage(u.preferredLanguage);
        }}
      />
    </div>
  );
}

export default App;
