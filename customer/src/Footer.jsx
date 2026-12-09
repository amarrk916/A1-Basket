export default function Footer() {
    return (
        <footer className="customer-footer">
            <div>
                <div className="customer-footer-brand">
                    <img src="/a1-basket-logo.png" alt="" />
                    <span>A1 Basket</span>
                </div>
                <p>Fresh groceries, carefully selected and delivered to your door.</p>
            </div>

            <nav className="customer-footer-links" aria-label="Footer navigation">
                <a href="#contact">Contact Us</a>
                <a href="#privacy">Privacy Policy</a>
            </nav>

            <div className="customer-footer-copyright">
                © {new Date().getFullYear()} A1 Basket. All rights reserved.
            </div>
        </footer>
    );
}