# Limitations and next steps

- One organization with open registration. Use invitations or verified domains before handling private organization data. No password reset, email verification or MFA.
- Logout clears the browser cookie. A previously copied JWT remains valid until expiry. Add revocable sessions and key rotation for higher-risk environments. Rate limits are per process.
- MongoDB transactions require replica-set support. Sequential seed reruns match creator and title. Renamed demo tickets can be recreated. The seed is for a dedicated disposable database.
- Literal text search and recent activity lookups may scan many records. Measure explain plans before scaling. List and count queries can observe different moments. The assignee picker shows the first 50 administrators.
- Changes from other sessions require refetch or refresh. Board moves use buttons. Long tables scroll inside their containers. Closed tickets support confirmed admin deletion. Permanently deleted history is unavailable.
- Production hosting, provider cookie forwarding, GitHub-hosted CI, assistive technology review, full cross-browser testing and load testing remain unverified. Review free-tier sleep and quotas.
- Prioritize session revocation, invitation-based onboarding, paginated assignee lookup and reproducible browser CI next.
