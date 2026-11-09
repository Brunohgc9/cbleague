// O tsc não copia .js; o código vendorizado do pixelfx precisa estar em dist/fx.
import { cpSync } from 'node:fs';

cpSync(new URL('../src/fx/', import.meta.url), new URL('../dist/fx/', import.meta.url), { recursive: true });
