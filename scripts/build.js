import { execSync } from 'node:child_process';
import fs from 'node:fs';

// Se estiver em drive subst no Windows (ex: F: -> C:\Projetos), executa no caminho canônico
let cwd = process.cwd();
try {
  // Verifica se o caminho canônico do drive C: existe correspondente
  if (cwd.startsWith('F:\\')) {
    const candidate = 'C:\\Projetos' + cwd.slice(2);
    if (fs.existsSync(candidate)) {
      cwd = candidate;
    }
  }
} catch {}

execSync('npx vite build', {
  cwd,
  stdio: 'inherit',
  env: process.env
});
