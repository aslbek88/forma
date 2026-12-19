import pg from 'pg';

export class InquiryRepository {
 constructor(url) { this.pool = new pg.Pool({ connectionString:url,max:8, connectionTimeoutMillis:3000 }); }
 async init() {
  await this.pool.query(`
   CREATE TABLE IF NOT EXISTS inquiries (
    id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL,
    message TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   );
   ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new';
   ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS service TEXT;
   CREATE INDEX IF NOT EXISTS inquiries_status_recent ON inquiries(status,id DESC);
   CREATE TABLE IF NOT EXISTS inquiry_status_history (
    id BIGSERIAL PRIMARY KEY, inquiry_id BIGINT NOT NULL REFERENCES inquiries(id),
    previous TEXT NOT NULL, status TEXT NOT NULL, changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
   );
   CREATE INDEX IF NOT EXISTS inquiry_history_recent ON inquiry_status_history(inquiry_id,id DESC);
  `);
 }
 async create({name,email,message,service}) {
  await this.pool.query('INSERT INTO inquiries (name,email,message,service) VALUES ($1,$2,$3,$4)',[name,email,message,service]);
 }
 async list({status,q,before}) {
  const result=await this.pool.query(`SELECT id,name,email,status,service,created_at
   FROM inquiries WHERE ($1='' OR status=$1)
   AND ($2='' OR strpos(lower(name),lower($2))>0 OR strpos(lower(email),lower($2))>0)
   AND ($3::bigint IS NULL OR id<$3)
   ORDER BY id DESC LIMIT 26`,[status,q,before]);
  const rows=result.rows.slice(0,25);
  const counts=await this.pool.query('SELECT status, count(*)::int AS count FROM inquiries GROUP BY status');
  return {rows,counts:Object.fromEntries(counts.rows.map(x=>[x.status,x.count])),next:result.rows.length>25?rows.at(-1).id:null};
 }
 async find(id) {
  const {rows:[record]}=await this.pool.query('SELECT id,name,email,message,service,status,created_at FROM inquiries WHERE id=$1',[id]);
  if (!record)return null;
  const {rows:history}=await this.pool.query('SELECT previous,status,changed_at FROM inquiry_status_history WHERE inquiry_id=$1 ORDER BY id DESC LIMIT 20',[id]);
  return {...record,history};
 }
 async updateStatus(id,status,previous) {
  const client=await this.pool.connect();
  try {
   await client.query('BEGIN');
   const {rows:[record]}=await client.query('SELECT status FROM inquiries WHERE id=$1 FOR UPDATE',[id]);
   let result={kind:'missing'};
   if(record) {
    if(record.status!==previous) result={kind:'conflict'};
    else {
     if(status!==previous) {
      await client.query('UPDATE inquiries SET status=$1 WHERE id=$2',[status,id]);
      await client.query('INSERT INTO inquiry_status_history (inquiry_id,previous,status) VALUES ($1,$2,$3)',[id,previous,status]);
     }
     result={kind:'ok',status};
    }
   }
   await client.query('COMMIT');
   return result;
  } catch(error) { await client.query('ROLLBACK');throw error; }
  finally { client.release(); }
 }
 close() { return this.pool.end(); }
}
