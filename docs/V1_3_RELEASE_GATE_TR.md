# UNDEFINED v1.3 — production release gate (2026-12-10)

## Verified
- Railway staging successfully ran initial v1.3 candidate; release branch is still isolated from production.
- Both Supabase environments have private `progress-photos` buckets and RLS enabled on core data tables.
- Supabase staging currently has **0 users**; production has **11 users**. Do not test with production user data.
- Railway Postgres in **both staging and production** has **0 backups and no schedules**. Attempt to create a manual production backup failed because workspace Pro plan is required. **No backup was created.**
- Initial dependency audit failed on old transitive PostCSS 8.4.31. New isolated release branch now includes package override PostCSS 8.5.23 and regenerated npm lockfile; require fresh CI/audit success before advancing.

## Must pass before production
1. Determine whether Railway staging public Supabase URL truly points to the staging project. OAuth redacts variable values; build-time guard rejects mismatches only when `RAILWAY_ENVIRONMENT_NAME=staging` is present at build time. Independently verify the variable in Railway dashboard or via an authorized safe project-ref comparison; do not publish the key.
2. Create **two isolated test accounts** in staging (one coach and one athlete, plus one unrelated athlete for access-control tests), exercise login, messages, realtime, Sunday check-ins, coach review, photo RLS, membership payment approval. Do not copy production credentials/data.
3. Resolve production backup gap **before** migrating production SQL or merging. Investigate Supabase managed backups/exports for the actual authoritative user data **and** separately backup Storage objects. Railway Postgres is a distinct service and should be assessed for whether it holds critical data.
4. Confirm fresh dependency security audit and runtime build on patched commit; run iOS and Android smoke tests.
5. Verify migration and rollback ordering, release promotion plan, production monitoring and rollback execution.

**Release remains blocked.** Staging successful deployment is not end-to-end acceptance.
