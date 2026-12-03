'use client';
import React, { createContext, useContext, useEffect, useSyncExternalStore } from 'react';

const LanguageContext = createContext();

const DEFAULT_LOCALE = 'ko';
const listeners = new Set();
// 이번 페이지에서 고른 언어 — localStorage 를 못 쓰는 환경에서도 전환은 되게 한다
let chosenLocale = null;

function subscribe(onChange) {
    listeners.add(onChange);
    return () => listeners.delete(onChange);
}

// 정적 HTML 은 'ko' 로 그려지고, hydration 뒤 저장된 언어로 바뀐다
function readLocale() {
    if (chosenLocale) return chosenLocale;
    try {
        const saved = localStorage.getItem('locale');
        if (saved === 'ko' || saved === 'en') return saved;
    } catch {
        // 저장소 접근이 막힌 브라우저는 기본 언어로 둔다
    }
    return DEFAULT_LOCALE;
}

export function LanguageProvider({ children, translations }) {
    const locale = useSyncExternalStore(subscribe, readLocale, () => DEFAULT_LOCALE);

    // Keep <html lang> in sync so locale-specific fonts/styles apply
    useEffect(() => {
        document.documentElement.lang = locale;
    }, [locale]);

    // Save language preference to localStorage when it changes
    const changeLocale = (newLocale) => {
        chosenLocale = newLocale;
        try {
            localStorage.setItem('locale', newLocale);
        } catch {
            // 저장하지 못해도 이번 페이지의 전환은 유지한다
        }
        listeners.forEach((onChange) => onChange());
    };

    const t = (key) => {
        const keys = key.split('.');
        let value = translations[locale];

        for (const k of keys) {
            if (value && typeof value === 'object') {
                value = value[k];
            } else {
                return key; // fallback to key if not found
            }
        }

        return value || key;
    };

    return (
        <LanguageContext.Provider value={{ locale, setLocale: changeLocale, t }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
