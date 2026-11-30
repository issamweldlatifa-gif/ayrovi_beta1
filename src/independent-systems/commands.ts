/** Local command boundary: retries and failure recovery without splitting SQLite atomicity. */
import { createHash } from 'node:crypto';
import type { Request } from 'express';
import type { QatafoDatabase } from '../db/database';
import type { SystemKey } from '../../shared/independentSystems';
import { resolveEmployee } from '../erp-core/identity';

export class CommandError extends Error {
  constructor(public status: number, public code: string, public details?: unknown) { super(code); }
}
export function canonical(value: any): string {
  if (Array.isArray(value)) return '['+value.map(canonical).join(',')+']';
  if (value && typeof value === 'object') return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
  return JSON.stringify(value) ?? 'null';
}
export const revisionOf = (value: unknown) => createHash('sha256').update(canonical(value)).digest('hex');
export function ensureCommandSchema(db: QatafoDatabase) {
  db.runSchema(`CREATE TABLE IF NOT EXISTS system_command_receipts (
    system_key TEXT NOT NULL, user_id TEXT NOT NULL, command_key TEXT NOT NULL,
    request_hash TEXT NOT NULL, response_json TEXT NOT NULL, created_at TEXT NOT NULL,
    PRIMARY KEY(system_key,user_id,command_key),
    FOREIGN KEY(system_key,user_id) REFERENCES system_memberships(system_key,user_id) ON DELETE RESTRICT
  );
  CREATE INDEX IF NOT EXISTS idx_system_command_receipts_created ON system_command_receipts(created_at);`);
}
export function exactFields(input: any, allowed: readonly string[]) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new CommandError(400,'INVALID_COMMAND_INPUT');
  const unexpected = Object.keys(input).filter(k=>!allowed.includes(k));
  if (unexpected.length) throw new CommandError(400,'FIELD_NOT_OWNED',unexpected);
  return input;
}
export function valueOf(result: any) {
  if (result?.ok === false) {
    const code = String(result.code || 'DOMAIN_VALIDATION');
    const status = /NOT_FOUND/.test(code) ? 404 : /TAKEN|CONFLICT|DUPLICATE|ALREADY|TRANSITION/.test(code) ? 409 : /PERMISSION/.test(code) ? 403 : 400;
    throw new CommandError(status,code,result.details);
  }
  return result?.ok === true ? result.value : result;
}
export function commandContext(db: QatafoDatabase, req: Request) {
  const s=(req as any).systemSession, employee=resolveEmployee(db,s.user_id);
  return { actor: { id:s.user_id,name:s.name,ipAddress:req.ip || null },
    crmActor: { id:employee?.id || null,name:s.name,ipAddress:req.ip || null },
    audit: { employee, sessionId:s.id, requestId:(req as any).requestId || null,userAgent:String(req.get('user-agent') || '').slice(0,300) || null } };
}
export interface Operation {
  capability: string; action: string; resource: string; fields: readonly string[];
  maxInputBytes?: number; maxResultBytes?: number;
  snapshot?: (id: string) => any;
  execute: (input: any, id: string | undefined, context: ReturnType<typeof commandContext>) => any;
}
export function executeCommand(db: QatafoDatabase, req: Request, system: SystemKey, operation: Operation, authorize?:()=>void) {
  const envelope=exactFields(req.body,['targetId','input','expectedRevision']);
  const input=exactFields(envelope.input,operation.fields);
  if (Buffer.byteLength(JSON.stringify(envelope)) > (operation.maxInputBytes ?? 65536)) throw new CommandError(413,'COMMAND_TOO_LARGE');
  const key=String(req.get('Idempotency-Key') || '');
  if (!/^[A-Za-z0-9_-]{8,128}$/.test(key)) throw new CommandError(400,'IDEMPOTENCY_KEY_REQUIRED');
  const digest=revisionOf({ command:req.params.command,body:envelope });
  return db.transaction(()=> {
    authorize?.(); // Repeat current authority inside the transaction, including on replay.
    const s=(req as any).systemSession;
    const receipt=db.get<any>('SELECT * FROM system_command_receipts WHERE system_key=? AND user_id=? AND command_key=?',system,s.user_id,key);
    if(receipt) {
      if(receipt.request_hash!==digest) throw new CommandError(409,'IDEMPOTENCY_KEY_REUSED');
      return { ...JSON.parse(receipt.response_json),replayed:true };
    }
    if(operation.snapshot) {
      if(typeof envelope.targetId!=='string' || envelope.targetId.length>160) throw new CommandError(400,'TARGET_REQUIRED');
      const current=operation.snapshot(envelope.targetId); if(!current) throw new CommandError(404,'TARGET_NOT_FOUND');
      if(typeof envelope.expectedRevision!=='string') throw new CommandError(428,'REVISION_REQUIRED');
      if(revisionOf(current)!==envelope.expectedRevision) throw new CommandError(409,'STALE_REVISION');
    } else if(envelope.targetId!==undefined || envelope.expectedRevision!==undefined) throw new CommandError(400,'UNEXPECTED_TARGET');
    const result=operation.execute(input,envelope.targetId,commandContext(db,req));
    if(result && typeof result.then==='function')throw new Error('ASYNC_EFFECT_IN_LOCAL_TRANSACTION');
    const data=valueOf(result);
    const response={ success:true,data,replayed:false };
    const encoded=JSON.stringify(response);
    if(Buffer.byteLength(encoded)>(operation.maxResultBytes ?? 262144))throw new CommandError(413,'COMMAND_RESULT_TOO_LARGE');
    db.run('INSERT INTO system_command_receipts(system_key,user_id,command_key,request_hash,response_json,created_at) VALUES (?,?,?,?,?,?)',system,s.user_id,key,digest,encoded,new Date().toISOString());
    return response;
  });
}

export function boundedQuery(query: Record<string,any>): Record<string,any> & {page:number;pageSize:number} {
  const page=Number(query.page ?? 1),pageSize=Number(query.pageSize ?? 30);
  if(!Number.isSafeInteger(page)||page<1||page>100000||!Number.isSafeInteger(pageSize)||pageSize<1||pageSize>100) throw new CommandError(400,'INVALID_PAGINATION');
  for(const key of ['search','status','brandId','categoryId','includeArchived']) if(query[key]!==undefined && (typeof query[key]!=='string'||query[key].length>200)) throw new CommandError(400,'INVALID_QUERY');
  return { ...query,page,pageSize };
}
