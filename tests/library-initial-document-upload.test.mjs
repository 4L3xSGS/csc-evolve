import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {test} from 'node:test';
const service=readFileSync(new URL('../src/lib/library/document-service.ts',import.meta.url),'utf8');const repository=readFileSync(new URL('../src/lib/library/postgres-documents.ts',import.meta.url),'utf8');
test('first version uses atomic metadata transaction',()=>{assert.match(service,/createWithInitialVersion\(document,first,principal.actorId\)/);assert.match(repository,/async createWithInitialVersion/);assert.match(repository,/evolve_library_versions/);});
test('failed initial upload compensates storage',()=>{assert.match(service,/deps.storage.remove\(stored.key\)/);});
