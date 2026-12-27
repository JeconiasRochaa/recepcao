// Confere as variáveis de ambiente ANTES do build (roda sozinho em `npm run build`; na Vercel também).
//  - as obrigatórias precisam existir (no ambiente ou em .env / .env.production);
//  - NENHUMA variável VITE_* pode parecer segredo (tudo que começa com VITE_ vai para o navegador e fica público);
//  - valores com cara de chave privada / chave de serviço derrubam o build.
import { existsSync, readFileSync } from 'node:fs';

const REQUIRED = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_DATABASE_URL', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'];
const FORBIDDEN_NAME = /(SECRET|PRIVATE|SERVICE_?ACCOUNT|ADMIN_?SDK|PASSWORD|TOKEN)/i;
const FORBIDDEN_VALUE = /(-----BEGIN [A-Z ]*PRIVATE KEY-----|"private_key"|"type"\s*:\s*"service_account")/;

const env = { ...process.env };
for (const f of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  if (!existsSync(f)) continue;
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const erros = [];
for (const k of REQUIRED) if (!String(env[k] ?? '').trim()) erros.push(`Variável obrigatória ausente: ${k}`);
for (const [k, v] of Object.entries(env)) {
  if (!k.startsWith('VITE_')) continue;
  if (FORBIDDEN_NAME.test(k)) erros.push(`${k}: nomes com SECRET/PRIVATE/PASSWORD/TOKEN não podem começar com VITE_ (vira público no navegador).`);
  if (FORBIDDEN_VALUE.test(String(v))) erros.push(`${k}: o valor parece uma chave privada. Remova-a (VITE_* é público).`);
}
const sessao = Number(env.VITE_SESSION_HOURS ?? 12);
if (!(sessao > 0 && sessao <= 24)) erros.push('VITE_SESSION_HOURS deve estar entre 1 e 24.');
if (env.VITE_FIREBASE_DATABASE_URL && !/^https:\/\//.test(env.VITE_FIREBASE_DATABASE_URL)) erros.push('VITE_FIREBASE_DATABASE_URL deve começar com https://');

if (erros.length) {
  console.error('\n✖ Verificação das variáveis de ambiente falhou:\n' + erros.map((e) => '  - ' + e).join('\n') + '\n');
  process.exit(1);
}
console.log('✔ Variáveis de ambiente conferidas.');
