// What secret keys look like. The brake and the checker both use this one list, so add new kinds only here.
export const SECRET_KEY = new RegExp([
  '\\b(sk_live_|rk_live_|whsec_|sb_secret_|sbp_|gsk_|ghp_|github_pat_|xox[bp]-)[\\w-]{12,}',
  '\\bsk-(ant|proj|svcacct|or)-[\\w-]{12,}', // Claude, OpenAI, OpenRouter
  '\\bSG\\.[\\w-]{16,}\\.[\\w-]{16,}', //        SendGrid
  '\\bAKIA[0-9A-Z]{16}\\b', //                 Amazon
  '-----BEGIN (RSA |EC )?PRIVATE KEY',
].join('|'));

// A database address with the password inside, for example: postgres://admin:password@host
export const DATABASE_ADDRESS = /\b(postgres(ql)?|mysql|mongodb(\+srv)?|rediss?):\/\/[^:\s"'/]*:[^@\s"'$<{]{4,}@/i;
