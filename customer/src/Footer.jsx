import React from 'react';

export default function Footer() {
    return (
        <footer style={{
            background: 'white',
            borderTop: '1px solid var(--border)',
            padding: '40px 40px 20px 40px',
            marginTop: 'auto', 
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px'
        }}>
            <div style={{ textAlign: 'center' }}>
                <h3 style={{ fontFamily: 'Manrope, sans-serif', fontSize: '20px', margin: '0 0 8px 0', color: 'var(--text)' }}>
                    AI Basket Store
                </h3>
                <p style={{ color: 'var(--text-light)', fontSize: '14px', margin: 0 }}>
                    Smart shopping, powered by AI. Fresh groceries delivered to your door.
                </p>
            </div>

            <div style={{ display: 'flex', gap: '40px', alignItems: 'center', marginTop: '10px' }}>
                <div style={{ display: 'flex', gap: '20px' }}>
                    <a href="#contact" style={{ color: 'var(--text)', textDecoration: 'none', fontSize: '14px', fontWeight: '600' }}>Contact Us</a>
                    <a href="#privacy" style={{ color: 'var(--text)', textDecoration: 'none', fontSize: '14px', fontWeight: '600' }}>Privacy Policy</a>
                </div>
                
                <div style={{ display: 'flex', gap: '16px', fontSize: '20px' }}>
                    <a href="https://instagram.com" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>📸</a>
                    <a href="https://twitter.com" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>🐦</a>
                    <a href="https://facebook.com" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>📘</a>
                </div>
            </div>

            <div style={{ color: 'var(--text-light)', fontSize: '12px', marginTop: '20px' }}>
                © {new Date().getFullYear()} AI Basket Store. All rights reserved.
            </div>
        </footer>
    );
}