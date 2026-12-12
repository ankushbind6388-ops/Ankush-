# Ankush Bind Cafe — Security Specification & Threat Model

## 1. Data Invariants
1. **Identity & Role Integrity**: Customers can never self-assign `role: "admin"` in `users/{uid}` or create documents in `admins/{uid}` unless already verified as an existing admin. Admin privilege is anchored by `admins/{uid}` or verified runtime bootstrap email (`ankushbind6388@gmail.com` with `email_verified == true`).
2. **PII Isolation**: User profiles (`users`), orders (`orders`), table reservations (`bookings`), and contact inquiries (`contactMessages`) contain personal information (email, phone, street address) and are strictly restricted to the owning user (`userId == request.auth.uid`) or verified Admins. Contact messages are readable exclusively by Admins.
3. **Payment & Total Integrity**: Customers can create an order only with `orderStatus == "placed"` and `paymentStatus` in `["pending_cod", "pending_verification"]` (never `"verified"`). Customers cannot modify `totalInr`, `subtotalInr`, `discountInr`, `deliveryChargeInr`, `paymentStatus`, or advance `orderStatus`.
4. **Review Moderation**: Customer reviews are always created with `status == "pending"`. Public queries only list `status == "approved"`. Only Admins can approve or reject reviews.
5. **Temporal & Schema Strictness**: Every write validates required/allowed keys (`hasAll` + `hasOnly`), string `.size()` bounds, regex-checked IDs (`^[a-zA-Z0-9_\-]+$`), bounded arrays (`items.size() <= 50`), and server-enforced `request.time` timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on User Create**: `users/attacker` with `role: "admin"` -> **DENIED**.
2. **Role Escalation on User Update**: `users/attacker` updating `role: "admin"` -> **DENIED**.
3. **Email Spoofing**: Token with `email: "ankushbind6388@gmail.com"`, `email_verified: false` accessing `admins` or updating `products` -> **DENIED**.
4. **Order Payment Forgery**: Customer creating `orders/o1` with `paymentStatus: "verified"` -> **DENIED**.
5. **Order Status Jump**: Customer updating `orders/o1` to `orderStatus: "delivered"` -> **DENIED**.
6. **Order Total Tampering**: Customer updating `orders/o1` `totalInr: 1` -> **DENIED**.
7. **Shadow Field Injection**: Customer creating `orders/o1` with extra ghost field `isFreeOrder: true` -> **DENIED**.
8. **Cross-User Order Snooping**: Customer A reading or listing Customer B's `orders` -> **DENIED**.
9. **Auto-Approved Review**: Customer creating `reviews/r1` with `status: "approved"` -> **DENIED**.
10. **Auto-Confirmed Booking**: Customer creating `bookings/b1` with `status: "approved"` -> **DENIED**.
11. **Contact PII Scraping**: Customer attempting `list` or `get` on `contactMessages` -> **DENIED**.
12. **Resource Poisoning (1MB ID / Oversized Array)**: Creating document with 200-char ID or `items` array > 50 entries -> **DENIED**.
